import { describe, expect, it } from "vitest";
import {
  createCommandHelp,
  createScaffoldReport,
  scaffoldCommands
} from "../src/harness/scaffold";

describe("Game Forge scaffold harness", () => {
  it("exposes the required scaffold CLI commands", () => {
    expect(scaffoldCommands).toEqual([
      "eval",
      "sim",
      "inspect",
      "screenshot",
      "docs",
      "generate"
    ]);
  });

  it("builds deterministic sim reports from CLI arguments", () => {
    const report = createScaffoldReport("sim", [
      "--scene",
      "arena_01",
      "--frames",
      "600",
      "--seed",
      "123"
    ]);

    expect(report).toMatchObject({
      command: "sim",
      status: "ok",
      scene: "arena_01",
      frames: 600,
      seed: 123
    });
  });

  it("documents generator help in the command list", () => {
    expect(createCommandHelp()).toContain("forge generate --help");
  });
});
