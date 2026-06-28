import * as THREE from "three";
import type {
  RenderBounds,
  RenderEntity,
  RenderEntityShape,
  RenderScene,
  RendererAdapter
} from "./types";

export type ThreeRendererOptions = {
  canvas: HTMLCanvasElement;
  background?: string;
};

type MeshRecord = {
  signature: string;
  mesh: THREE.Mesh;
};

export function createThreeRendererAdapter(
  options: ThreeRendererOptions
): RendererAdapter {
  return new ThreeRendererAdapter(options);
}

class ThreeRendererAdapter implements RendererAdapter {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 1000);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly entityMeshes = new Map<number, MeshRecord>();
  private readonly baseGroup = new THREE.Group();
  private baseSignature = "";
  private viewport = { width: 1, height: 1, pixelRatio: 1 };
  private currentCamera = { x: 0, y: 0, zoom: 1 };
  private currentBounds: RenderBounds = { width: 1, height: 1 };

  constructor(options: ThreeRendererOptions) {
    this.renderer = new THREE.WebGLRenderer({
      canvas: options.canvas,
      antialias: true,
      preserveDrawingBuffer: true
    });
    this.renderer.setClearColor(new THREE.Color(options.background ?? "#101217"), 1);
    this.camera.position.set(0, 0, 500);
    this.camera.lookAt(0, 0, 0);
    this.scene.add(this.baseGroup);
  }

  init(): void {
    this.resize(
      this.renderer.domElement.clientWidth || 1,
      this.renderer.domElement.clientHeight || 1,
      window.devicePixelRatio || 1
    );
  }

  resize(width: number, height: number, pixelRatio: number): void {
    const nextWidth = Math.max(1, Math.floor(width));
    const nextHeight = Math.max(1, Math.floor(height));
    const nextPixelRatio = Math.max(1, pixelRatio);

    if (
      this.viewport.width === nextWidth &&
      this.viewport.height === nextHeight &&
      this.viewport.pixelRatio === nextPixelRatio
    ) {
      return;
    }

    this.viewport = {
      width: nextWidth,
      height: nextHeight,
      pixelRatio: nextPixelRatio
    };
    this.renderer.setPixelRatio(nextPixelRatio);
    this.renderer.setSize(nextWidth, nextHeight, false);
    this.updateCamera();
  }

  beginFrame(): void {
    this.renderer.clear();
  }

  drawScene(renderScene: RenderScene): void {
    this.currentCamera = renderScene.camera;
    this.currentBounds = renderScene.bounds;
    this.syncBase(renderScene.bounds);
    this.syncEntities(renderScene.entities);
    this.updateCamera();
  }

  endFrame(): void {
    this.renderer.render(this.scene, this.camera);
  }

  screenshot(): string {
    return this.renderer.domElement.toDataURL("image/png");
  }

  dispose(): void {
    for (const record of this.entityMeshes.values()) {
      disposeMesh(record.mesh);
    }

    this.entityMeshes.clear();
    this.clearBase();
    this.renderer.dispose();
  }

  private syncEntities(entities: readonly RenderEntity[]): void {
    const seen = new Set<number>();

    for (const entity of entities) {
      seen.add(entity.id);
      const signature = entitySignature(entity);
      const current = this.entityMeshes.get(entity.id);
      const record =
        current?.signature === signature
          ? current
          : this.replaceEntityMesh(entity, signature);

      record.mesh.position.set(entity.x, -entity.y, entity.layer);
    }

    for (const [id, record] of this.entityMeshes) {
      if (!seen.has(id)) {
        this.scene.remove(record.mesh);
        disposeMesh(record.mesh);
        this.entityMeshes.delete(id);
      }
    }
  }

  private replaceEntityMesh(entity: RenderEntity, signature: string): MeshRecord {
    const current = this.entityMeshes.get(entity.id);

    if (current !== undefined) {
      this.scene.remove(current.mesh);
      disposeMesh(current.mesh);
    }

    const mesh = createEntityMesh(entity);
    this.scene.add(mesh);

    const record = { signature, mesh };
    this.entityMeshes.set(entity.id, record);
    return record;
  }

  private syncBase(bounds: RenderBounds): void {
    const signature = `${bounds.width}:${bounds.height}`;

    if (this.baseSignature === signature) {
      return;
    }

    this.clearBase();
    this.baseSignature = signature;

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(bounds.width, bounds.height),
      new THREE.MeshBasicMaterial({ color: new THREE.Color("#161b22") })
    );
    floor.position.set(0, 0, -10);
    this.baseGroup.add(floor);

    const border = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.PlaneGeometry(bounds.width, bounds.height)),
      new THREE.LineBasicMaterial({ color: new THREE.Color("#9aa6b7") })
    );
    border.position.set(0, 0, -8);
    this.baseGroup.add(border);

    const grid = createGrid(bounds);
    grid.position.z = -9;
    this.baseGroup.add(grid);
  }

  private clearBase(): void {
    for (const child of [...this.baseGroup.children]) {
      this.baseGroup.remove(child);
      disposeObject(child);
    }
  }

  private updateCamera(): void {
    const boundsWidth = Math.max(1, this.currentBounds.width);
    const boundsHeight = Math.max(1, this.currentBounds.height);
    const zoom = Math.max(
      0.0001,
      this.currentCamera.zoom,
      this.viewport.width / boundsWidth,
      this.viewport.height / boundsHeight
    );
    const halfWidth = this.viewport.width / (2 * zoom);
    const halfHeight = this.viewport.height / (2 * zoom);
    const cameraX = clampCameraCenter(
      this.currentCamera.x,
      halfWidth,
      boundsWidth
    );
    const cameraY = clampCameraCenter(
      this.currentCamera.y,
      halfHeight,
      boundsHeight
    );

    this.camera.left = cameraX - halfWidth;
    this.camera.right = cameraX + halfWidth;
    this.camera.top = -cameraY + halfHeight;
    this.camera.bottom = -cameraY - halfHeight;
    this.camera.updateProjectionMatrix();
  }
}

function createEntityMesh(entity: RenderEntity): THREE.Mesh {
  const geometry = createGeometry(entity.shape);
  const material = new THREE.MeshBasicMaterial({
    color: new THREE.Color(entity.color)
  });

  return new THREE.Mesh(geometry, material);
}

function createGeometry(shape: RenderEntityShape): THREE.BufferGeometry {
  return shape.kind === "circle"
    ? new THREE.CircleGeometry(shape.radius, 32)
    : new THREE.PlaneGeometry(shape.width, shape.height);
}

function createGrid(bounds: RenderBounds): THREE.LineSegments {
  const points: THREE.Vector3[] = [];
  const step = 40;
  const halfWidth = bounds.width / 2;
  const halfHeight = bounds.height / 2;

  for (let x = -halfWidth; x <= halfWidth; x += step) {
    points.push(new THREE.Vector3(x, -halfHeight, 0));
    points.push(new THREE.Vector3(x, halfHeight, 0));
  }

  for (let y = -halfHeight; y <= halfHeight; y += step) {
    points.push(new THREE.Vector3(-halfWidth, y, 0));
    points.push(new THREE.Vector3(halfWidth, y, 0));
  }

  return new THREE.LineSegments(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({
      color: new THREE.Color("#2b333f"),
      transparent: true,
      opacity: 0.7
    })
  );
}

function entitySignature(entity: RenderEntity): string {
  return `${entity.color}:${entity.layer}:${shapeSignature(entity.shape)}`;
}

function shapeSignature(shape: RenderEntityShape): string {
  return shape.kind === "circle"
    ? `circle:${shape.radius}`
    : `rect:${shape.width}:${shape.height}`;
}

function clampCameraCenter(value: number, halfSize: number, boundsSize: number): number {
  const limit = Math.max(0, boundsSize / 2 - halfSize);

  return Math.min(limit, Math.max(-limit, value));
}

function disposeMesh(mesh: THREE.Mesh): void {
  disposeObject(mesh);
}

function disposeObject(object: THREE.Object3D): void {
  const mesh = object as THREE.Mesh;

  mesh.geometry?.dispose();

  if (Array.isArray(mesh.material)) {
    for (const material of mesh.material) {
      material.dispose();
    }
  } else {
    mesh.material?.dispose();
  }
}
