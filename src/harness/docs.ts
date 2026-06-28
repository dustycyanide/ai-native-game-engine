import fs from "node:fs";
import path from "node:path";
import {
  Body,
  CameraTarget,
  Collider,
  DebugLabel,
  Enemy,
  EnemyIntent,
  Health,
  Lifetime,
  PlayerController,
  Position,
  Projectile,
  SYSTEM_PHASES,
  Spawner,
  Sprite,
  Velocity,
  cameraFollowSystem,
  debugMetricsSystem,
  enemyChaseSystem,
  enemyContactDamageSystem,
  enemySpawnerSystem,
  lifetimeSystem,
  physicsSystem,
  playerInputSystem,
  projectileSystem,
  sampleArenaScene,
  sampleArenaSystems,
  type ComponentType,
  type SystemDefinition
} from "../engine";
import { createPlaceholderAssetManifest } from "./assets";
import { indexRepository, type RepositoryIndex } from "./repoIndex";

export type ComponentIndexEntry = {
  name: string;
  exportName: string;
  dataType: string;
  source: string;
  summary: string;
  usedBy: readonly string[];
  aliases?: readonly string[];
};

export type ComponentIndex = {
  kind: "game-forge.components-index";
  source: string;
  components: readonly ComponentIndexEntry[];
};

export type SystemIndexEntry = {
  id: string;
  exportName: string;
  phase: string;
  order: number;
  source: string;
  summary: string;
};

export type SystemIndex = {
  kind: "game-forge.systems-index";
  source: string;
  phaseOrder: readonly string[];
  systems: readonly SystemIndexEntry[];
};

export type PrefabIndexEntry = {
  id: string;
  exportName: string;
  source: string;
  summary: string;
  args: readonly string[];
  tags: readonly string[];
  components: readonly string[];
};

export type PrefabIndex = {
  kind: "game-forge.prefabs-index";
  source: string;
  scene: string;
  prefabs: readonly PrefabIndexEntry[];
};

export type GeneratedDocFileReport = {
  path: string;
  action: "created" | "updated" | "unchanged";
  bytes: number;
};

export type GeneratedDocsReport = {
  kind: "game-forge.docs";
  status: "ok";
  outputDir: string;
  files: readonly GeneratedDocFileReport[];
  indexes: {
    components: number;
    systems: number;
    prefabs: number;
  };
  repoIndex: RepositoryIndex;
  placeholderAssets: ReturnType<typeof createPlaceholderAssetManifest>;
};

type GeneratedDocFile = {
  absolutePath: string;
  relativePath: string;
  content: string;
};

type ComponentMetadata = {
  exportName: string;
  component: ComponentType;
  dataType: string;
  summary: string;
  usedBy: readonly string[];
  aliases?: readonly string[];
};

type SystemMetadata = {
  exportName: string;
  system: SystemDefinition;
  summary: string;
};

type PrefabMetadata = {
  id: string;
  exportName: string;
  summary: string;
  args: readonly string[];
  tags: readonly string[];
  components: readonly ComponentType[];
};

const ARENA_SOURCE = "src/engine/gameplay/arena.ts";

const componentMetadata: readonly ComponentMetadata[] = [
  {
    exportName: "Position",
    component: Position,
    dataType: "PositionComponent",
    summary: "2D world-space position used by movement, rendering, and collision.",
    usedBy: ["player", "enemy", "wall", "projectile"]
  },
  {
    exportName: "Velocity",
    component: Velocity,
    dataType: "VelocityComponent",
    summary: "2D velocity integrated by the arena physics system.",
    usedBy: ["player", "enemy", "projectile"]
  },
  {
    exportName: "Health",
    component: Health,
    dataType: "HealthComponent",
    summary: "Current and maximum hit points for damageable actors.",
    usedBy: ["player", "enemy"]
  },
  {
    exportName: "Collider",
    component: Collider,
    dataType: "ColliderComponent",
    summary: "Circle or AABB collision primitive with solid and trigger flags.",
    usedBy: ["player", "enemy", "wall", "projectile"]
  },
  {
    exportName: "Sprite",
    component: Sprite,
    dataType: "SpriteComponent",
    summary: "Renderer-facing shape, color, size, and layer data.",
    usedBy: ["player", "enemy", "wall", "projectile"],
    aliases: ["Renderable"]
  },
  {
    exportName: "PlayerController",
    component: PlayerController,
    dataType: "PlayerControllerComponent",
    summary: "Top-down player tuning for movement, dash, autofire, and aiming.",
    usedBy: ["player"]
  },
  {
    exportName: "EnemyIntent",
    component: EnemyIntent,
    dataType: "EnemyIntentComponent",
    summary: "Enemy target tag and chase speed.",
    usedBy: ["enemy"]
  },
  {
    exportName: "Enemy",
    component: Enemy,
    dataType: "EnemyComponent",
    summary: "Enemy contact damage, cooldown, and score value.",
    usedBy: ["enemy"]
  },
  {
    exportName: "Projectile",
    component: Projectile,
    dataType: "ProjectileComponent",
    summary: "Projectile team, owner, and damage payload.",
    usedBy: ["projectile"]
  },
  {
    exportName: "Lifetime",
    component: Lifetime,
    dataType: "LifetimeComponent",
    summary: "Remaining lifetime in milliseconds before entity destruction.",
    usedBy: ["projectile"]
  },
  {
    exportName: "Spawner",
    component: Spawner,
    dataType: "SpawnerComponent",
    summary: "Wave spawn interval, timer, cap, and count state.",
    usedBy: ["enemySpawner"]
  },
  {
    exportName: "Body",
    component: Body,
    dataType: "BodyComponent",
    summary: "Static/dynamic body marker used by collision movement.",
    usedBy: ["player", "enemy", "wall"]
  },
  {
    exportName: "CameraTarget",
    component: CameraTarget,
    dataType: "CameraTargetComponent",
    summary: "Priority marker for selecting the camera follow target.",
    usedBy: ["player"]
  },
  {
    exportName: "DebugLabel",
    component: DebugLabel,
    dataType: "DebugLabelComponent",
    summary: "Human-readable debug label for snapshots and generated examples.",
    usedBy: ["player", "enemy", "enemySpawner"]
  }
];

const systemMetadata: readonly SystemMetadata[] = [
  {
    exportName: "playerInputSystem",
    system: playerInputSystem,
    summary: "Reads action input, moves the player, tracks aim, and fires projectiles."
  },
  {
    exportName: "enemySpawnerSystem",
    system: enemySpawnerSystem,
    summary: "Maintains the arena enemy cap with deterministic seeded spawn points."
  },
  {
    exportName: "enemyChaseSystem",
    system: enemyChaseSystem,
    summary: "Steers live enemies toward the tagged player entity."
  },
  {
    exportName: "physicsSystem",
    system: physicsSystem,
    summary: "Integrates moving bodies against arena bounds and solid colliders."
  },
  {
    exportName: "projectileSystem",
    system: projectileSystem,
    summary: "Resolves projectile wall hits and player projectile damage."
  },
  {
    exportName: "enemyContactDamageSystem",
    system: enemyContactDamageSystem,
    summary: "Applies cooldown-gated contact damage from enemies to the player."
  },
  {
    exportName: "lifetimeSystem",
    system: lifetimeSystem,
    summary: "Destroys entities whose lifetime has expired."
  },
  {
    exportName: "cameraFollowSystem",
    system: cameraFollowSystem,
    summary: "Writes the arena camera resource from the highest-priority target."
  },
  {
    exportName: "debugMetricsSystem",
    system: debugMetricsSystem,
    summary: "Publishes entity counts, score, and player health debug metrics."
  }
];

const prefabMetadata: readonly PrefabMetadata[] = [
  {
    id: "player",
    exportName: "playerPrefab",
    summary:
      "Spawnable controlled actor with movement, health, collision, sprite, and camera target components.",
    args: ["x:number", "y:number"],
    tags: ["player", "actor"],
    components: [
      Position,
      Velocity,
      Health,
      Collider,
      Body,
      Sprite,
      PlayerController,
      CameraTarget,
      DebugLabel
    ]
  },
  {
    id: "enemy",
    exportName: "enemyPrefab",
    summary: "Spawnable chasing enemy with deterministic optional random position fallback.",
    args: ["name:string", "x?:number", "y?:number", "speed?:number"],
    tags: ["enemy", "actor"],
    components: [
      Position,
      Velocity,
      Health,
      Collider,
      Body,
      Sprite,
      EnemyIntent,
      Enemy,
      DebugLabel
    ]
  },
  {
    id: "wall",
    exportName: "wallPrefab",
    summary: "Static solid AABB obstacle used for arena boundaries.",
    args: ["name:string", "x:number", "y:number", "width:number", "height:number"],
    tags: ["wall", "solid"],
    components: [Position, Collider, Body, Sprite]
  },
  {
    id: "projectile",
    exportName: "projectilePrefab",
    summary:
      "Trigger projectile carrying owner, team, damage, velocity, sprite, and lifetime data.",
    args: [
      "owner:EntityId",
      "x:number",
      "y:number",
      "velocityX:number",
      "velocityY:number",
      "damage:number",
      "team:\"player\"|\"enemy\""
    ],
    tags: ["projectile"],
    components: [Position, Velocity, Collider, Sprite, Projectile, Lifetime]
  },
  {
    id: "enemySpawner",
    exportName: "spawnerPrefab",
    summary: "Singleton wave spawner state used by the arena enemy spawning system.",
    args: [],
    tags: ["spawner"],
    components: [Spawner, DebugLabel]
  }
];

export function writeGeneratedDocs(options: {
  repoRoot?: string;
  outputDir?: string;
} = {}): GeneratedDocsReport {
  const repoRoot = path.resolve(options.repoRoot ?? process.cwd());
  const outputDir = resolveOutputDir(repoRoot, options.outputDir ?? "docs");
  const files = createGeneratedDocFiles(repoRoot, outputDir);
  const reports = files.map((file) => writeDocFile(file));
  const repoIndex = indexRepository(repoRoot);

  return {
    kind: "game-forge.docs",
    status: "ok",
    outputDir: toRepoRelative(repoRoot, outputDir),
    files: reports,
    indexes: {
      components: componentMetadata.length,
      systems: sampleArenaSystems.length,
      prefabs: sampleArenaScene.prefabs.length
    },
    repoIndex,
    placeholderAssets: createPlaceholderAssetManifest()
  };
}

export function createComponentIndex(): ComponentIndex {
  return {
    kind: "game-forge.components-index",
    source: ARENA_SOURCE,
    components: componentMetadata.map((entry) => ({
      name: entry.component.name,
      exportName: entry.exportName,
      dataType: entry.dataType,
      source: ARENA_SOURCE,
      summary: entry.summary,
      usedBy: entry.usedBy,
      ...(entry.aliases === undefined ? {} : { aliases: entry.aliases })
    }))
  };
}

export function createSystemIndex(): SystemIndex {
  return {
    kind: "game-forge.systems-index",
    source: ARENA_SOURCE,
    phaseOrder: SYSTEM_PHASES,
    systems: systemMetadata
      .map((entry) => ({
        id: entry.system.id,
        exportName: entry.exportName,
        phase: entry.system.phase,
        order: entry.system.order ?? 0,
        source: ARENA_SOURCE,
        summary: entry.summary
      }))
      .sort(compareSystemEntries)
  };
}

export function createPrefabIndex(): PrefabIndex {
  return {
    kind: "game-forge.prefabs-index",
    source: ARENA_SOURCE,
    scene: sampleArenaScene.id,
    prefabs: prefabMetadata.map((entry) => ({
      id: entry.id,
      exportName: entry.exportName,
      source: ARENA_SOURCE,
      summary: entry.summary,
      args: entry.args,
      tags: entry.tags,
      components: entry.components.map((component) => component.name)
    }))
  };
}

function createGeneratedDocFiles(
  repoRoot: string,
  outputDir: string
): readonly GeneratedDocFile[] {
  const componentIndex = createComponentIndex();
  const systemIndex = createSystemIndex();
  const prefabIndex = createPrefabIndex();
  const files = [
    {
      name: "ENGINE_CAPABILITIES.md",
      content: createEngineCapabilities(componentIndex, systemIndex, prefabIndex)
    },
    {
      name: "API_REFERENCE.generated.md",
      content: createApiReference(componentIndex, systemIndex, prefabIndex)
    },
    {
      name: "COMPONENTS.generated.json",
      content: stableJson(componentIndex)
    },
    {
      name: "SYSTEMS.generated.json",
      content: stableJson(systemIndex)
    },
    {
      name: "PREFABS.generated.json",
      content: stableJson(prefabIndex)
    }
  ];

  return files.map((file) => {
    const absolutePath = path.join(outputDir, file.name);

    return {
      absolutePath,
      relativePath: toRepoRelative(repoRoot, absolutePath),
      content: file.content
    };
  });
}

function createEngineCapabilities(
  components: ComponentIndex,
  systems: SystemIndex,
  prefabs: PrefabIndex
): string {
  return [
    "# Engine Capabilities",
    "",
    "Generated from the current Game Forge source indexes. Regenerate with:",
    "",
    "```bash",
    "npm run generate:docs",
    "```",
    "",
    "## Runtime",
    "",
    "- TypeScript + Vite browser app.",
    "- Fixed timestep simulation at 60 Hz.",
    "- Deterministic seeded random resource.",
    "- Serializable ECS world snapshots.",
    "- Scene and prefab definitions in TypeScript.",
    "- Runtime devtools bridge exposed as `window.__FORGE_DEVTOOLS__`.",
    "",
    "## ECS",
    "",
    `- ${components.components.length} indexed sample components from \`${components.source}\`.`,
    "- Entity IDs with names and tags.",
    "- Plain serializable component data.",
    "- Query by component set.",
    `- System phases: ${systems.phaseOrder.map((phase) => `\`${phase}\``).join(", ")}.`,
    "- Debug metrics, warnings, and logs available in snapshots.",
    "",
    "## Rendering",
    "",
    "- Three.js-backed renderer adapter.",
    "- Orthographic 2D camera for the current arena sample.",
    "- Colored sprite-like quads and circle meshes.",
    "- Camera follow target.",
    "- Canvas screenshot capture.",
    "",
    "## Input",
    "",
    "- Action map for movement, attack, dash, pause, and debug toggles.",
    "- Browser keyboard/mouse capture.",
    "- Scripted input injection for deterministic simulation/evals.",
    "",
    "## Physics And Gameplay",
    "",
    "- Circle and AABB collider primitives.",
    "- Solid wall collision for moving bodies.",
    "- Trigger overlap helpers.",
    "- Top-down player movement.",
    "- Enemy chase and wave spawning.",
    "- Projectile damage, health, lifetime, score, and objective metrics.",
    "",
    "## Harness",
    "",
    "- `forge sim` for deterministic headless simulation.",
    "- `forge inspect` for structured snapshots.",
    "- `forge eval` for build/playability-style smoke checks.",
    "- `forge screenshot` for browser screenshots when Playwright can launch a browser.",
    "- `forge docs` regenerates engine capability, API, component, system, and prefab docs.",
    "- `forge generate component|system|prefab|scene|eval|assets --out <dir>` writes deterministic starter files.",
    "",
    "## Indexed Sample Surface",
    "",
    `- Scene: \`${prefabs.scene}\`.`,
    `- Components: ${components.components.map((entry) => `\`${entry.name}\``).join(", ")}.`,
    `- Systems: ${systems.systems.map((entry) => `\`${entry.id}\``).join(", ")}.`,
    `- Prefabs: ${prefabs.prefabs.map((entry) => `\`${entry.id}\``).join(", ")}.`,
    ""
  ].join("\n");
}

function createApiReference(
  components: ComponentIndex,
  systems: SystemIndex,
  prefabs: PrefabIndex
): string {
  return [
    "# API Reference",
    "",
    "Generated skeleton for the current Game Forge slice.",
    "",
    "## World",
    "",
    "- `createWorld(options?)`",
    "- `world.spawn(definition)`",
    "- `world.destroy(entity)`",
    "- `world.exists(entity)`",
    "- `world.get(entity, Component)`",
    "- `world.set(entity, Component, value)`",
    "- `world.remove(entity, Component)`",
    "- `world.query([ComponentA, ComponentB])`",
    "- `world.findTagged(tag)`",
    "- `world.serialize()`",
    "- `world.load(snapshot)`",
    "",
    "## Components",
    "",
    "- `defineComponent<TData>(name)`",
    ...components.components.map(
      (entry) => `- \`${entry.exportName}\` -> \`${entry.name}\` (${entry.dataType})`
    ),
    "",
    "## Systems",
    "",
    "- `defineSystem({ id, phase, order?, update })`",
    "- `createSystemScheduler(systems?)`",
    "- `scheduler.step(world, { deltaMs? })`",
    "",
    ...systems.systems.map(
      (entry) =>
        `- \`${entry.exportName}\` -> \`${entry.id}\` in \`${entry.phase}\` phase, order ${entry.order}.`
    ),
    "",
    "Systems receive an update context containing `world`, `frame`, `delta`, `deltaMs`, `time`, `random`, `events`, `debug`, and the active `phase`.",
    "",
    "## Scenes And Prefabs",
    "",
    "- `defineScene({ id, prefabs?, systems?, setup })`",
    "- `scene.load(world, options?)`",
    "- `definePrefab({ id, create })`",
    "- `prefab.spawn(world, args, context?)`",
    "",
    ...prefabs.prefabs.map(
      (entry) =>
        `- \`${entry.exportName}\` -> \`${entry.id}\` with components ${entry.components.map((component) => `\`${component}\``).join(", ")}.`
    ),
    "",
    "## Harness",
    "",
    "- `runArenaSimulation(options)`",
    "- `runDeterministicReplay(options)`",
    "- `runGameForgeEval(options)`",
    "- `captureBrowserScreenshot(options)`",
    "- `indexRepository(root)`",
    "- `createPlaceholderAssetManifest()`",
    "- `writeGeneratedDocs(options)`",
    "- `generateFiles(options)`",
    ""
  ].join("\n");
}

function writeDocFile(file: GeneratedDocFile): GeneratedDocFileReport {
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

function compareSystemEntries(left: SystemIndexEntry, right: SystemIndexEntry): number {
  return (
    SYSTEM_PHASES.indexOf(left.phase as (typeof SYSTEM_PHASES)[number]) -
      SYSTEM_PHASES.indexOf(right.phase as (typeof SYSTEM_PHASES)[number]) ||
    left.order - right.order ||
    left.id.localeCompare(right.id)
  );
}

function stableJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function resolveOutputDir(repoRoot: string, outputDir: string): string {
  return path.isAbsolute(outputDir)
    ? path.normalize(outputDir)
    : path.resolve(repoRoot, outputDir);
}

function toRepoRelative(repoRoot: string, filePath: string): string {
  return path.relative(repoRoot, filePath).split(path.sep).join("/");
}
