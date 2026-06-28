import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  createSystemScheduler,
  createWorld,
  type RandomSeed,
  type WorldSnapshot
} from "../engine";
import {
  ARENA_SCENE_ID,
  createArenaDebugSnapshot,
  createArenaWorldSnapshot,
  sampleArenaScene,
  setArenaInput,
  type ArenaDebugSnapshot
} from "../engine/gameplay";
import {
  createEmptyInputSnapshot,
  createScriptedInputPlayer,
  normalizeScriptedInputDefinition,
  summarizeScriptedInputCoverage,
  type ActionName,
  type InputSnapshot,
  type ScriptedInputDefinition
} from "../engine/input";

export type ForgeSceneId = typeof ARENA_SCENE_ID;

export type BuiltInInputScriptId = "idle" | "arena_smoke" | "kite_and_fire";

export type SimulationOptions = {
  scene?: string;
  seed?: RandomSeed;
  frames?: number;
  fixedDeltaMs?: number;
  script?: ScriptedInputDefinition;
  includeWorld?: boolean;
  checkpointFrames?: readonly number[];
};

export type SimulationScriptSummary = {
  id: string;
  description?: string;
  segments: number;
  activeFrames: number;
  actionUsage: Record<ActionName, number>;
};

export type SimulationCheckpoint = {
  frame: number;
  digest: string;
  snapshot: ArenaDebugSnapshot;
};

export type SimulationReport = {
  kind: "game-forge.simulation";
  status: "ok";
  scene: ForgeSceneId;
  requestedSeed: RandomSeed;
  seed: number;
  frames: number;
  fixedDeltaMs: number;
  script: SimulationScriptSummary;
  digest: string;
  snapshot: ArenaDebugSnapshot;
  checkpoints: readonly SimulationCheckpoint[];
  world?: WorldSnapshot;
};

export type ReplayComparisonReport = {
  kind: "game-forge.replay";
  status: "ok" | "failed";
  deterministic: boolean;
  digest: string;
  secondDigest: string;
  simulation: SimulationReport;
};

export const builtInInputScripts: Record<
  BuiltInInputScriptId,
  ScriptedInputDefinition
> = {
  idle: {
    id: "idle",
    description: "No scripted buttons; useful as a baseline for autoplay systems.",
    segments: []
  },
  arena_smoke: {
    id: "arena_smoke",
    description:
      "Moves the player around the arena while firing, covering movement, dash, projectiles, collisions, and spawning.",
    segments: [
      {
        label: "strafe right",
        startFrame: 1,
        endFrame: 120,
        actions: ["moveRight", "fire"]
      },
      {
        label: "descend",
        startFrame: 121,
        endFrame: 240,
        actions: ["moveDown", "fire"]
      },
      {
        label: "dash left",
        startFrame: 241,
        endFrame: 360,
        actions: ["moveLeft", "fire", "dash"]
      },
      {
        label: "climb",
        startFrame: 361,
        endFrame: 480,
        actions: ["moveUp", "fire"]
      },
      {
        label: "hold fire",
        startFrame: 481,
        endFrame: 600,
        actions: ["fire"]
      }
    ]
  },
  kite_and_fire: {
    id: "kite_and_fire",
    description:
      "A longer combat replay that alternates diagonals and sustained fire.",
    segments: [
      {
        label: "north east",
        startFrame: 1,
        endFrame: 150,
        actions: ["moveUp", "moveRight", "fire"]
      },
      {
        label: "south east dash",
        startFrame: 151,
        endFrame: 300,
        actions: ["moveDown", "moveRight", "fire", "dash"]
      },
      {
        label: "south west",
        startFrame: 301,
        endFrame: 450,
        actions: ["moveDown", "moveLeft", "fire"]
      },
      {
        label: "north west dash",
        startFrame: 451,
        endFrame: 600,
        actions: ["moveUp", "moveLeft", "fire", "dash"]
      }
    ]
  }
};

const DEFAULT_FRAMES = 600;
const DEFAULT_SEED = 123;
const DEFAULT_FIXED_DELTA_MS = 1000 / 60;

export function runArenaSimulation(
  options: SimulationOptions = {}
): SimulationReport {
  const scene = options.scene ?? ARENA_SCENE_ID;

  if (scene !== ARENA_SCENE_ID) {
    throw new Error(`Unsupported scene for harness simulation: ${scene}`);
  }

  const frames = normalizeFrameCount(options.frames ?? DEFAULT_FRAMES);
  const seed = options.seed ?? DEFAULT_SEED;
  const fixedDeltaMs = normalizePositiveNumber(
    options.fixedDeltaMs ?? DEFAULT_FIXED_DELTA_MS,
    "fixedDeltaMs"
  );
  const script = normalizeScriptedInputDefinition(
    options.script ?? builtInInputScripts.arena_smoke
  );
  const inputPlayer = createScriptedInputPlayer(script);
  const world = createWorld({ seed, fixedDeltaMs });
  const load = sampleArenaScene.load(world, { seed, fixedDeltaMs });
  const scheduler = createSystemScheduler(load.systems);
  const checkpointFrames = new Set(options.checkpointFrames ?? []);
  const checkpoints: SimulationCheckpoint[] = [];
  let previousInput: InputSnapshot = createEmptyInputSnapshot(0);

  for (let frame = 1; frame <= frames; frame += 1) {
    const frameInput = inputPlayer.snapshot(frame, previousInput).snapshot;
    previousInput = frameInput;

    setArenaInput(world, frameInput);
    scheduler.step(world, { deltaMs: fixedDeltaMs });

    if (checkpointFrames.has(frame)) {
      const snapshot = createArenaDebugSnapshot(world, "paused");
      checkpoints.push({
        frame,
        digest: digestSerializable(createArenaWorldSnapshot(world)),
        snapshot
      });
    }
  }

  const snapshot = createArenaDebugSnapshot(world, "paused");
  const worldSnapshot = createArenaWorldSnapshot(world);
  const coverage = summarizeScriptedInputCoverage(script, frames);
  const report: SimulationReport = {
    kind: "game-forge.simulation",
    status: "ok",
    scene: ARENA_SCENE_ID,
    requestedSeed: seed,
    seed: world.random.seed,
    frames,
    fixedDeltaMs,
    script: {
      id: script.id,
      ...(script.description === undefined
        ? {}
        : { description: script.description }),
      segments: script.segments.length,
      activeFrames: coverage.activeFrames,
      actionUsage: coverage.actionUsage
    },
    digest: digestSerializable(worldSnapshot),
    snapshot,
    checkpoints
  };

  if (options.includeWorld === true) {
    report.world = worldSnapshot;
  }

  return report;
}

export function runDeterministicReplay(
  options: SimulationOptions = {}
): ReplayComparisonReport {
  const first = runArenaSimulation(options);
  const second = runArenaSimulation(options);
  const deterministic = first.digest === second.digest;

  return {
    kind: "game-forge.replay",
    status: deterministic ? "ok" : "failed",
    deterministic,
    digest: first.digest,
    secondDigest: second.digest,
    simulation: first
  };
}

export function resolveBuiltInInputScript(
  scriptId: string | undefined
): ScriptedInputDefinition {
  if (scriptId === undefined || scriptId.length === 0) {
    return builtInInputScripts.arena_smoke;
  }

  if (Object.hasOwn(builtInInputScripts, scriptId)) {
    return builtInInputScripts[scriptId as BuiltInInputScriptId];
  }

  throw new Error(`Unknown built-in input script: ${scriptId}`);
}

export async function readInputScriptReference(
  reference: string | undefined,
  cwd: string
): Promise<ScriptedInputDefinition> {
  if (reference === undefined || reference.length === 0) {
    return builtInInputScripts.arena_smoke;
  }

  if (Object.hasOwn(builtInInputScripts, reference)) {
    return builtInInputScripts[reference as BuiltInInputScriptId];
  }

  const scriptPath = path.isAbsolute(reference)
    ? reference
    : path.resolve(cwd, reference);
  const raw = await readFile(scriptPath, "utf8");
  const parsed = JSON.parse(raw) as ScriptedInputDefinition;

  return normalizeScriptedInputDefinition(parsed);
}

export function digestSerializable(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function normalizeFrameCount(frames: number): number {
  if (!Number.isInteger(frames) || frames < 0) {
    throw new Error("frames must be a non-negative integer.");
  }

  return frames;
}

function normalizePositiveNumber(value: number, label: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a positive finite number.`);
  }

  return value;
}
