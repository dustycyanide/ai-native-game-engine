export type CliOptions = {
  scene: string;
  seed?: number | string;
  frames?: number;
  script?: string;
  includeWorld: boolean;
  output?: string;
};

export function parseCliOptions(args: readonly string[]): CliOptions {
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
  let value: string | undefined;

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];

    if (arg === undefined || arg === "--") {
      continue;
    }

    if (arg.startsWith(prefix)) {
      value = arg.slice(prefix.length);
      continue;
    }

    if (arg === `--${name}`) {
      const next = args[index + 1];

      if (next !== undefined && next !== "--" && !next.startsWith("--")) {
        value = next;
        index += 1;
      }
    }
  }

  return value;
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
