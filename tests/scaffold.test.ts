import { describe, expect, it } from "vitest";
import {
  createCommandHelp,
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

  it("documents replay, inspection, screenshot, and generator entry points", () => {
    expect(createCommandHelp()).toContain("forge sim --scene arena_01");
    expect(createCommandHelp()).toContain("forge inspect --scene arena_01");
    expect(createCommandHelp()).toContain("forge screenshot --scene arena_01");
    expect(createCommandHelp()).toContain("forge generate --help");
  });
});
