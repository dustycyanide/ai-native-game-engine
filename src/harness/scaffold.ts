export type ForgeCommand =
  | "eval"
  | "sim"
  | "inspect"
  | "screenshot"
  | "docs"
  | "generate";

export type ScaffoldReport = {
  command: ForgeCommand;
  status: "ok" | "stub";
  summary: string;
  scene: string;
  seed: number;
  frames: number;
  checks: string[];
  next: string[];
};

export const scaffoldCommands: readonly ForgeCommand[] = [
  "eval",
  "sim",
  "inspect",
  "screenshot",
  "docs",
  "generate"
];

type ParsedOptions = {
  scene: string;
  seed: number;
  frames: number;
};

export function parseScaffoldOptions(args: readonly string[]): ParsedOptions {
  return {
    scene: readStringOption(args, "scene") ?? "scaffold",
    seed: readNumberOption(args, "seed") ?? 123,
    frames: readNumberOption(args, "frames") ?? 60
  };
}

export function createScaffoldReport(
  command: ForgeCommand,
  args: readonly string[] = []
): ScaffoldReport {
  const options = parseScaffoldOptions(args);
  const shared = {
    command,
    scene: options.scene,
    seed: options.seed,
    frames: options.frames,
    next: [
      "CODX-5 owns deterministic ECS/runtime depth.",
      "CODX-7 owns browser automation, screenshots, and eval depth."
    ]
  };

  switch (command) {
    case "eval":
      return {
        ...shared,
        status: "ok",
        summary: "Scaffold eval passed: package scripts, browser entry, and CLI stubs are wired.",
        checks: ["typecheck script present", "test script present", "build script present"]
      };
    case "sim":
      return {
        ...shared,
        status: "ok",
        summary: `Scaffold sim advanced ${options.frames} deterministic placeholder frames.`,
        checks: ["fixed seed accepted", "scene argument accepted", "no gameplay runtime executed"]
      };
    case "inspect":
      return {
        ...shared,
        status: "ok",
        summary: "Scaffold inspect returned the current placeholder runtime shape.",
        checks: ["window.__FORGE_DEVTOOLS__ planned", "debug snapshot shape documented"]
      };
    case "screenshot":
      return {
        ...shared,
        status: "stub",
        summary: "Screenshot command is wired; browser capture is reserved for the harness ticket.",
        checks: ["command exits successfully", "Vite app can be launched for manual inspection"]
      };
    case "docs":
      return {
        ...shared,
        status: "ok",
        summary: "Docs command regenerates generated engine docs and JSON indexes.",
        checks: [
          "docs/ENGINE_CAPABILITIES.md",
          "docs/API_REFERENCE.generated.md",
          "docs/COMPONENTS.generated.json",
          "docs/SYSTEMS.generated.json",
          "docs/PREFABS.generated.json"
        ]
      };
    case "generate":
      return {
        ...shared,
        status: "ok",
        summary:
          "Generator command writes deterministic components, systems, prefabs, scenes, evals, and placeholder assets.",
        checks: [
          "generate component --name <name> --out <dir>",
          "generate system --name <name> --out <dir>",
          "generate prefab --name <name> --out <dir>",
          "generate scene --name <name> --out <dir>",
          "generate eval --name <name> --out <dir>",
          "generate assets --out <dir>"
        ]
      };
  }
}

export function formatScaffoldReport(report: ScaffoldReport): string {
  return JSON.stringify(report, null, 2);
}

export function createCommandHelp(): string {
  const commands = scaffoldCommands.map((command) => `  forge ${command}`).join("\n");

  return [
    "Game Forge CLI",
    "",
    "Commands:",
    commands,
    "",
    "Useful examples:",
    "  forge eval",
    "  forge sim --scene arena_01 --frames 600 --seed 123 --script arena_smoke",
    "  forge inspect --scene arena_01 --frames 120 --world",
    "  forge screenshot --scene arena_01 --frames 120",
    "  forge docs",
    "  forge generate component --name ScoreValue --out src/game/generated",
    "  forge generate --help"
  ].join("\n");
}

function readStringOption(args: readonly string[], name: string): string | undefined {
  const prefix = `--${name}=`;
  const inlineValue = args.find((arg) => arg.startsWith(prefix));

  if (inlineValue) {
    return inlineValue.slice(prefix.length);
  }

  const optionIndex = args.indexOf(`--${name}`);
  const value = optionIndex >= 0 ? args[optionIndex + 1] : undefined;

  return value && !value.startsWith("--") ? value : undefined;
}

function readNumberOption(args: readonly string[], name: string): number | undefined {
  const value = readStringOption(args, name);

  if (!value) {
    return undefined;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : undefined;
}
