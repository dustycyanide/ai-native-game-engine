import { describe, expect, it } from "vitest";
import {
  createScriptedInputPlayer,
  type ScriptedInputDefinition
} from "../src/engine/input";
import {
  buildBrowserRuntimeUrl,
  parseCliOptions,
  runArenaSimulation,
  runDeterministicReplay,
  runGameForgeEval
} from "../src/harness";

describe("scripted input", () => {
  it("replays deterministic frame actions and held-frame transitions", () => {
    const script: ScriptedInputDefinition = {
      id: "test-script",
      segments: [
        {
          startFrame: 2,
          endFrame: 3,
          actions: ["moveRight", "fire"]
        },
        {
          startFrame: 3,
          durationFrames: 2,
          actions: ["dash"]
        }
      ]
    };
    const player = createScriptedInputPlayer(script);
    const first = player.snapshot(1).snapshot;
    const second = player.snapshot(2, first).snapshot;
    const third = player.snapshot(3, second).snapshot;
    const fourth = player.snapshot(4, third).snapshot;

    expect(first.actions.moveRight.pressed).toBe(false);
    expect(second.actions.moveRight).toMatchObject({
      pressed: true,
      justPressed: true,
      heldFrames: 1
    });
    expect(third.actions.moveRight).toMatchObject({
      pressed: true,
      justPressed: false,
      heldFrames: 2
    });
    expect(third.actions.dash).toMatchObject({
      pressed: true,
      justPressed: true,
      heldFrames: 1
    });
    expect(fourth.actions.moveRight).toMatchObject({
      pressed: false,
      justReleased: true,
      heldFrames: 0
    });
    expect(fourth.actions.dash).toMatchObject({
      pressed: true,
      justPressed: false,
      heldFrames: 2
    });
  });
});

describe("CLI and browser harness options", () => {
  it("lets appended npm args override baked package-script defaults", () => {
    expect(
      parseCliOptions([
        "--scene",
        "arena_01",
        "--frames",
        "600",
        "--seed",
        "123",
        "--",
        "--frames",
        "10",
        "--seed=999"
      ])
    ).toMatchObject({
      scene: "arena_01",
      frames: 10,
      seed: 999
    });
  });

  it("builds screenshot URLs that pause runtime drift and pass seed/scene", () => {
    const url = new URL(
      buildBrowserRuntimeUrl("http://127.0.0.1:5173/", {
        scene: "arena_01",
        seed: 999
      })
    );

    expect(url.searchParams.get("harness")).toBe("1");
    expect(url.searchParams.get("scene")).toBe("arena_01");
    expect(url.searchParams.get("seed")).toBe("999");
  });
});

describe("agent harness", () => {
  it("runs deterministic arena replays without including full world by default", () => {
    const replay = runDeterministicReplay({
      scene: "arena_01",
      seed: 123,
      frames: 240
    });

    expect(replay).toMatchObject({
      kind: "game-forge.replay",
      status: "ok",
      deterministic: true
    });
    expect(replay.digest).toBe(replay.secondDigest);
    expect(replay.simulation.snapshot.frame).toBe(240);
    expect(replay.simulation.world).toBeUndefined();
    expect(replay.simulation.script.activeFrames).toBe(240);
  });

  it("keeps full world serialization explicit for inspection", () => {
    const bounded = runArenaSimulation({
      scene: "arena_01",
      seed: 123,
      frames: 30
    });
    const full = runArenaSimulation({
      scene: "arena_01",
      seed: 123,
      frames: 30,
      includeWorld: true
    });

    expect(bounded.world).toBeUndefined();
    expect(full.world?.entities.length).toBeGreaterThan(0);
    expect(full.digest).toBe(bounded.digest);
  });

  it("produces a passing playability report for the arena", () => {
    const report = runGameForgeEval({
      scene: "arena_01",
      seed: 123,
      frames: 600,
      repoRoot: process.cwd()
    });

    expect(report.status).toBe("pass");
    expect(report.checks.map((check) => check.id)).toEqual([
      "simulation.advanced",
      "simulation.deterministicReplay",
      "arena.playerPresent",
      "arena.acceptsScriptedInput",
      "arena.movement",
      "arena.enemies",
      "arena.projectiles",
      "snapshot.bounded",
      "simulation.noErrors",
      "repo.indexed",
      "assets.placeholders"
    ]);
    expect(report.simulation.snapshot.arena.state.shotsFired).toBeGreaterThan(0);
    expect(report.repoIndex?.keyFiles["src/harness/simulation.ts"]).toBe(true);
    expect(report.placeholderAssets.assets).toHaveLength(4);
  });
});
