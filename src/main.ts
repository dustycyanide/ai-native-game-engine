import "./styles.css";
import {
  createForgeDevtoolsApi,
  createSystemScheduler,
  createWorld,
  installForgeDevtools
} from "./engine";
import {
  ARENA_STATE_RESOURCE,
  createArenaDebugSnapshot,
  createArenaWorldSnapshot,
  enemyPrefab,
  readArenaState,
  sampleArenaScene,
  setArenaInput,
  type ArenaDebugSnapshot
} from "./engine/gameplay";
import {
  actionJustPressed,
  createBrowserActionInput
} from "./engine/input";
import {
  createArenaRenderScene,
  createThreeRendererAdapter
} from "./engine/render";

const FIXED_DELTA_MS = 1000 / 60;
const seed = 123;

const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas");
const hudRoot = document.querySelector<HTMLElement>("#hud-root");
const debugRoot = document.querySelector<HTMLElement>("#debug-root");

if (!canvas || !hudRoot || !debugRoot) {
  throw new Error("Game Forge boot failed: expected canvas and UI roots.");
}

const canvasElement = canvas;
const hudElement = hudRoot;
const debugElement = debugRoot;

const world = createWorld({ seed, fixedDeltaMs: FIXED_DELTA_MS });
const sceneLoad = sampleArenaScene.load(world, {
  seed,
  fixedDeltaMs: FIXED_DELTA_MS
});
const scheduler = createSystemScheduler(sceneLoad.systems);
const input = createBrowserActionInput({
  target: window,
  pointerElement: canvasElement
});
const renderer = createThreeRendererAdapter({
  canvas: canvasElement,
  background: "#161b22"
});

let running = true;
let debugVisible = true;
let animationId = 0;

hudElement.innerHTML = `
  <section class="forge-hud" aria-label="Game Forge arena status">
    <div class="forge-title">
      <span>Game Forge</span>
      <strong>Arena 01</strong>
    </div>
    <dl class="forge-status-list">
      <div>
        <dt>Score</dt>
        <dd data-hud="score">0</dd>
      </div>
      <div>
        <dt>HP</dt>
        <dd data-hud="health">100</dd>
      </div>
      <div>
        <dt>Enemies</dt>
        <dd data-hud="enemies">0</dd>
      </div>
      <div>
        <dt>Frame</dt>
        <dd data-hud="frame">0</dd>
      </div>
    </dl>
  </section>
`;

debugElement.innerHTML = `
  <section class="forge-debug-card" aria-label="Game Forge arena debug state">
    <div class="forge-debug-header">
      <span>Devtools snapshot</span>
      <span data-debug-status>live</span>
    </div>
    <pre class="forge-debug"></pre>
  </section>
`;

const debugCard = requireElement<HTMLElement>(".forge-debug-card", debugElement);
const debugPanel = requireElement<HTMLPreElement>(".forge-debug", debugElement);
const debugStatus = requireElement<HTMLElement>("[data-debug-status]", debugElement);
const hudScore = requireElement<HTMLElement>("[data-hud='score']", hudElement);
const hudHealth = requireElement<HTMLElement>("[data-hud='health']", hudElement);
const hudEnemies = requireElement<HTMLElement>("[data-hud='enemies']", hudElement);
const hudFrame = requireElement<HTMLElement>("[data-hud='frame']", hudElement);

renderer.init();

const observer = new ResizeObserver(() => {
  renderArena();
});

observer.observe(canvasElement);

const uninstallDevtools = installForgeDevtools(
  window,
  createForgeDevtoolsApi({
    snapshot: () => createArenaDebugSnapshot(world, running ? "running" : "paused"),
    pause: () => {
      running = false;
      window.cancelAnimationFrame(animationId);
      renderArena();
      return { status: "paused", frame: world.time.frame };
    },
    resume: () => {
      if (!running) {
        running = true;
        startLoop();
      }

      return { status: "running", frame: world.time.frame };
    },
    step: (frames = 1) => {
      const count = Math.max(1, Math.min(600, Math.floor(frames)));

      for (let frame = 0; frame < count; frame += 1) {
        advanceSimulationFrame();
      }

      renderArena();
      return createArenaDebugSnapshot(world, running ? "running" : "paused");
    },
    screenshot: () => renderer.screenshot(),
    spawnEnemy: () => {
      spawnDebugEnemy();
      renderArena();
      return createArenaDebugSnapshot(world, running ? "running" : "paused");
    },
    destroyEntity: (entityId: number) => world.destroy(entityId),
    worldSnapshot: () => createArenaWorldSnapshot(world)
  })
);

renderArena();
startLoop();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    running = false;
    observer.disconnect();
    input.dispose();
    renderer.dispose();
    uninstallDevtools();
    window.cancelAnimationFrame(animationId);
  });
}

function startLoop(): void {
  window.cancelAnimationFrame(animationId);
  animationId = window.requestAnimationFrame(frameLoop);
}

function frameLoop(): void {
  advanceSimulationFrame();
  renderArena();

  if (running) {
    animationId = window.requestAnimationFrame(frameLoop);
  }
}

function advanceSimulationFrame(): void {
  const inputSnapshot = input.snapshot(world.time.frame + 1);

  if (actionJustPressed(inputSnapshot, "debugToggle")) {
    debugVisible = !debugVisible;
    debugCard.hidden = !debugVisible;
  }

  setArenaInput(world, inputSnapshot);
  scheduler.step(world, { deltaMs: FIXED_DELTA_MS });

  if (actionJustPressed(inputSnapshot, "pause")) {
    running = false;
    window.cancelAnimationFrame(animationId);
  }
}

function renderArena(): void {
  renderer.resize(
    canvasElement.clientWidth,
    canvasElement.clientHeight,
    window.devicePixelRatio || 1
  );
  renderer.beginFrame();
  renderer.drawScene(createArenaRenderScene(world));
  renderer.endFrame();

  const snapshot = createArenaDebugSnapshot(
    world,
    running ? "running" : "paused"
  );

  updateHud(snapshot);
  updateDebugPanel(snapshot);
}

function updateHud(snapshot: ArenaDebugSnapshot): void {
  hudScore.textContent = String(snapshot.arena.state.score);
  hudHealth.textContent = String(
    Math.round(snapshot.arena.player?.health?.current ?? 0)
  );
  hudEnemies.textContent = String(snapshot.arena.enemies.length);
  hudFrame.textContent = String(snapshot.frame);
}

function updateDebugPanel(snapshot: ArenaDebugSnapshot): void {
  debugStatus.textContent = snapshot.status;
  debugPanel.textContent = JSON.stringify(
    {
      status: snapshot.status,
      scene: snapshot.scene,
      frame: snapshot.frame,
      score: snapshot.arena.state.score,
      player: snapshot.arena.player,
      enemies: snapshot.arena.enemies.length,
      projectiles: snapshot.arena.projectiles.length,
      recentDamage: snapshot.arena.recentDamage,
      metrics: snapshot.debug.metrics,
      warnings: snapshot.debug.warnings
    },
    null,
    2
  );
}

function spawnDebugEnemy(): void {
  const state = readArenaState(world);

  enemyPrefab.spawn(world, {
    name: `Enemy ${world.findTagged("enemy").length + state.enemiesSpawned + 1}`,
    x: world.random.range(-260, 260),
    y: world.random.range(-160, 160),
    speed: 60
  });
  world.resources.set(ARENA_STATE_RESOURCE, {
    ...state,
    enemiesSpawned: state.enemiesSpawned + 1
  });
}

function requireElement<TElement extends Element>(
  selector: string,
  root: ParentNode
): TElement {
  const element = root.querySelector<TElement>(selector);

  if (!element) {
    throw new Error(`Game Forge boot failed: missing ${selector}.`);
  }

  return element;
}
