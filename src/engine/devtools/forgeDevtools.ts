import type { ArenaDebugSnapshot } from "../gameplay";
import type { WorldSnapshot } from "../ecs";

export type ForgeDevtoolsApi = {
  snapshot: () => ArenaDebugSnapshot;
  pause: () => { status: "paused"; frame: number };
  resume: () => { status: "running"; frame: number };
  step: (frames?: number) => ArenaDebugSnapshot;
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
