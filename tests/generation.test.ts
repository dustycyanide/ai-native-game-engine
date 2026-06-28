import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  createComponentIndex,
  createPrefabIndex,
  createSystemIndex,
  generateFiles,
  runGenerateCommand,
  writeGeneratedDocs
} from "../src/harness";

describe("CLI generators", () => {
  it("writes stable component files to the requested output directory", () => {
    const outputDir = makeTempDir();
    const first = generateFiles({
      kind: "component",
      name: "Score Value",
      outputDir,
      repoRoot: process.cwd()
    });
    const second = generateFiles({
      kind: "component",
      name: "Score Value",
      outputDir,
      repoRoot: process.cwd()
    });
    const generatedPath = path.join(outputDir, "score-value.component.ts");
    const generated = fs.readFileSync(generatedPath, "utf8");

    expect(first.files).toMatchObject([
      {
        action: "created",
        path: path.relative(process.cwd(), generatedPath).split(path.sep).join("/")
      }
    ]);
    expect(second.files[0]?.action).toBe("unchanged");
    expect(generated).toContain("defineComponent<ScoreValueComponent>");
    expect(generated).toContain("export const ScoreValue");
    expect(generated).toContain("\"scoreValue\"");
  });

  it("defaults code generators into the typechecked game generated directory", () => {
    const repoRoot = makeTempDir();
    const report = runGenerateCommand(["component", "--name", "Defaulted"], repoRoot);
    const generatedPath = path.join(
      repoRoot,
      "src/game/generated/defaulted.component.ts"
    );

    expect(report.outputDir).toBe("src/game/generated");
    expect(report.files).toMatchObject([
      {
        action: "created",
        path: "src/game/generated/defaulted.component.ts"
      }
    ]);
    expect(fs.readFileSync(generatedPath, "utf8")).toContain(
      "defineComponent<DefaultedComponent>"
    );
  });

  it("writes deterministic placeholder asset files and a manifest", () => {
    const outputDir = makeTempDir();
    const report = generateFiles({
      kind: "assets",
      outputDir,
      repoRoot: process.cwd()
    });
    const manifest = JSON.parse(
      fs.readFileSync(path.join(outputDir, "placeholder-assets.json"), "utf8")
    ) as {
      kind: string;
      assets: { id: string; file: string }[];
    };

    expect(report.files.map((file) => file.action)).toEqual([
      "created",
      "created",
      "created",
      "created",
      "created"
    ]);
    expect(manifest.kind).toBe("game-forge.generated-assets");
    expect(manifest.assets.map((asset) => asset.id)).toEqual([
      "placeholder.player",
      "placeholder.enemy",
      "placeholder.projectile",
      "placeholder.tile"
    ]);
    expect(
      fs.readFileSync(path.join(outputDir, manifest.assets[0]?.file ?? ""), "utf8")
    ).toContain("<svg");
  });
});

describe("generated docs", () => {
  it("indexes current source components, systems, and prefabs", () => {
    expect(createComponentIndex().components.map((entry) => entry.name)).toContain(
      "position"
    );
    expect(createSystemIndex().systems.map((entry) => entry.id)).toEqual([
      "arena.playerInput",
      "arena.enemySpawner",
      "arena.enemyChase",
      "arena.physics",
      "arena.projectiles",
      "arena.enemyContactDamage",
      "arena.lifetime",
      "arena.cameraFollow",
      "arena.debugMetrics"
    ]);
    expect(createPrefabIndex().prefabs.map((entry) => entry.id)).toEqual([
      "player",
      "enemy",
      "wall",
      "projectile",
      "enemySpawner"
    ]);
  });

  it("regenerates docs and JSON indexes in a requested output directory", () => {
    const outputDir = makeTempDir();
    const report = writeGeneratedDocs({
      repoRoot: process.cwd(),
      outputDir
    });
    const components = JSON.parse(
      fs.readFileSync(path.join(outputDir, "COMPONENTS.generated.json"), "utf8")
    ) as ReturnType<typeof createComponentIndex>;
    const apiReference = fs.readFileSync(
      path.join(outputDir, "API_REFERENCE.generated.md"),
      "utf8"
    );

    expect(report.status).toBe("ok");
    expect(report.files).toHaveLength(5);
    expect(report.indexes).toEqual({
      components: 14,
      systems: 9,
      prefabs: 5
    });
    expect(components.components.find((entry) => entry.name === "sprite")).toMatchObject({
      exportName: "Sprite",
      aliases: ["Renderable"]
    });
    expect(apiReference).toContain("defineSystem({ id, phase, order?, update })");
  });
});

function makeTempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), "game-forge-"));
}
