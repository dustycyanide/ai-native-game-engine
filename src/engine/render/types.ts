export type RenderEntityShape =
  | {
      kind: "circle";
      radius: number;
    }
  | {
      kind: "rect";
      width: number;
      height: number;
    };

export type RenderEntity = {
  id: number;
  x: number;
  y: number;
  color: string;
  layer: number;
  shape: RenderEntityShape;
};

export type RenderCamera = {
  x: number;
  y: number;
  zoom: number;
};

export type RenderBounds = {
  width: number;
  height: number;
};

export type RenderScene = {
  camera: RenderCamera;
  bounds: RenderBounds;
  entities: RenderEntity[];
};

export type RendererAdapter = {
  init: () => void;
  resize: (width: number, height: number, pixelRatio: number) => void;
  beginFrame: () => void;
  drawScene: (scene: RenderScene) => void;
  endFrame: () => void;
  screenshot: () => string;
  dispose: () => void;
};
