import "./styles.css";
import { createArenaScene } from "./game/arenaScene";
import { GameRuntime } from "./engine/core/runtime";

const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas");
const hudRoot = document.querySelector<HTMLElement>("#hud-root");
const debugRoot = document.querySelector<HTMLElement>("#debug-root");

if (!canvas || !hudRoot || !debugRoot) {
  throw new Error("Game Forge boot failed: expected canvas and UI roots.");
}

const runtime = new GameRuntime({
  canvas,
  hudRoot,
  debugRoot,
  scene: createArenaScene(),
  seed: 123
});

await runtime.start();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    runtime.stop();
  });
}
