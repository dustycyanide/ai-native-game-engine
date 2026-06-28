import fs from "node:fs";
import path from "node:path";
import { createPlaceholderAssetManifest } from "./assets";

export const generatorKinds = [
  "component",
  "system",
  "prefab",
  "scene",
  "eval",
  "assets"
] as const;

export type GeneratorKind = (typeof generatorKinds)[number];

export type GeneratedFileAction = "created" | "updated" | "unchanged";

export type GenerateRequest = {
  kind: GeneratorKind;
  name?: string;
  outputDir: string;
};

export type GenerateOptions = GenerateRequest & {
  repoRoot?: string;
};

export type GeneratedFileReport = {
  path: string;
  action: GeneratedFileAction;
  bytes: number;
};

export type GenerateReport = {
  kind: "game-forge.generator";
  status: "ok";
  generator: GeneratorKind;
  name?: string;
  outputDir: string;
  files: readonly GeneratedFileReport[];
};

type GeneratedFile = {
  absolutePath: string;
  relativePath: string;
  content: string;
};

type NameParts = {
  slug: string;
  camel: string;
  pascal: string;
  title: string;
};

export function createGeneratorHelp(): string {
  return [
    "Game Forge generator",
    "",
    "Usage:",
    "  forge generate component --name <name> [--out <dir>]",
    "  forge generate system --name <name> [--out <dir>]",
    "  forge generate prefab --name <name> [--out <dir>]",
    "  forge generate scene --name <name> [--out <dir>]",
    "  forge generate eval --name <name> [--out <dir>]",
    "  forge generate assets [--out <dir>]",
    "",
    "Defaults:",
    "  code generators: src/game/generated",
    "  assets: generated/assets",
    "",
    "Examples:",
    "  forge generate component --name ScoreValue",
    "  forge generate component --name ScoreValue --out src/game/generated",
    "  forge generate system --name SpawnDirector --out src/game/generated",
    "  forge generate assets --out generated/assets"
  ].join("\n");
}

export function parseGenerateRequest(args: readonly string[]): GenerateRequest {
  const [kindInput, ...rest] = args;

  if (kindInput === undefined || kindInput.startsWith("--")) {
    throw new Error(`Missing generator kind.\n\n${createGeneratorHelp()}`);
  }

  if (!isGeneratorKind(kindInput)) {
    throw new Error(`Unknown generator kind: ${kindInput}\n\n${createGeneratorHelp()}`);
  }

  const name = readStringOption(rest, "name");
  const outputDir =
    readStringOption(rest, "out") ??
    readStringOption(rest, "output") ??
    (kindInput === "assets" ? "generated/assets" : "src/game/generated");

  if (kindInput !== "assets" && (name === undefined || name.trim().length === 0)) {
    throw new Error(`forge generate ${kindInput} requires --name <name>.`);
  }

  return {
    kind: kindInput,
    ...(name === undefined ? {} : { name }),
    outputDir
  };
}

export function runGenerateCommand(
  args: readonly string[],
  repoRoot: string
): GenerateReport {
  return generateFiles({
    ...parseGenerateRequest(args),
    repoRoot
  });
}

export function generateFiles(options: GenerateOptions): GenerateReport {
  const repoRoot = path.resolve(options.repoRoot ?? process.cwd());
  const outputDir = resolveOutputDir(repoRoot, options.outputDir);
  const files = createGeneratedFiles({
    ...options,
    repoRoot,
    outputDir
  });
  const reports = files.map((file) => writeGeneratedFile(file));

  return {
    kind: "game-forge.generator",
    status: "ok",
    generator: options.kind,
    ...(options.name === undefined ? {} : { name: options.name }),
    outputDir: toRepoRelative(repoRoot, outputDir),
    files: reports
  };
}

export function isGeneratorKind(value: string): value is GeneratorKind {
  return (generatorKinds as readonly string[]).includes(value);
}

function createGeneratedFiles(
  options: GenerateOptions & { repoRoot: string; outputDir: string }
): readonly GeneratedFile[] {
  if (options.kind === "assets") {
    return createAssetFiles(options.repoRoot, options.outputDir);
  }

  const name = createNameParts(options.name ?? "");
  const filePath = path.join(
    options.outputDir,
    `${name.slug}.${fileSuffixForKind(options.kind)}.ts`
  );

  return [
    {
      absolutePath: filePath,
      relativePath: toRepoRelative(options.repoRoot, filePath),
      content: createCodeArtifact(options.kind, name, filePath, options.repoRoot)
    }
  ];
}

function createCodeArtifact(
  kind: Exclude<GeneratorKind, "assets">,
  name: NameParts,
  filePath: string,
  repoRoot: string
): string {
  const engineImport = importSpecifier(filePath, path.join(repoRoot, "src/engine"));
  const harnessImport = importSpecifier(filePath, path.join(repoRoot, "src/harness"));

  switch (kind) {
    case "component":
      return [
        `import { defineComponent } from "${engineImport}";`,
        "",
        `export type ${name.pascal}Component = {`,
        "  enabled: boolean;",
        "  value: number;",
        "};",
        "",
        `export const ${name.pascal} = defineComponent<${name.pascal}Component>("${name.camel}");`,
        ""
      ].join("\n");
    case "system":
      return [
        `import { defineSystem } from "${engineImport}";`,
        "",
        `export const ${name.camel}System = defineSystem({`,
        `  id: "generated.${name.camel}",`,
        `  phase: "gameplay",`,
        "  order: 0,",
        "  update: ({ debug }) => {",
        `    debug.incrementMetric("generated.${name.camel}.frames");`,
        "  }",
        "});",
        ""
      ].join("\n");
    case "prefab":
      return [
        `import { DebugLabel, Position, Sprite, definePrefab } from "${engineImport}";`,
        "",
        `export type ${name.pascal}PrefabArgs = {`,
        "  x: number;",
        "  y: number;",
        "  name?: string;",
        "};",
        "",
        `export const ${name.camel}Prefab = definePrefab<${name.pascal}PrefabArgs>({`,
        `  id: "${name.camel}",`,
        "  create: (args) => ({",
        `    name: args.name ?? "${name.title}",`,
        `    tags: ["generated", "${name.slug}"],`,
        "    components: {",
        "      [Position.name]: { x: args.x, y: args.y },",
        "      [Sprite.name]: {",
        "        shape: \"circle\",",
        "        color: \"#58d58d\",",
        "        radius: 12,",
        "        layer: 3",
        "      },",
        `      [DebugLabel.name]: { text: args.name ?? "${name.title}" }`,
        "    }",
        "  })",
        "});",
        ""
      ].join("\n");
    case "scene":
      return [
        `import {`,
        `  createSystemScheduler,`,
        `  createWorld,`,
        `  defineScene,`,
        `  playerPrefab,`,
        `  sampleArenaSystems,`,
        `  type WorldOptions`,
        `} from "${engineImport}";`,
        "",
        `export const ${name.camel}Scene = defineScene({`,
        `  id: "${name.slug}",`,
        "  prefabs: [playerPrefab],",
        "  systems: sampleArenaSystems,",
        "  setup: (_world, scene) => {",
        "    scene.spawnPrefab(playerPrefab, { x: 0, y: 0 });",
        "  }",
        "});",
        "",
        `export function create${name.pascal}SceneRuntime(options: WorldOptions = {}) {`,
        "  const world = createWorld(options);",
        `  const load = ${name.camel}Scene.load(world, options);`,
        "  const scheduler = createSystemScheduler(load.systems);",
        "",
        "  return { world, load, scheduler };",
        "}",
        ""
      ].join("\n");
    case "eval":
      return [
        `import { runGameForgeEval, type GameForgeEvalOptions } from "${harnessImport}";`,
        "",
        `export function run${name.pascal}Eval(options: GameForgeEvalOptions = {}) {`,
        "  const report = runGameForgeEval({",
        "    scene: \"arena_01\",",
        "    frames: 600,",
        "    seed: 123,",
        "    ...options",
        "  });",
        "",
        "  return {",
        "    kind: \"game-forge.generated-eval\",",
        `    id: "${name.slug}",`,
        "    status: report.status,",
        "    checks: report.checks,",
        "    report",
        "  };",
        "}",
        ""
      ].join("\n");
  }
}

function createAssetFiles(repoRoot: string, outputDir: string): readonly GeneratedFile[] {
  const manifest = createPlaceholderAssetManifest();
  const assets = manifest.assets.map((asset) => {
    const fileName = `${asset.id}.svg`;
    const content = decodeSvgDataUri(asset.dataUri);
    const absolutePath = path.join(outputDir, fileName);

    return {
      id: asset.id,
      role: asset.role,
      mediaType: asset.mediaType,
      width: asset.width,
      height: asset.height,
      file: fileName,
      bytes: Buffer.byteLength(content, "utf8"),
      absolutePath,
      content
    };
  });
  const manifestPath = path.join(outputDir, "placeholder-assets.json");
  const manifestContent = `${JSON.stringify(
    {
      kind: "game-forge.generated-assets",
      assets: assets.map(({ id, role, mediaType, width, height, file, bytes }) => ({
        id,
        role,
        mediaType,
        width,
        height,
        file,
        bytes
      }))
    },
    null,
    2
  )}\n`;

  return [
    {
      absolutePath: manifestPath,
      relativePath: toRepoRelative(repoRoot, manifestPath),
      content: manifestContent
    },
    ...assets.map((asset) => ({
      absolutePath: asset.absolutePath,
      relativePath: toRepoRelative(repoRoot, asset.absolutePath),
      content: asset.content
    }))
  ];
}

function writeGeneratedFile(file: GeneratedFile): GeneratedFileReport {
  fs.mkdirSync(path.dirname(file.absolutePath), { recursive: true });

  const previous = fs.existsSync(file.absolutePath)
    ? fs.readFileSync(file.absolutePath, "utf8")
    : undefined;
  const action =
    previous === undefined
      ? "created"
      : previous === file.content
        ? "unchanged"
        : "updated";

  if (previous !== file.content) {
    fs.writeFileSync(file.absolutePath, file.content, "utf8");
  }

  return {
    path: file.relativePath,
    action,
    bytes: Buffer.byteLength(file.content, "utf8")
  };
}

function createNameParts(raw: string): NameParts {
  const words = raw
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .match(/[A-Za-z0-9]+/g)
    ?.map((word) => word.toLowerCase());

  if (words === undefined || words.length === 0) {
    throw new Error("Generator name must contain at least one letter or number.");
  }

  const safeWords = /^[0-9]/.test(words[0] ?? "") ? ["generated", ...words] : words;
  const pascal = safeWords.map(capitalize).join("");
  const camel = `${safeWords[0] ?? "generated"}${safeWords.slice(1).map(capitalize).join("")}`;
  const slug = safeWords.join("-");
  const title = safeWords.map(capitalize).join(" ");

  return {
    slug,
    camel,
    pascal,
    title
  };
}

function readStringOption(
  args: readonly string[],
  name: string
): string | undefined {
  const prefix = `--${name}=`;

  for (let index = args.length - 1; index >= 0; index -= 1) {
    const arg = args[index];

    if (arg === undefined) {
      continue;
    }

    if (arg.startsWith(prefix)) {
      return arg.slice(prefix.length);
    }

    if (arg === `--${name}`) {
      const value = args[index + 1];

      if (value !== undefined && value !== "--" && !value.startsWith("--")) {
        return value;
      }
    }
  }

  return undefined;
}

function fileSuffixForKind(kind: Exclude<GeneratorKind, "assets">): string {
  switch (kind) {
    case "component":
      return "component";
    case "system":
      return "system";
    case "prefab":
      return "prefab";
    case "scene":
      return "scene";
    case "eval":
      return "eval";
  }
}

function decodeSvgDataUri(dataUri: string): string {
  const prefix = "data:image/svg+xml;charset=utf-8,";

  if (!dataUri.startsWith(prefix)) {
    throw new Error("Placeholder asset data URI is not an SVG.");
  }

  return decodeURIComponent(dataUri.slice(prefix.length));
}

function resolveOutputDir(repoRoot: string, outputDir: string): string {
  return path.isAbsolute(outputDir)
    ? path.normalize(outputDir)
    : path.resolve(repoRoot, outputDir);
}

function importSpecifier(fromFile: string, targetPath: string): string {
  const relative = path
    .relative(path.dirname(fromFile), targetPath)
    .split(path.sep)
    .join("/");

  return relative.startsWith(".") ? relative : `./${relative}`;
}

function toRepoRelative(repoRoot: string, filePath: string): string {
  return path.relative(repoRoot, filePath).split(path.sep).join("/");
}

function capitalize(value: string): string {
  return `${value.slice(0, 1).toUpperCase()}${value.slice(1)}`;
}
