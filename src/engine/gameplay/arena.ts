import {
  actionJustPressed,
  actionPressed,
  createEmptyInputSnapshot,
  movementAxis,
  type InputSnapshot
} from "../input";
import {
  moveAndCollide,
  overlapsAt,
  type Collider2D,
  type PhysicsBounds,
  type SolidCollider,
  type Vector2
} from "../physics";
import {
  defineComponent,
  defineSystem,
  type EntityId,
  type SystemDefinition,
  type World
} from "../ecs";
import { definePrefab, defineScene } from "../scene";

export const ARENA_SCENE_ID = "arena_01";
export const ARENA_INPUT_RESOURCE = "arena.input";
export const ARENA_CONFIG_RESOURCE = "arena.config";
export const ARENA_STATE_RESOURCE = "arena.state";
export const ARENA_CAMERA_RESOURCE = "arena.camera";
export const ARENA_RECENT_DAMAGE_RESOURCE = "arena.recentDamage";

export type PositionComponent = Vector2;

export type VelocityComponent = Vector2;

export type HealthComponent = {
  current: number;
  max: number;
};

export type ColliderComponent = Collider2D & {
  solid?: boolean;
  trigger?: boolean;
};

export type SpriteComponent = {
  shape: "circle" | "rect";
  color: string;
  radius?: number;
  width?: number;
  height?: number;
  layer: number;
};

export type PlayerControllerComponent = {
  speed: number;
  dashMultiplier: number;
  fireCooldownMs: number;
  fireTimerMs: number;
  projectileSpeed: number;
  projectileDamage: number;
  autoFire: boolean;
  lastAimX: number;
  lastAimY: number;
};

export type EnemyIntentComponent = {
  targetTag: string;
  speed: number;
};

export type EnemyComponent = {
  contactDamage: number;
  contactCooldownMs: number;
  contactTimerMs: number;
  scoreValue: number;
};

export type ProjectileComponent = {
  team: "player" | "enemy";
  owner: EntityId;
  damage: number;
};

export type LifetimeComponent = {
  remainingMs: number;
};

export type SpawnerComponent = {
  intervalMs: number;
  timerMs: number;
  maxEnemies: number;
  totalSpawned: number;
};

export type BodyComponent = {
  isStatic: boolean;
};

export type CameraTargetComponent = {
  priority: number;
};

export type DebugLabelComponent = {
  text: string;
};

export type ArenaConfig = {
  width: number;
  height: number;
  enemyCap: number;
  initialEnemies: number;
};

export type ArenaState = {
  score: number;
  kills: number;
  shotsFired: number;
  enemiesSpawned: number;
  damageDealt: number;
  damageTaken: number;
};

export type ArenaCamera = {
  x: number;
  y: number;
  zoom: number;
};

export type ArenaEntitySummary = {
  id: EntityId;
  name?: string;
  x: number;
  y: number;
  health?: HealthComponent;
  velocity?: VelocityComponent;
};

export type ArenaDamageEventSummary = {
  frame: number;
  source: number;
  target: number;
  amount: number;
  remaining: number;
};

export type ArenaDebugInfo = {
  metrics: Record<string, number>;
  logs: {
    level: "log" | "warn";
    message: string;
    frame: number;
    sequence: number;
  }[];
  warnings: {
    level: "log" | "warn";
    message: string;
    frame: number;
    sequence: number;
  }[];
};

export type ArenaDebugSnapshot = {
  status: "running" | "paused";
  app: "Game Forge";
  scene: typeof ARENA_SCENE_ID;
  seed: number;
  frame: number;
  input: InputSnapshot;
  arena: {
    config: ArenaConfig;
    state: ArenaState;
    camera: ArenaCamera;
    player?: ArenaEntitySummary;
    enemies: ArenaEntitySummary[];
    projectiles: ArenaEntitySummary[];
    recentDamage: ArenaDamageEventSummary[];
  };
  debug: ArenaDebugInfo;
};

export const Position = defineComponent<PositionComponent>("position");
export const Velocity = defineComponent<VelocityComponent>("velocity");
export const Health = defineComponent<HealthComponent>("health");
export const Collider = defineComponent<ColliderComponent>("collider");
export const Sprite = defineComponent<SpriteComponent>("sprite");
export const Renderable = Sprite;
export const PlayerController =
  defineComponent<PlayerControllerComponent>("playerController");
export const EnemyIntent = defineComponent<EnemyIntentComponent>("enemyIntent");
export const Enemy = defineComponent<EnemyComponent>("enemy");
export const Projectile = defineComponent<ProjectileComponent>("projectile");
export const Lifetime = defineComponent<LifetimeComponent>("lifetime");
export const Spawner = defineComponent<SpawnerComponent>("spawner");
export const Body = defineComponent<BodyComponent>("body");
export const CameraTarget = defineComponent<CameraTargetComponent>("cameraTarget");
export const DebugLabel = defineComponent<DebugLabelComponent>("debugLabel");

type PlayerArgs = {
  x: number;
  y: number;
};

type EnemyArgs = {
  name: string;
  x?: number;
  y?: number;
  speed?: number;
};

type WallArgs = {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

type ProjectileArgs = {
  owner: EntityId;
  x: number;
  y: number;
  velocityX: number;
  velocityY: number;
  damage: number;
  team: "player" | "enemy";
};

export const defaultArenaConfig: ArenaConfig = {
  width: 640,
  height: 400,
  enemyCap: 7,
  initialEnemies: 3
};

export const defaultArenaState: ArenaState = {
  score: 0,
  kills: 0,
  shotsFired: 0,
  enemiesSpawned: 0,
  damageDealt: 0,
  damageTaken: 0
};

export const playerPrefab = definePrefab<PlayerArgs>({
  id: "player",
  create: (args) => ({
    name: "Player",
    tags: ["player", "actor"],
    components: {
      [Position.name]: { x: args.x, y: args.y },
      [Velocity.name]: { x: 0, y: 0 },
      [Health.name]: { current: 100, max: 100 },
      [Collider.name]: { kind: "circle", radius: 13 },
      [Body.name]: { isStatic: false },
      [Sprite.name]: {
        shape: "circle",
        color: "#58d58d",
        radius: 13,
        layer: 4
      },
      [PlayerController.name]: {
        speed: 126,
        dashMultiplier: 1.55,
        fireCooldownMs: 380,
        fireTimerMs: 0,
        projectileSpeed: 260,
        projectileDamage: 12,
        autoFire: true,
        lastAimX: 1,
        lastAimY: 0
      },
      [CameraTarget.name]: { priority: 100 },
      [DebugLabel.name]: { text: "Player" }
    }
  })
});

export const enemyPrefab = definePrefab<EnemyArgs>({
  id: "enemy",
  create: (args, context) => ({
    name: args.name,
    tags: ["enemy", "actor"],
    components: {
      [Position.name]: {
        x: args.x ?? context.random.range(-220, 220),
        y: args.y ?? context.random.range(-132, 132)
      },
      [Velocity.name]: { x: 0, y: 0 },
      [Health.name]: { current: 36, max: 36 },
      [Collider.name]: { kind: "circle", radius: 12 },
      [Body.name]: { isStatic: false },
      [Sprite.name]: {
        shape: "circle",
        color: "#f26d6d",
        radius: 12,
        layer: 3
      },
      [EnemyIntent.name]: {
        targetTag: "player",
        speed: args.speed ?? 54
      },
      [Enemy.name]: {
        contactDamage: 8,
        contactCooldownMs: 700,
        contactTimerMs: 0,
        scoreValue: 50
      },
      [DebugLabel.name]: { text: args.name }
    }
  })
});

export const wallPrefab = definePrefab<WallArgs>({
  id: "wall",
  create: (args) => ({
    name: args.name,
    tags: ["wall", "solid"],
    components: {
      [Position.name]: { x: args.x, y: args.y },
      [Collider.name]: {
        kind: "aabb",
        width: args.width,
        height: args.height,
        solid: true
      },
      [Body.name]: { isStatic: true },
      [Sprite.name]: {
        shape: "rect",
        color: "#748094",
        width: args.width,
        height: args.height,
        layer: 2
      }
    }
  })
});

export const projectilePrefab = definePrefab<ProjectileArgs>({
  id: "projectile",
  create: (args) => ({
    name: "Player projectile",
    tags: ["projectile"],
    components: {
      [Position.name]: { x: args.x, y: args.y },
      [Velocity.name]: { x: args.velocityX, y: args.velocityY },
      [Collider.name]: { kind: "circle", radius: 4, trigger: true },
      [Sprite.name]: {
        shape: "circle",
        color: args.team === "player" ? "#f6d365" : "#9db9ff",
        radius: 4,
        layer: 5
      },
      [Projectile.name]: {
        owner: args.owner,
        team: args.team,
        damage: args.damage
      },
      [Lifetime.name]: { remainingMs: 1400 }
    }
  })
});

export const spawnerPrefab = definePrefab<void>({
  id: "enemySpawner",
  create: () => ({
    name: "Enemy spawner",
    tags: ["spawner"],
    components: {
      [Spawner.name]: {
        intervalMs: 1450,
        timerMs: 900,
        maxEnemies: defaultArenaConfig.enemyCap,
        totalSpawned: 0
      },
      [DebugLabel.name]: { text: "Enemy spawner" }
    }
  })
});

export const playerInputSystem = defineSystem({
  id: "arena.playerInput",
  phase: "input",
  update: ({ world, deltaMs, debug }) => {
    const input = readInput(world);
    const axis = movementAxis(input);
    let playersUpdated = 0;

    for (const entity of world.query([Position, Velocity, PlayerController])) {
      const controller = entity.get(PlayerController);
      const position = entity.get(Position);

      if (controller === undefined || position === undefined) {
        continue;
      }

      const speed = actionPressed(input, "dash")
        ? controller.speed * controller.dashMultiplier
        : controller.speed;
      const nextController = {
        ...controller,
        fireTimerMs: Math.max(0, controller.fireTimerMs - deltaMs)
      };
      const nextAim = chooseAim(axis, position, world, nextController);

      nextController.lastAimX = nextAim.x;
      nextController.lastAimY = nextAim.y;

      world.set(entity.id, Velocity, {
        x: axis.x * speed,
        y: axis.y * speed
      });

      if (
        nextController.fireTimerMs <= 0 &&
        (actionPressed(input, "fire") ||
          actionJustPressed(input, "fire") ||
          nextController.autoFire)
      ) {
        spawnPlayerProjectile(world, entity.id, position, nextAim, nextController);
        nextController.fireTimerMs = nextController.fireCooldownMs;
      }

      world.set(entity.id, PlayerController, nextController);
      playersUpdated += 1;
    }

    debug.setMetric("arena.input.playersUpdated", playersUpdated);
    debug.setMetric("arena.input.moveX", axis.x);
    debug.setMetric("arena.input.moveY", axis.y);
  }
});

export const enemySpawnerSystem = defineSystem({
  id: "arena.enemySpawner",
  phase: "ai",
  order: -10,
  update: ({ world, deltaMs, random, debug }) => {
    const config = readArenaConfig(world);
    const enemyCount = world.findTagged("enemy").length;
    let spawned = 0;

    for (const entity of world.query([Spawner])) {
      const spawner = entity.get(Spawner);

      if (spawner === undefined) {
        continue;
      }

      const nextSpawner = {
        ...spawner,
        timerMs: Math.max(0, spawner.timerMs - deltaMs)
      };

      if (enemyCount + spawned < spawner.maxEnemies && nextSpawner.timerMs <= 0) {
        const position = randomSpawnPoint(random.int(0, 3), random.range(-1, 1), config);

        enemyPrefab.spawn(world, {
          name: `Enemy ${readArenaState(world).enemiesSpawned + 1}`,
          x: position.x,
          y: position.y,
          speed: 56 + random.int(0, 14)
        });

        updateArenaState(world, (state) => ({
          ...state,
          enemiesSpawned: state.enemiesSpawned + 1
        }));
        nextSpawner.totalSpawned += 1;
        nextSpawner.timerMs = spawner.intervalMs;
        spawned += 1;
      }

      world.set(entity.id, Spawner, nextSpawner);
    }

    debug.setMetric("arena.spawner.spawnedThisFrame", spawned);
    debug.setMetric("arena.spawner.enemyCount", enemyCount + spawned);
  }
});

export const enemyChaseSystem = defineSystem({
  id: "arena.enemyChase",
  phase: "ai",
  update: ({ world, debug }) => {
    const [playerId] = world.findTagged("player");
    const playerPosition =
      playerId === undefined ? undefined : world.get(playerId, Position);

    if (playerPosition === undefined) {
      debug.warn("Enemy chase skipped: missing player position.");
      return;
    }

    let updated = 0;

    for (const entity of world.query([Position, Velocity, EnemyIntent, Health])) {
      if (!entity.tags.includes("enemy")) {
        continue;
      }

      const position = entity.get(Position);
      const intent = entity.get(EnemyIntent);
      const health = entity.get(Health);

      if (position === undefined || intent === undefined || health === undefined) {
        continue;
      }

      if (health.current <= 0) {
        world.set(entity.id, Velocity, { x: 0, y: 0 });
        continue;
      }

      const direction = normalizedVector({
        x: playerPosition.x - position.x,
        y: playerPosition.y - position.y
      });

      world.set(entity.id, Velocity, {
        x: direction.x * intent.speed,
        y: direction.y * intent.speed
      });
      updated += 1;
    }

    debug.setMetric("arena.enemyChase.updated", updated);
  }
});

export const physicsSystem = defineSystem({
  id: "arena.physics",
  phase: "physics",
  update: ({ world, delta, debug }) => {
    const bounds = arenaBounds(readArenaConfig(world));
    const solids = collectSolidColliders(world);
    let moved = 0;
    let collisions = 0;

    for (const entity of world.query([Position, Velocity, Collider])) {
      const position = entity.get(Position);
      const velocity = entity.get(Velocity);
      const collider = entity.get(Collider);
      const body = entity.get(Body);

      if (
        position === undefined ||
        velocity === undefined ||
        collider === undefined ||
        body?.isStatic === true
      ) {
        continue;
      }

      const result = moveAndCollide({
        entity: entity.id,
        position,
        velocity,
        collider: toCollider2D(collider),
        solids,
        bounds,
        delta
      });

      world.set(entity.id, Position, result.position);
      world.set(entity.id, Velocity, result.velocity);
      moved += 1;
      collisions += result.collisions.length;

      for (const solid of result.collisions) {
        world.events.emit("physics.collision", {
          entity: entity.id,
          solid
        });
      }
    }

    debug.setMetric("arena.physics.moved", moved);
    debug.setMetric("arena.physics.collisions", collisions);
  }
});

export const projectileSystem = defineSystem({
  id: "arena.projectiles",
  phase: "gameplay",
  update: ({ world, debug }) => {
    const solids = collectSolidColliders(world);
    let hits = 0;
    let wallHits = 0;

    for (const projectileEntity of world.query([Position, Collider, Projectile])) {
      if (!world.exists(projectileEntity.id)) {
        continue;
      }

      const projectilePosition = projectileEntity.get(Position);
      const projectileCollider = projectileEntity.get(Collider);
      const projectile = projectileEntity.get(Projectile);

      if (
        projectilePosition === undefined ||
        projectileCollider === undefined ||
        projectile === undefined
      ) {
        continue;
      }

      if (
        solids.some((solid) =>
          overlapsAt(
            projectilePosition,
            toCollider2D(projectileCollider),
            solid.position,
            solid.collider
          )
        )
      ) {
        world.destroy(projectileEntity.id);
        wallHits += 1;
        continue;
      }

      if (projectile.team === "player") {
        const hit = damageFirstOverlappingEnemy(
          world,
          projectileEntity.id,
          projectilePosition,
          toCollider2D(projectileCollider),
          projectile
        );

        if (hit) {
          hits += 1;
        }
      }
    }

    debug.setMetric("arena.projectiles.hits", hits);
    debug.setMetric("arena.projectiles.wallHits", wallHits);
  }
});

export const enemyContactDamageSystem = defineSystem({
  id: "arena.enemyContactDamage",
  phase: "gameplay",
  order: 5,
  update: ({ world, deltaMs, debug }) => {
    const [playerId] = world.findTagged("player");
    const playerPosition =
      playerId === undefined ? undefined : world.get(playerId, Position);
    const playerCollider =
      playerId === undefined ? undefined : world.get(playerId, Collider);

    if (
      playerId === undefined ||
      playerPosition === undefined ||
      playerCollider === undefined
    ) {
      return;
    }

    let damageEvents = 0;

    for (const entity of world.query([Position, Collider, Enemy])) {
      const position = entity.get(Position);
      const collider = entity.get(Collider);
      const enemy = entity.get(Enemy);

      if (position === undefined || collider === undefined || enemy === undefined) {
        continue;
      }

      const nextEnemy = {
        ...enemy,
        contactTimerMs: Math.max(0, enemy.contactTimerMs - deltaMs)
      };

      if (
        nextEnemy.contactTimerMs <= 0 &&
        overlapsAt(
          position,
          toCollider2D(collider),
          playerPosition,
          toCollider2D(playerCollider)
        )
      ) {
        applyDamage(world, entity.id, playerId, nextEnemy.contactDamage);
        nextEnemy.contactTimerMs = nextEnemy.contactCooldownMs;
        damageEvents += 1;
      }

      if (world.exists(entity.id)) {
        world.set(entity.id, Enemy, nextEnemy);
      }
    }

    debug.setMetric("arena.contact.damageEvents", damageEvents);
  }
});

export const lifetimeSystem = defineSystem({
  id: "arena.lifetime",
  phase: "gameplay",
  order: 20,
  update: ({ world, deltaMs, debug }) => {
    let expired = 0;

    for (const entity of world.query([Lifetime])) {
      if (!world.exists(entity.id)) {
        continue;
      }

      const lifetime = entity.get(Lifetime);

      if (lifetime === undefined) {
        continue;
      }

      const remainingMs = lifetime.remainingMs - deltaMs;

      if (remainingMs <= 0) {
        world.destroy(entity.id);
        expired += 1;
      } else {
        world.set(entity.id, Lifetime, { remainingMs });
      }
    }

    debug.setMetric("arena.lifetime.expired", expired);
  }
});

export const cameraFollowSystem = defineSystem({
  id: "arena.cameraFollow",
  phase: "camera",
  update: ({ world }) => {
    const target = world
      .query([Position, CameraTarget])
      .sort((left, right) => {
        const leftTarget = left.get(CameraTarget);
        const rightTarget = right.get(CameraTarget);

        return (rightTarget?.priority ?? 0) - (leftTarget?.priority ?? 0);
      })[0];
    const position = target?.get(Position);

    world.resources.set(ARENA_CAMERA_RESOURCE, {
      x: position?.x ?? 0,
      y: position?.y ?? 0,
      zoom: 1.45
    });
  }
});

export const debugMetricsSystem = defineSystem({
  id: "arena.debugMetrics",
  phase: "postUpdate",
  update: ({ world, debug }) => {
    const playerId = world.findTagged("player")[0];
    const playerHealth =
      playerId === undefined ? undefined : world.get(playerId, Health);

    debug.setMetric("arena.entities.enemies", world.findTagged("enemy").length);
    debug.setMetric("arena.entities.projectiles", world.findTagged("projectile").length);
    debug.setMetric("arena.score", readArenaState(world).score);
    debug.setMetric("arena.player.health", playerHealth?.current ?? 0);
  }
});

export const sampleArenaSystems: readonly SystemDefinition[] = [
  playerInputSystem,
  enemySpawnerSystem,
  enemyChaseSystem,
  physicsSystem,
  projectileSystem,
  enemyContactDamageSystem,
  lifetimeSystem,
  cameraFollowSystem,
  debugMetricsSystem
];

export const sampleArenaScene = defineScene({
  id: ARENA_SCENE_ID,
  prefabs: [
    playerPrefab,
    enemyPrefab,
    wallPrefab,
    projectilePrefab,
    spawnerPrefab
  ],
  systems: sampleArenaSystems,
  setup: (world, scene) => {
    const config = defaultArenaConfig;

    world.resources.set(ARENA_CONFIG_RESOURCE, config);
    world.resources.set(ARENA_STATE_RESOURCE, defaultArenaState);
    world.resources.set(ARENA_INPUT_RESOURCE, createEmptyInputSnapshot());
    world.resources.set(ARENA_CAMERA_RESOURCE, { x: 0, y: 0, zoom: 1.45 });
    world.resources.set(ARENA_RECENT_DAMAGE_RESOURCE, []);

    scene.spawnPrefab(playerPrefab, { x: 0, y: 0 });
    scene.spawnPrefab(enemyPrefab, { name: "Enemy 1", x: -220, y: -120, speed: 54 });
    scene.spawnPrefab(enemyPrefab, { name: "Enemy 2", x: 220, y: -112, speed: 58 });
    scene.spawnPrefab(enemyPrefab, { name: "Enemy 3", x: -212, y: 124, speed: 52 });
    scene.spawnPrefab(spawnerPrefab, undefined);

    spawnArenaWalls(scene.spawnPrefab, config);

    world.resources.set("sample.objective", {
      kind: "survive",
      enemyCount: world.findTagged("enemy").length
    });
  }
});

export function createArenaDebugSnapshot(
  world: World,
  status: "running" | "paused"
): ArenaDebugSnapshot {
  const input = readInput(world);

  return {
    status,
    app: "Game Forge",
    scene: ARENA_SCENE_ID,
    seed: world.random.seed,
    frame: world.time.frame,
    input,
    arena: {
      config: readArenaConfig(world),
      state: readArenaState(world),
      camera: readArenaCamera(world),
      player: firstSummary(world, "player"),
      enemies: summaries(world, "enemy"),
      projectiles: summaries(world, "projectile"),
      recentDamage: readRecentDamage(world)
    },
    debug: {
      metrics: world.debug.metrics(),
      logs: world.debug
        .recentLogs(6)
        .map(({ level, message, frame, sequence }) => ({
          level,
          message,
          frame,
          sequence
        })),
      warnings: world.debug
        .recentWarnings(6)
        .map(({ level, message, frame, sequence }) => ({
          level,
          message,
          frame,
          sequence
        }))
    }
  };
}

export function createArenaWorldSnapshot(world: World): ReturnType<World["serialize"]> {
  return world.serialize();
}

export function setArenaInput(world: World, input: InputSnapshot): void {
  world.resources.set(ARENA_INPUT_RESOURCE, input);
}

export function readArenaConfig(world: World): ArenaConfig {
  return world.resources.get<ArenaConfig>(ARENA_CONFIG_RESOURCE) ?? defaultArenaConfig;
}

export function readArenaState(world: World): ArenaState {
  return world.resources.get<ArenaState>(ARENA_STATE_RESOURCE) ?? defaultArenaState;
}

export function readArenaCamera(world: World): ArenaCamera {
  return world.resources.get<ArenaCamera>(ARENA_CAMERA_RESOURCE) ?? {
    x: 0,
    y: 0,
    zoom: 1.45
  };
}

export function readRecentDamage(world: World): ArenaDamageEventSummary[] {
  return (
    world.resources.get<ArenaDamageEventSummary[]>(ARENA_RECENT_DAMAGE_RESOURCE) ?? []
  );
}

export function readInput(world: World): InputSnapshot {
  return (
    world.resources.get<InputSnapshot>(ARENA_INPUT_RESOURCE) ??
    createEmptyInputSnapshot(world.time.frame)
  );
}

export function toCollider2D(collider: ColliderComponent): Collider2D {
  return collider.kind === "circle"
    ? { kind: "circle", radius: collider.radius }
    : { kind: "aabb", width: collider.width, height: collider.height };
}

function spawnArenaWalls(
  spawnPrefab: (prefab: typeof wallPrefab, args: WallArgs) => EntityId[],
  config: ArenaConfig
): void {
  const halfWidth = config.width / 2;
  const halfHeight = config.height / 2;

  spawnPrefab(wallPrefab, {
    name: "North wall",
    x: 0,
    y: -halfHeight - 10,
    width: config.width,
    height: 20
  });
  spawnPrefab(wallPrefab, {
    name: "South wall",
    x: 0,
    y: halfHeight + 10,
    width: config.width,
    height: 20
  });
  spawnPrefab(wallPrefab, {
    name: "West wall",
    x: -halfWidth - 10,
    y: 0,
    width: 20,
    height: config.height
  });
  spawnPrefab(wallPrefab, {
    name: "East wall",
    x: halfWidth + 10,
    y: 0,
    width: 20,
    height: config.height
  });
}

function chooseAim(
  axis: Vector2,
  playerPosition: Vector2,
  world: World,
  controller: PlayerControllerComponent
): Vector2 {
  if (Math.hypot(axis.x, axis.y) > 0) {
    return axis;
  }

  const nearestEnemy = nearestEntityWithTag(world, playerPosition, "enemy");

  if (nearestEnemy !== undefined) {
    return normalizedVector({
      x: nearestEnemy.position.x - playerPosition.x,
      y: nearestEnemy.position.y - playerPosition.y
    });
  }

  return normalizedVector({
    x: controller.lastAimX,
    y: controller.lastAimY
  });
}

function spawnPlayerProjectile(
  world: World,
  owner: EntityId,
  position: Vector2,
  aim: Vector2,
  controller: PlayerControllerComponent
): void {
  const projectileRadius = 4;
  const spawnOffset = 18;

  projectilePrefab.spawn(world, {
    owner,
    x: position.x + aim.x * spawnOffset,
    y: position.y + aim.y * spawnOffset,
    velocityX: aim.x * controller.projectileSpeed,
    velocityY: aim.y * controller.projectileSpeed,
    damage: controller.projectileDamage,
    team: "player"
  });

  updateArenaState(world, (state) => ({
    ...state,
    shotsFired: state.shotsFired + 1
  }));
  world.debug.incrementMetric("arena.projectiles.spawned");
  world.events.emit("combat.projectileFired", {
    owner,
    radius: projectileRadius
  });
}

function damageFirstOverlappingEnemy(
  world: World,
  projectileEntity: EntityId,
  projectilePosition: Vector2,
  projectileCollider: Collider2D,
  projectile: ProjectileComponent
): boolean {
  for (const enemyEntity of world.query([Position, Collider, Health, Enemy])) {
    if (!world.exists(enemyEntity.id)) {
      continue;
    }

    const enemyPosition = enemyEntity.get(Position);
    const enemyCollider = enemyEntity.get(Collider);

    if (enemyPosition === undefined || enemyCollider === undefined) {
      continue;
    }

    if (
      overlapsAt(
        projectilePosition,
        projectileCollider,
        enemyPosition,
        toCollider2D(enemyCollider)
      )
    ) {
      applyDamage(world, projectile.owner, enemyEntity.id, projectile.damage);
      world.destroy(projectileEntity);
      return true;
    }
  }

  return false;
}

function applyDamage(
  world: World,
  source: EntityId,
  target: EntityId,
  amount: number
): void {
  const health = world.get(target, Health);

  if (health === undefined || health.current <= 0) {
    return;
  }

  const remaining = Math.max(0, health.current - amount);

  world.set(target, Health, {
    ...health,
    current: remaining
  });
  recordRecentDamage(world, {
    frame: world.time.frame,
    source,
    target,
    amount,
    remaining
  });
  world.events.emit("combat.damage", {
    source,
    target,
    amount,
    remaining
  });

  if (world.has(target, Enemy)) {
    updateArenaState(world, (state) => ({
      ...state,
      damageDealt: state.damageDealt + amount
    }));
  } else if (world.has(target, PlayerController)) {
    updateArenaState(world, (state) => ({
      ...state,
      damageTaken: state.damageTaken + amount
    }));
  }

  if (remaining <= 0) {
    world.events.emit("combat.destroyed", {
      source,
      target
    });

    if (world.has(target, Enemy)) {
      const enemy = world.get(target, Enemy);

      updateArenaState(world, (state) => ({
        ...state,
        kills: state.kills + 1,
        score: state.score + (enemy?.scoreValue ?? 0)
      }));
    }

    world.destroy(target);
  }
}

function collectSolidColliders(world: World): SolidCollider[] {
  return world
    .query([Position, Collider])
    .filter((entity) => {
      const collider = entity.get(Collider);
      return collider?.solid === true;
    })
    .map((entity) => {
      const position = entity.get(Position);
      const collider = entity.get(Collider);

      if (position === undefined || collider === undefined) {
        throw new Error("Solid collider query returned incomplete entity.");
      }

      return {
        id: entity.id,
        position,
        collider: toCollider2D(collider)
      };
    });
}

function arenaBounds(config: ArenaConfig): PhysicsBounds {
  return {
    minX: -config.width / 2,
    maxX: config.width / 2,
    minY: -config.height / 2,
    maxY: config.height / 2
  };
}

function randomSpawnPoint(
  side: number,
  offset: number,
  config: ArenaConfig
): Vector2 {
  const x = offset * (config.width / 2 - 36);
  const y = offset * (config.height / 2 - 36);

  switch (side) {
    case 0:
      return { x, y: -config.height / 2 + 28 };
    case 1:
      return { x, y: config.height / 2 - 28 };
    case 2:
      return { x: -config.width / 2 + 28, y };
    default:
      return { x: config.width / 2 - 28, y };
  }
}

function nearestEntityWithTag(
  world: World,
  origin: Vector2,
  tag: string
): { id: EntityId; position: Vector2; distanceSquared: number } | undefined {
  let nearest:
    | { id: EntityId; position: Vector2; distanceSquared: number }
    | undefined;

  for (const entityId of world.findTagged(tag)) {
    const position = world.get(entityId, Position);

    if (position === undefined) {
      continue;
    }

    const deltaX = position.x - origin.x;
    const deltaY = position.y - origin.y;
    const distanceSquared = deltaX * deltaX + deltaY * deltaY;

    if (nearest === undefined || distanceSquared < nearest.distanceSquared) {
      nearest = { id: entityId, position, distanceSquared };
    }
  }

  return nearest;
}

function normalizedVector(vector: Vector2): Vector2 {
  const length = Math.hypot(vector.x, vector.y);

  return length > 0
    ? {
        x: vector.x / length,
        y: vector.y / length
      }
    : { x: 1, y: 0 };
}

function updateArenaState(
  world: World,
  update: (state: ArenaState) => ArenaState
): void {
  world.resources.set(ARENA_STATE_RESOURCE, update(readArenaState(world)));
}

function recordRecentDamage(world: World, event: ArenaDamageEventSummary): void {
  world.resources.set(ARENA_RECENT_DAMAGE_RESOURCE, [
    ...readRecentDamage(world),
    event
  ].slice(-8));
}

function summaries(world: World, tag: string): ArenaEntitySummary[] {
  return world.findTagged(tag).flatMap((entityId) => {
    const summary = summaryForEntity(world, entityId);
    return summary === undefined ? [] : [summary];
  });
}

function firstSummary(
  world: World,
  tag: string
): ArenaEntitySummary | undefined {
  const entityId = world.findTagged(tag)[0];
  return entityId === undefined ? undefined : summaryForEntity(world, entityId);
}

function summaryForEntity(
  world: World,
  entityId: EntityId
): ArenaEntitySummary | undefined {
  const entity = world.all().find((candidate) => candidate.id === entityId);
  const position = world.get(entityId, Position);

  if (position === undefined) {
    return undefined;
  }

  const health = world.get(entityId, Health);
  const velocity = world.get(entityId, Velocity);

  return {
    id: entityId,
    name: entity?.name,
    x: position.x,
    y: position.y,
    ...(health === undefined ? {} : { health }),
    ...(velocity === undefined ? {} : { velocity })
  };
}
