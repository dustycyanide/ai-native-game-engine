import { createPlaceholderAssetManifest } from "./assets";
import { indexRepository, type RepositoryIndex } from "./repoIndex";
import {
  runDeterministicReplay,
  type SimulationOptions,
  type SimulationReport
} from "./simulation";

export type EvalCheckStatus = "pass" | "fail";

export type EvalCheck = {
  id: string;
  status: EvalCheckStatus;
  summary: string;
  details?: Record<string, unknown>;
};

export type GameForgeEvalOptions = SimulationOptions & {
  repoRoot?: string;
};

export type GameForgeEvalReport = {
  kind: "game-forge.playability-eval";
  status: "pass" | "fail";
  scene: string;
  seed: number;
  frames: number;
  checks: readonly EvalCheck[];
  simulation: SimulationReport;
  repoIndex?: RepositoryIndex;
  placeholderAssets: ReturnType<typeof createPlaceholderAssetManifest>;
};

export function runGameForgeEval(
  options: GameForgeEvalOptions = {}
): GameForgeEvalReport {
  const replay = runDeterministicReplay(options);
  const simulation = replay.simulation;
  const snapshot = simulation.snapshot;
  const repoIndex =
    options.repoRoot === undefined ? undefined : indexRepository(options.repoRoot);
  const placeholderAssets = createPlaceholderAssetManifest();
  const snapshotBytes = JSON.stringify(snapshot).length;
  const checks: EvalCheck[] = [
    {
      id: "simulation.advanced",
      status: snapshot.frame === simulation.frames ? "pass" : "fail",
      summary: `Simulation advanced to frame ${snapshot.frame}.`,
      details: {
        expectedFrames: simulation.frames,
        actualFrame: snapshot.frame
      }
    },
    {
      id: "simulation.deterministicReplay",
      status: replay.deterministic ? "pass" : "fail",
      summary: replay.deterministic
        ? "Repeated replay produced an identical world digest."
        : "Repeated replay produced a different world digest.",
      details: {
        digest: replay.digest,
        secondDigest: replay.secondDigest
      }
    },
    {
      id: "arena.playerPresent",
      status: snapshot.arena.player === undefined ? "fail" : "pass",
      summary:
        snapshot.arena.player === undefined
          ? "Arena player entity is missing."
          : "Arena player entity is present in the bounded snapshot."
    },
    {
      id: "arena.acceptsScriptedInput",
      status: simulation.script.activeFrames > 0 ? "pass" : "fail",
      summary: `Scripted input was active for ${simulation.script.activeFrames} frame(s).`,
      details: {
        script: simulation.script.id,
        actionUsage: simulation.script.actionUsage
      }
    },
    {
      id: "arena.movement",
      status:
        snapshot.arena.player !== undefined &&
        (Math.abs(snapshot.arena.player.x) > 1 ||
          Math.abs(snapshot.arena.player.y) > 1) &&
        (simulation.script.actionUsage.moveUp > 0 ||
          simulation.script.actionUsage.moveDown > 0 ||
          simulation.script.actionUsage.moveLeft > 0 ||
          simulation.script.actionUsage.moveRight > 0)
          ? "pass"
          : "fail",
      summary:
        snapshot.arena.player === undefined
          ? "Arena player movement could not be measured because the player is missing."
          : `Arena player moved to (${snapshot.arena.player.x.toFixed(2)}, ${snapshot.arena.player.y.toFixed(2)}).`,
      details: {
        player: snapshot.arena.player,
        movementInput: {
          moveUp: simulation.script.actionUsage.moveUp,
          moveDown: simulation.script.actionUsage.moveDown,
          moveLeft: simulation.script.actionUsage.moveLeft,
          moveRight: simulation.script.actionUsage.moveRight
        }
      }
    },
    {
      id: "arena.enemies",
      status:
        snapshot.arena.enemies.length > 0 &&
        snapshot.arena.state.enemiesSpawned > 0
          ? "pass"
          : "fail",
      summary: `Arena has ${snapshot.arena.enemies.length} live enemy/enemies and spawned ${snapshot.arena.state.enemiesSpawned}.`,
      details: {
        liveEnemies: snapshot.arena.enemies.length,
        enemiesSpawned: snapshot.arena.state.enemiesSpawned
      }
    },
    {
      id: "arena.projectiles",
      status:
        snapshot.arena.state.shotsFired > 0 ||
        snapshot.arena.state.damageDealt > 0 ||
        snapshot.arena.state.kills > 0
          ? "pass"
          : "fail",
      summary: `Arena combat recorded ${snapshot.arena.state.shotsFired} shot(s), ${snapshot.arena.state.damageDealt} damage, and ${snapshot.arena.state.kills} kill(s).`,
      details: snapshot.arena.state
    },
    {
      id: "snapshot.bounded",
      status: snapshotBytes < 40_000 ? "pass" : "fail",
      summary: `Default devtools snapshot is ${snapshotBytes} JSON bytes.`,
      details: {
        maxBytes: 40_000,
        bytes: snapshotBytes
      }
    },
    {
      id: "simulation.noErrors",
      status:
        replay.status === "ok" && snapshot.debug.warnings.length === 0
          ? "pass"
          : "fail",
      summary:
        snapshot.debug.warnings.length === 0
          ? "Headless simulation completed without captured warnings."
          : `Headless simulation completed with ${snapshot.debug.warnings.length} warning(s).`,
      details: {
        replayStatus: replay.status,
        warnings: snapshot.debug.warnings
      }
    },
    {
      id: "repo.indexed",
      status:
        repoIndex === undefined ||
        (repoIndex.keyFiles["src/cli/forge.ts"] &&
          repoIndex.keyFiles["src/harness/simulation.ts"] &&
          repoIndex.keyFiles["src/engine/devtools/forgeDevtools.ts"])
          ? "pass"
          : "fail",
      summary:
        repoIndex === undefined
          ? "Repository index was not requested."
          : `Repository index found ${repoIndex.totals.files} file(s).`,
      details: repoIndex?.keyFiles
    },
    {
      id: "assets.placeholders",
      status: placeholderAssets.assets.length >= 4 ? "pass" : "fail",
      summary: `Generated ${placeholderAssets.assets.length} placeholder asset descriptor(s).`
    }
  ];
  const status = checks.every((check) => check.status === "pass") ? "pass" : "fail";

  return {
    kind: "game-forge.playability-eval",
    status,
    scene: simulation.scene,
    seed: simulation.seed,
    frames: simulation.frames,
    checks,
    simulation,
    ...(repoIndex === undefined ? {} : { repoIndex }),
    placeholderAssets
  };
}
