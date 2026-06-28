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

hudElement.innerHTML = `
  <section class="forge-hud" aria-label="Game Forge scaffold status">
    <div>
      <strong>Game Forge</strong>
      <span>TypeScript + Vite scaffold</span>
    </div>
    <div class="forge-pill">seed ${seed}</div>
    <div class="forge-pill">browser boot ok</div>
  </section>
`;

debugElement.innerHTML = `
  <pre class="forge-debug" aria-label="Game Forge scaffold debug state"></pre>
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
  const pixelRatio = window.devicePixelRatio || 1;
  const width = Math.max(1, Math.floor(canvasElement.clientWidth * pixelRatio));
  const height = Math.max(1, Math.floor(canvasElement.clientHeight * pixelRatio));

  if (canvasElement.width !== width || canvasElement.height !== height) {
    canvasElement.width = width;
    canvasElement.height = height;
  }
}

function drawScaffold(): void {
  const width = canvasElement.width;
  const height = canvasElement.height;
  const centerX = width / 2;
  const centerY = height / 2;
  const pulse = 0.5 + Math.sin(frame / 36) * 0.5;

  canvasContext.clearRect(0, 0, width, height);
  canvasContext.fillStyle = "#111318";
  canvasContext.fillRect(0, 0, width, height);

  canvasContext.strokeStyle = "rgba(148, 163, 184, 0.16)";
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

  canvasContext.fillStyle = `rgba(74, 222, 128, ${0.16 + pulse * 0.08})`;
  canvasContext.beginPath();
  canvasContext.arc(centerX, centerY, Math.min(width, height) * 0.14, 0, Math.PI * 2);
  canvasContext.fill();

  canvasContext.strokeStyle = "#4ade80";
  canvasContext.lineWidth = 3;
  canvasContext.strokeRect(centerX - 96, centerY - 56, 192, 112);

  canvasContext.fillStyle = "#f8fafc";
  canvasContext.font = "700 32px Inter, system-ui, sans-serif";
  canvasContext.textAlign = "center";
  canvasContext.fillText("Game Forge", centerX, centerY - 8);

  canvasContext.fillStyle = "#cbd5e1";
  canvasContext.font = "16px Inter, system-ui, sans-serif";
  canvasContext.fillText("scaffold ready", centerX, centerY + 24);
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
