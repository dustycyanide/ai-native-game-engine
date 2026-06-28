import fs from "node:fs";
import path from "node:path";

export type RepositoryFileSummary = {
  path: string;
  bytes: number;
  role: "source" | "test" | "doc" | "config" | "asset" | "other";
};

export type RepositoryIndex = {
  kind: "game-forge.repo-index";
  root: string;
  totals: {
    files: number;
    bytes: number;
    sourceFiles: number;
    tests: number;
    docs: number;
  };
  keyFiles: Record<string, boolean>;
  files: readonly RepositoryFileSummary[];
};

const ignoredDirectories = new Set([
  ".git",
  "node_modules",
  "dist",
  "coverage",
  "artifacts",
  ".vite"
]);

export function indexRepository(root: string): RepositoryIndex {
  const absoluteRoot = path.resolve(root);
  const files = walkFiles(absoluteRoot)
    .map((filePath) => summarizeFile(absoluteRoot, filePath))
    .sort((left, right) => left.path.localeCompare(right.path));
  const totals = files.reduce(
    (current, file) => ({
      files: current.files + 1,
      bytes: current.bytes + file.bytes,
      sourceFiles: current.sourceFiles + (file.role === "source" ? 1 : 0),
      tests: current.tests + (file.role === "test" ? 1 : 0),
      docs: current.docs + (file.role === "doc" ? 1 : 0)
    }),
    {
      files: 0,
      bytes: 0,
      sourceFiles: 0,
      tests: 0,
      docs: 0
    }
  );
  const paths = new Set(files.map((file) => file.path));

  return {
    kind: "game-forge.repo-index",
    root: absoluteRoot,
    totals,
    keyFiles: {
      "src/cli/forge.ts": paths.has("src/cli/forge.ts"),
      "src/harness/simulation.ts": paths.has("src/harness/simulation.ts"),
      "src/engine/devtools/forgeDevtools.ts": paths.has(
        "src/engine/devtools/forgeDevtools.ts"
      ),
      "src/engine/gameplay/arena.ts": paths.has("src/engine/gameplay/arena.ts"),
      "docs/ENGINE_CAPABILITIES.md": paths.has("docs/ENGINE_CAPABILITIES.md")
    },
    files
  };
}

function walkFiles(directory: string): string[] {
  const entries = fs
    .readdirSync(directory, { withFileTypes: true })
    .sort((left, right) => left.name.localeCompare(right.name));
  const output: string[] = [];

  for (const entry of entries) {
    if (ignoredDirectories.has(entry.name)) {
      continue;
    }

    const entryPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      output.push(...walkFiles(entryPath));
    } else if (entry.isFile()) {
      output.push(entryPath);
    }
  }

  return output;
}

function summarizeFile(root: string, filePath: string): RepositoryFileSummary {
  const relative = path.relative(root, filePath).split(path.sep).join("/");
  const stats = fs.statSync(filePath);

  return {
    path: relative,
    bytes: stats.size,
    role: classifyFile(relative)
  };
}

function classifyFile(relativePath: string): RepositoryFileSummary["role"] {
  if (
    relativePath.startsWith("tests/") ||
    relativePath.endsWith(".test.ts") ||
    relativePath.endsWith(".spec.ts")
  ) {
    return "test";
  }

  if (relativePath.startsWith("src/") && /\.(ts|tsx)$/.test(relativePath)) {
    return "source";
  }

  if (
    relativePath.endsWith(".md") ||
    relativePath.startsWith("docs/") ||
    relativePath.startsWith("development-log/")
  ) {
    return "doc";
  }

  if (
    relativePath.endsWith(".json") ||
    relativePath.endsWith(".js") ||
    relativePath.endsWith(".cjs") ||
    relativePath.endsWith(".mjs") ||
    relativePath.endsWith(".html")
  ) {
    return "config";
  }

  if (/\.(png|jpe?g|webp|gif|svg|wav|mp3|ogg)$/i.test(relativePath)) {
    return "asset";
  }

  return "other";
}
