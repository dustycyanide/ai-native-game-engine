import "./styles.css";

type ForgeScaffoldSnapshot = {
  status: "booted";
  app: "Game Forge";
  scene: "scaffold";
  seed: number;
  frame: number;
  commands: string[];
  nextTickets: string[];
};

declare global {
  interface Window {
    __FORGE_DEVTOOLS__?: {
      snapshot: () => ForgeScaffoldSnapshot;
      pause: () => { status: "paused"; frame: number };
      resume: () => { status: "running"; frame: number };
    };
  }
}

const canvas = document.querySelector<HTMLCanvasElement>("#game-canvas");
const hudRoot = document.querySelector<HTMLElement>("#hud-root");
const debugRoot = document.querySelector<HTMLElement>("#debug-root");

if (!canvas || !hudRoot || !debugRoot) {
  throw new Error("Game Forge boot failed: expected canvas and UI roots.");
}

const canvasElement = canvas;
const hudElement = hudRoot;
const debugElement = debugRoot;
const seed = 123;
const commands = ["eval", "sim", "inspect", "screenshot", "docs", "generate"];
let frame = 0;
let running = true;
let animationId = 0;

const context = canvasElement.getContext("2d");

if (!context) {
  throw new Error("Game Forge boot failed: expected a 2D canvas context.");
}

const canvasContext = context;
let canvasSize = { width: 1, height: 1 };

hudElement.innerHTML = `
  <section class="forge-hud" aria-label="Game Forge scaffold status">
    <div class="forge-title">
      <span>Game Forge</span>
      <strong>Scaffold workspace</strong>
    </div>
    <dl class="forge-status-list">
      <div>
        <dt>Seed</dt>
        <dd>${seed}</dd>
      </div>
      <div>
        <dt>Route</dt>
        <dd>Vite</dd>
      </div>
      <div>
        <dt>Runtime</dt>
        <dd>Booted</dd>
      </div>
    </dl>
  </section>
`;

debugElement.innerHTML = `
  <section class="forge-debug-card" aria-label="Game Forge scaffold debug state">
    <div class="forge-debug-header">
      <span>Devtools snapshot</span>
      <span>live</span>
    </div>
    <pre class="forge-debug"></pre>
  </section>
`;

const debugPanel = debugElement.querySelector<HTMLPreElement>(".forge-debug");

if (!debugPanel) {
  throw new Error("Game Forge boot failed: expected debug panel.");
}

const debugPanelElement = debugPanel;

function createSnapshot(): ForgeScaffoldSnapshot {
  return {
    status: "booted",
    app: "Game Forge",
    scene: "scaffold",
    seed,
    frame,
    commands,
    nextTickets: ["CODX-5 deterministic runtime", "CODX-7 harness loop"]
  };
}

function resizeCanvas(): void {
  const pixelRatio = Math.max(1, window.devicePixelRatio || 1);
  const width = Math.max(1, Math.floor(canvasElement.clientWidth));
  const height = Math.max(1, Math.floor(canvasElement.clientHeight));
  const backingWidth = Math.floor(width * pixelRatio);
  const backingHeight = Math.floor(height * pixelRatio);

  if (canvasElement.width !== backingWidth || canvasElement.height !== backingHeight) {
    canvasElement.width = backingWidth;
    canvasElement.height = backingHeight;
  }

  canvasContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  canvasSize = { width, height };
}

function drawScaffold(): void {
  const { width, height } = canvasSize;
  const centerX = width / 2;
  const centerY = height / 2;
  const pulse = 0.5 + Math.sin(frame / 36) * 0.5;
  const stageWidth = Math.min(320, Math.max(220, width - 48));
  const stageHeight = Math.min(176, Math.max(128, height - 180));
  const stageX = centerX - stageWidth / 2;
  const stageY = centerY - stageHeight / 2;

  canvasContext.clearRect(0, 0, width, height);
  canvasContext.fillStyle = "rgb(16 18 23)";
  canvasContext.fillRect(0, 0, width, height);

  canvasContext.strokeStyle = "rgb(60 68 82 / 0.36)";
  canvasContext.lineWidth = 1;
  for (let x = 0; x < width; x += 48) {
    canvasContext.beginPath();
    canvasContext.moveTo(x, 0);
    canvasContext.lineTo(x, height);
    canvasContext.stroke();
  }

  for (let y = 0; y < height; y += 48) {
    canvasContext.beginPath();
    canvasContext.moveTo(0, y);
    canvasContext.lineTo(width, y);
    canvasContext.stroke();
  }

  canvasContext.fillStyle = "rgb(18 22 28)";
  canvasContext.strokeStyle = "rgb(98 113 134 / 0.72)";
  canvasContext.lineWidth = 1;
  canvasContext.fillRect(stageX, stageY, stageWidth, stageHeight);
  canvasContext.strokeRect(stageX, stageY, stageWidth, stageHeight);

  canvasContext.strokeStyle = "rgb(78 91 110 / 0.6)";
  canvasContext.beginPath();
  canvasContext.moveTo(centerX, stageY + 24);
  canvasContext.lineTo(centerX, stageY + stageHeight - 24);
  canvasContext.moveTo(stageX + 24, centerY);
  canvasContext.lineTo(stageX + stageWidth - 24, centerY);
  canvasContext.stroke();

  canvasContext.fillStyle = `rgb(88 213 141 / ${0.12 + pulse * 0.08})`;
  canvasContext.beginPath();
  canvasContext.arc(centerX, centerY, 46, 0, Math.PI * 2);
  canvasContext.fill();

  canvasContext.strokeStyle = "rgb(88 213 141)";
  canvasContext.lineWidth = 2;
  canvasContext.strokeRect(centerX - 72, centerY - 40, 144, 80);

  canvasContext.fillStyle = "rgb(238 243 248)";
  canvasContext.font = "700 20px Inter, system-ui, sans-serif";
  canvasContext.textAlign = "center";
  canvasContext.fillText("Scaffold Scene", centerX, centerY - 6);

  canvasContext.fillStyle = "rgb(185 197 212)";
  canvasContext.font = "13px Inter, system-ui, sans-serif";
  canvasContext.fillText(`frame ${frame} | seed ${seed}`, centerX, centerY + 20);

  canvasContext.fillStyle = "rgb(148 162 181)";
  canvasContext.font = "12px Inter, system-ui, sans-serif";
  canvasContext.textAlign = "left";
  canvasContext.fillText("viewport", stageX + 12, stageY + 20);
}

function render(): void {
  if (!running) {
    return;
  }

  frame += 1;
  resizeCanvas();
  drawScaffold();
  debugPanelElement.textContent = JSON.stringify(createSnapshot(), null, 2);
  animationId = window.requestAnimationFrame(render);
}

const observer = new ResizeObserver(() => {
  resizeCanvas();
  drawScaffold();
});

observer.observe(canvasElement);

window.__FORGE_DEVTOOLS__ = {
  snapshot: createSnapshot,
  pause: () => {
    running = false;
    window.cancelAnimationFrame(animationId);
    return { status: "paused", frame };
  },
  resume: () => {
    if (!running) {
      running = true;
      render();
    }

    return { status: "running", frame };
  }
};

render();

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    running = false;
    observer.disconnect();
    window.cancelAnimationFrame(animationId);
    delete window.__FORGE_DEVTOOLS__;
  });
}
