import {
  defineComponent,
  defineSystem,
  type SystemDefinition
} from "../engine/ecs";
import { definePrefab, defineScene } from "../engine/scene";

export type PositionComponent = {
  x: number;
  y: number;
};

export type VelocityComponent = {
  x: number;
  y: number;
};

export type HealthComponent = {
  current: number;
  max: number;
};

export type ColliderComponent = {
  kind: "circle" | "aabb";
  radius?: number;
  width?: number;
  height?: number;
  solid?: boolean;
};

export type RenderableComponent = {
  kind: "circle" | "rect";
  color: string;
  radius?: number;
  width?: number;
  height?: number;
};

export type EnemyIntentComponent = {
  targetTag: string;
  speed: number;
};

export const Position = defineComponent<PositionComponent>("position");
export const Velocity = defineComponent<VelocityComponent>("velocity");
export const Health = defineComponent<HealthComponent>("health");
export const Collider = defineComponent<ColliderComponent>("collider");
export const Renderable = defineComponent<RenderableComponent>("renderable");
export const EnemyIntent = defineComponent<EnemyIntentComponent>("enemyIntent");

type PlayerArgs = {
  x: number;
  y: number;
};

type EnemyArgs = {
  name: string;
  x?: number;
  y?: number;
};

type WallArgs = {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

export const playerPrefab = definePrefab<PlayerArgs>({
  id: "player",
  create: (args) => ({
    name: "Player",
    tags: ["player", "actor"],
    components: {
      [Position.name]: { x: args.x, y: args.y },
      [Velocity.name]: { x: 0, y: 0 },
      [Health.name]: { current: 100, max: 100 },
      [Collider.name]: { kind: "circle", radius: 12 },
      [Renderable.name]: { kind: "circle", color: "#58d58d", radius: 12 }
    }
  })
});

export const enemyPrefab = definePrefab<EnemyArgs>({
  id: "enemy",
  create: (args, context) => ({
    name: args.name,
    tags: ["enemy", "actor"],
    components: {
      [Position.name]: {
        x: args.x ?? context.random.range(-128, 128),
        y: args.y ?? context.random.range(-96, 96)
      },
      [Velocity.name]: { x: 0, y: 0 },
      [Health.name]: { current: 30, max: 30 },
      [Collider.name]: { kind: "circle", radius: 10 },
      [Renderable.name]: { kind: "circle", color: "#f26d6d", radius: 10 },
      [EnemyIntent.name]: { targetTag: "player", speed: 48 }
    }
  })
});

export const wallPrefab = definePrefab<WallArgs>({
  id: "wall",
  create: (args) => ({
    name: args.name,
    tags: ["wall", "solid"],
    components: {
      [Position.name]: { x: args.x, y: args.y },
      [Collider.name]: {
        kind: "aabb",
        width: args.width,
        height: args.height,
        solid: true
      },
      [Renderable.name]: {
        kind: "rect",
        color: "#748094",
        width: args.width,
        height: args.height
      }
    }
  })
});

export const enemyIntentSystem = defineSystem({
  id: "sample.enemyIntent",
  phase: "ai",
  update: ({ world, debug }) => {
    const [playerId] = world.findTagged("player");
    const playerPosition =
      playerId === undefined ? undefined : world.get(playerId, Position);

    if (playerPosition === undefined) {
      debug.warn("Enemy intent skipped: missing player position.");
      return;
    }

    let updated = 0;

    for (const entity of world.query([Position, Velocity, EnemyIntent])) {
      if (!entity.tags.includes("enemy")) {
        continue;
      }

      const position = entity.get(Position);
      const intent = entity.get(EnemyIntent);

      if (position === undefined || intent === undefined) {
        continue;
      }

      const deltaX = playerPosition.x - position.x;
      const deltaY = playerPosition.y - position.y;
      const distance = Math.hypot(deltaX, deltaY) || 1;

      world.set(entity.id, Velocity, {
        x: (deltaX / distance) * intent.speed,
        y: (deltaY / distance) * intent.speed
      });
      updated += 1;
    }

    debug.setMetric("sample.enemyIntent.updated", updated);
  }
});

export const movementSystem = defineSystem({
  id: "sample.movement",
  phase: "physics",
  update: ({ world, delta }) => {
    for (const entity of world.query([Position, Velocity])) {
      const position = entity.get(Position);
      const velocity = entity.get(Velocity);

      if (position === undefined || velocity === undefined) {
        continue;
      }

      world.set(entity.id, Position, {
        x: position.x + velocity.x * delta,
        y: position.y + velocity.y * delta
      });
    }
  }
});

export const sampleArenaSystems: readonly SystemDefinition[] = [
  enemyIntentSystem,
  movementSystem
];

export const sampleArenaScene = defineScene({
  id: "arena_01",
  prefabs: [playerPrefab, enemyPrefab, wallPrefab],
  systems: sampleArenaSystems,
  setup: (world, scene) => {
    scene.spawnPrefab(playerPrefab, { x: 0, y: 0 });

    for (let index = 0; index < 4; index += 1) {
      scene.spawnPrefab(enemyPrefab, { name: `Enemy ${index + 1}` });
    }

    scene.spawnPrefab(wallPrefab, {
      name: "North wall",
      x: 0,
      y: -120,
      width: 320,
      height: 16
    });
    scene.spawnPrefab(wallPrefab, {
      name: "South wall",
      x: 0,
      y: 120,
      width: 320,
      height: 16
    });
    scene.spawnPrefab(wallPrefab, {
      name: "West wall",
      x: -168,
      y: 0,
      width: 16,
      height: 240
    });
    scene.spawnPrefab(wallPrefab, {
      name: "East wall",
      x: 168,
      y: 0,
      width: 16,
      height: 240
    });

    world.resources.set("sample.objective", {
      kind: "survive",
      enemyCount: world.findTagged("enemy").length
    });
  }
});
