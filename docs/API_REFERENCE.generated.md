# API Reference

Generated skeleton for the current Game Forge slice.

## World

- `createWorld(options?)`
- `world.spawn(definition)`
- `world.destroy(entity)`
- `world.exists(entity)`
- `world.get(entity, Component)`
- `world.set(entity, Component, value)`
- `world.remove(entity, Component)`
- `world.query([ComponentA, ComponentB])`
- `world.findTagged(tag)`
- `world.serialize()`
- `world.load(snapshot)`

## Components

- `defineComponent<TData>(name)`
- `Position` -> `position` (PositionComponent)
- `Velocity` -> `velocity` (VelocityComponent)
- `Health` -> `health` (HealthComponent)
- `Collider` -> `collider` (ColliderComponent)
- `Sprite` -> `sprite` (SpriteComponent)
- `PlayerController` -> `playerController` (PlayerControllerComponent)
- `EnemyIntent` -> `enemyIntent` (EnemyIntentComponent)
- `Enemy` -> `enemy` (EnemyComponent)
- `Projectile` -> `projectile` (ProjectileComponent)
- `Lifetime` -> `lifetime` (LifetimeComponent)
- `Spawner` -> `spawner` (SpawnerComponent)
- `Body` -> `body` (BodyComponent)
- `CameraTarget` -> `cameraTarget` (CameraTargetComponent)
- `DebugLabel` -> `debugLabel` (DebugLabelComponent)

## Systems

- `defineSystem({ id, phase, order?, update })`
- `createSystemScheduler(systems?)`
- `scheduler.step(world, { deltaMs? })`

- `playerInputSystem` -> `arena.playerInput` in `input` phase, order 0.
- `enemySpawnerSystem` -> `arena.enemySpawner` in `ai` phase, order -10.
- `enemyChaseSystem` -> `arena.enemyChase` in `ai` phase, order 0.
- `physicsSystem` -> `arena.physics` in `physics` phase, order 0.
- `projectileSystem` -> `arena.projectiles` in `gameplay` phase, order 0.
- `enemyContactDamageSystem` -> `arena.enemyContactDamage` in `gameplay` phase, order 5.
- `lifetimeSystem` -> `arena.lifetime` in `gameplay` phase, order 20.
- `cameraFollowSystem` -> `arena.cameraFollow` in `camera` phase, order 0.
- `debugMetricsSystem` -> `arena.debugMetrics` in `postUpdate` phase, order 0.

Systems receive an update context containing `world`, `frame`, `delta`, `deltaMs`, `time`, `random`, `events`, `debug`, and the active `phase`.

## Scenes And Prefabs

- `defineScene({ id, prefabs?, systems?, setup })`
- `scene.load(world, options?)`
- `definePrefab({ id, create })`
- `prefab.spawn(world, args, context?)`

- `playerPrefab` -> `player` with components `position`, `velocity`, `health`, `collider`, `body`, `sprite`, `playerController`, `cameraTarget`, `debugLabel`.
- `enemyPrefab` -> `enemy` with components `position`, `velocity`, `health`, `collider`, `body`, `sprite`, `enemyIntent`, `enemy`, `debugLabel`.
- `wallPrefab` -> `wall` with components `position`, `collider`, `body`, `sprite`.
- `projectilePrefab` -> `projectile` with components `position`, `velocity`, `collider`, `sprite`, `projectile`, `lifetime`.
- `spawnerPrefab` -> `enemySpawner` with components `spawner`, `debugLabel`.

## Harness

- `runArenaSimulation(options)`
- `runDeterministicReplay(options)`
- `runGameForgeEval(options)`
- `captureBrowserScreenshot(options)`
- `indexRepository(root)`
- `createPlaceholderAssetManifest()`
- `writeGeneratedDocs(options)`
- `generateFiles(options)`
