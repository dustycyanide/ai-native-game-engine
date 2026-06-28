import type { SeededRandom } from "../core";
import type { EntityDefinition, EntityId, World } from "../ecs";

export type PrefabContext = {
  world: World;
  random: SeededRandom;
  sceneId?: string;
};

export type PrefabFactory<TArgs> = (
  args: TArgs,
  context: PrefabContext
) => EntityDefinition | readonly EntityDefinition[];

export type PrefabDefinition<TArgs = void> = {
  readonly id: string;
  readonly create: PrefabFactory<TArgs>;
  spawn: (
    world: World,
    args: TArgs,
    context?: Partial<PrefabContext>
  ) => EntityId[];
};

export function definePrefab<TArgs = void>(config: {
  id: string;
  create: PrefabFactory<TArgs>;
}): PrefabDefinition<TArgs> {
  if (config.id.trim().length === 0) {
    throw new Error("Prefab id is required.");
  }

  return Object.freeze({
    id: config.id,
    create: config.create,
    spawn: (
      world: World,
      args: TArgs,
      context: Partial<PrefabContext> = {}
    ) => {
      const prefabContext: PrefabContext = {
        world,
        random: context.random ?? world.random,
        sceneId: context.sceneId
      };
      const definitions = normalizePrefabDefinitions(
        config.create(args, prefabContext)
      );

      return definitions.map((definition) => world.spawn(definition));
    }
  });
}

function normalizePrefabDefinitions(
  definitions: EntityDefinition | readonly EntityDefinition[]
): readonly EntityDefinition[] {
  return Array.isArray(definitions) ? definitions : [definitions as EntityDefinition];
}
