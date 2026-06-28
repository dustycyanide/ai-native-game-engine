#!/usr/bin/env node
import process from "node:process";
import {
  captureBrowserScreenshot,
  createCommandHelp,
  createPlaceholderAssetManifest,
  indexRepository,
  readInputScriptReference,
  runArenaSimulation,
  runDeterministicReplay,
  runGameForgeEval,
  scaffoldCommands,
  type ForgeCommand
} from "../harness";

const [commandInput = "help", ...args] = process.argv.slice(2);

void main(commandInput, args).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});

async function main(command: string, args: readonly string[]): Promise<void> {
  if (command === "help" || command === "--help" || command === "-h") {
    console.log(createCommandHelp());
    return;
  }

  if (command === "generate" && args.includes("--help")) {
    console.log([
      "Game Forge generator scaffold",
      "",
      "Available once CODX-8 implements generation:",
      "  forge generate topdown --name <name>",
      "  forge generate platformer --name <name>",
      "  forge generate system --name <name>",
      "  forge generate prefab --name <name>"
    ].join("\n"));
    return;
  }

  if (!isForgeCommand(command)) {
    console.error(`Unknown forge command: ${command}`);
    console.error("");
    console.error(createCommandHelp());
    process.exit(1);
  }

  const options = parseCliOptions(args);

  switch (command) {
    case "eval": {
      const script = await readInputScriptReference(options.script, process.cwd());
      const report = runGameForgeEval({
        scene: options.scene,
        frames: options.frames,
        seed: options.seed,
        script,
        repoRoot: process.cwd()
      });

      printJson(report);
      process.exitCode = report.status === "pass" ? 0 : 1;
      return;
    }
    case "sim": {
      const script = await readInputScriptReference(options.script, process.cwd());
      const report = runDeterministicReplay({
        scene: options.scene,
        frames: options.frames,
        seed: options.seed,
        script,
        includeWorld: options.includeWorld
      });

      printJson(report);
      process.exitCode = report.status === "ok" ? 0 : 1;
      return;
    }
    case "inspect": {
      const script = await readInputScriptReference(options.script, process.cwd());
      const report = runArenaSimulation({
        scene: options.scene,
        frames: options.frames,
        seed: options.seed,
        script,
        includeWorld: options.includeWorld
      });

      printJson({
        kind: "game-forge.inspect",
        status: "ok",
        scene: report.scene,
        seed: report.seed,
        frames: report.frames,
        digest: report.digest,
        snapshot: report.snapshot,
        ...(report.world === undefined ? {} : { world: report.world })
      });
      return;
    }
    case "screenshot": {
      const report = await captureBrowserScreenshot({
        scene: options.scene,
        seed: options.seed,
        frames: options.frames,
        outputPath: options.output,
        repoRoot: process.cwd()
      });

      printJson(report);
      process.exitCode = report.status === "failed" ? 1 : 0;
      return;
    }
    case "docs": {
      printJson({
        kind: "game-forge.docs",
        status: "ok",
        docs: [
          "docs/ENGINE_CAPABILITIES.md",
          "docs/API_REFERENCE.generated.md",
          "docs/COMPONENTS.generated.json",
          "docs/SYSTEMS.generated.json",
          "docs/PREFABS.generated.json"
        ],
        repoIndex: indexRepository(process.cwd()),
        placeholderAssets: createPlaceholderAssetManifest()
      });
      return;
    }
    case "generate": {
      printJson({
        kind: "game-forge.generator",
        status: "stub",
        summary:
          "Template and code generation are reserved for CODX-8. Use forge generate --help for the planned command surface."
      });
      return;
    }
  }
}

function isForgeCommand(value: string): value is ForgeCommand {
  return scaffoldCommands.includes(value as ForgeCommand);
}

type CliOptions = {
  scene: string;
  seed?: number | string;
  frames?: number;
  script?: string;
  includeWorld: boolean;
  output?: string;
};

function parseCliOptions(args: readonly string[]): CliOptions {
  return {
    scene: readStringOption(args, "scene") ?? "arena_01",
    seed: readSeedOption(args, "seed"),
    frames: readNumberOption(args, "frames"),
    script: readStringOption(args, "script"),
    includeWorld: hasFlag(args, "world") || hasFlag(args, "include-world"),
    output: readStringOption(args, "out") ?? readStringOption(args, "output")
  };
}

function readStringOption(
  args: readonly string[],
  name: string
): string | undefined {
  const prefix = `--${name}=`;
  const inlineValue = args.find((arg) => arg.startsWith(prefix));

  if (inlineValue) {
    return inlineValue.slice(prefix.length);
  }

  const optionIndex = args.indexOf(`--${name}`);
  const value = optionIndex >= 0 ? args[optionIndex + 1] : undefined;

  return value && !value.startsWith("--") ? value : undefined;
}

function readNumberOption(
  args: readonly string[],
  name: string
): number | undefined {
  const value = readStringOption(args, name);

  if (value === undefined) {
    return undefined;
  }

  const parsed = Number(value);

  if (!Number.isFinite(parsed)) {
    throw new Error(`--${name} must be a finite number.`);
  }

  return parsed;
}

function readSeedOption(
  args: readonly string[],
  name: string
): number | string | undefined {
  const value = readStringOption(args, name);

  if (value === undefined) {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isInteger(parsed) ? parsed : value;
}

function hasFlag(args: readonly string[], name: string): boolean {
  return args.includes(`--${name}`);
}

function printJson(value: unknown): void {
  console.log(JSON.stringify(value, null, 2));
}
