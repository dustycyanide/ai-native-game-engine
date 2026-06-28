import type {
  EntityDefinition,
  EntityId,
  SystemDefinition,
  World,
  WorldOptions
} from "../ecs";
import type { PrefabDefinition } from "./prefab";

type AnyPrefabDefinition = PrefabDefinition<any>;

export type SceneContext = {
  world: World;
  sceneId: string;
  spawned: readonly EntityId[];
  spawnEntity: (definition: EntityDefinition) => EntityId;
  spawnPrefab: <TArgs>(
    prefab: PrefabDefinition<TArgs>,
    args: TArgs
  ) => EntityId[];
};

export type SceneLoadOptions = WorldOptions & {
  resetWorld?: boolean;
};

export type SceneLoadResult = {
  sceneId: string;
  spawned: readonly EntityId[];
  systems: readonly SystemDefinition[];
};

export type SceneDefinition = {
  readonly id: string;
  readonly prefabs: readonly AnyPrefabDefinition[];
  readonly systems: readonly SystemDefinition[];
  load: (world: World, options?: SceneLoadOptions) => SceneLoadResult;
};

export function defineScene(config: {
  id: string;
  prefabs?: readonly AnyPrefabDefinition[];
  systems?: readonly SystemDefinition[];
  setup: (world: World, context: SceneContext) => void;
}): SceneDefinition {
  if (config.id.trim().length === 0) {
    throw new Error("Scene id is required.");
  }

  const prefabs = [...(config.prefabs ?? [])];
  const systems = [...(config.systems ?? [])];

  return Object.freeze({
    id: config.id,
    prefabs,
    systems,
    load: (world: World, options: SceneLoadOptions = {}) => {
      if (options.resetWorld !== false) {
        world.reset(options);
      }

      const spawned: EntityId[] = [];
      const context: SceneContext = {
        world,
        sceneId: config.id,
        spawned,
        spawnEntity: (definition: EntityDefinition) => {
          const entity = world.spawn(definition);
          spawned.push(entity);
          return entity;
        },
        spawnPrefab: <TArgs>(
          prefab: PrefabDefinition<TArgs>,
          args: TArgs
        ) => {
          const entities = prefab.spawn(world, args, {
            sceneId: config.id,
            random: world.random
          });
          spawned.push(...entities);
          return entities;
        }
      };

      config.setup(world, context);
      world.events.emit("scene.loaded", {
        sceneId: config.id,
        entities: spawned.length
      });

      return {
        sceneId: config.id,
        spawned,
        systems
      };
    }
  });
}
