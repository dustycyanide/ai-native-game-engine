import type { ArenaDebugSnapshot } from "../gameplay";
import type { EntityDefinition, EntitySnapshot, WorldSnapshot } from "../ecs";
import type { SerializableRecord } from "../core";
import type { ActionName, ScriptedInputDefinition } from "../input";

export type ForgeEntityQuery = {
  tag?: string;
  components?: readonly string[];
  limit?: number;
};

export type ForgeEntityMutation = {
  entityId: number;
  components?: Record<string, SerializableRecord>;
  addTags?: readonly string[];
  removeTags?: readonly string[];
};

export type ForgeInputStatePatch = Partial<Record<ActionName, boolean>>;

export type ForgeDevtoolsApi = {
  snapshot: () => ArenaDebugSnapshot;
  pause: () => { status: "paused"; frame: number };
  resume: () => { status: "running"; frame: number };
  step: (frames?: number) => ArenaDebugSnapshot;
  setInput: (actions: ForgeInputStatePatch) => ArenaDebugSnapshot;
  replayInput: (
    script: ScriptedInputDefinition,
    frames?: number
  ) => ArenaDebugSnapshot;
  queryEntities: (query?: ForgeEntityQuery) => EntitySnapshot[];
  mutateEntity: (mutation: ForgeEntityMutation) => EntitySnapshot | undefined;
  spawnEntity: (definition: EntityDefinition) => EntitySnapshot;
  screenshot: () => string;
  spawnEnemy: () => ArenaDebugSnapshot;
  destroyEntity: (entityId: number) => boolean;
  worldSnapshot: () => WorldSnapshot;
};

export type ForgeDevtoolsOptions = ForgeDevtoolsApi;

declare global {
  interface Window {
    __FORGE_DEVTOOLS__?: ForgeDevtoolsApi;
  }
}

export function createForgeDevtoolsApi(
  options: ForgeDevtoolsOptions
): ForgeDevtoolsApi {
  return {
    snapshot: options.snapshot,
    pause: options.pause,
    resume: options.resume,
    step: options.step,
    setInput: options.setInput,
    replayInput: options.replayInput,
    queryEntities: options.queryEntities,
    mutateEntity: options.mutateEntity,
    spawnEntity: options.spawnEntity,
    screenshot: options.screenshot,
    spawnEnemy: options.spawnEnemy,
    destroyEntity: options.destroyEntity,
    worldSnapshot: options.worldSnapshot
  };
}

export function installForgeDevtools(
  target: Window,
  api: ForgeDevtoolsApi
): () => void {
  target.__FORGE_DEVTOOLS__ = api;

  return () => {
    if (target.__FORGE_DEVTOOLS__ === api) {
      delete target.__FORGE_DEVTOOLS__;
    }
  };
}
