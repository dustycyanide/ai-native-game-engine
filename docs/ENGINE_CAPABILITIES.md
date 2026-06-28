# Engine Capabilities

Generated from the current Game Forge source indexes. Regenerate with:

```bash
npm run generate:docs
```

## Runtime

- TypeScript + Vite browser app.
- Fixed timestep simulation at 60 Hz.
- Deterministic seeded random resource.
- Serializable ECS world snapshots.
- Scene and prefab definitions in TypeScript.
- Runtime devtools bridge exposed as `window.__FORGE_DEVTOOLS__`.

## ECS

- 14 indexed sample components from `src/engine/gameplay/arena.ts`.
- Entity IDs with names and tags.
- Plain serializable component data.
- Query by component set.
- System phases: `preUpdate`, `input`, `ai`, `physics`, `gameplay`, `animation`, `camera`, `renderSync`, `postUpdate`.
- Debug metrics, warnings, and logs available in snapshots.

## Rendering

- Three.js-backed renderer adapter.
- Orthographic 2D camera for the current arena sample.
- Colored sprite-like quads and circle meshes.
- Camera follow target.
- Canvas screenshot capture.

## Input

- Action map for movement, attack, dash, pause, and debug toggles.
- Browser keyboard/mouse capture.
- Scripted input injection for deterministic simulation/evals.

## Physics And Gameplay

- Circle and AABB collider primitives.
- Solid wall collision for moving bodies.
- Trigger overlap helpers.
- Top-down player movement.
- Enemy chase and wave spawning.
- Projectile damage, health, lifetime, score, and objective metrics.

## Harness

- `forge sim` for deterministic headless simulation.
- `forge inspect` for structured snapshots.
- `forge eval` for build/playability-style smoke checks.
- `forge screenshot` for browser screenshots when Playwright can launch a browser.
- `forge docs` regenerates engine capability, API, component, system, and prefab docs.
- `forge generate component|system|prefab|scene|eval|assets --out <dir>` writes deterministic starter files.

## Indexed Sample Surface

- Scene: `arena_01`.
- Components: `position`, `velocity`, `health`, `collider`, `sprite`, `playerController`, `enemyIntent`, `enemy`, `projectile`, `lifetime`, `spawner`, `body`, `cameraTarget`, `debugLabel`.
- Systems: `arena.playerInput`, `arena.enemySpawner`, `arena.enemyChase`, `arena.physics`, `arena.projectiles`, `arena.enemyContactDamage`, `arena.lifetime`, `arena.cameraFollow`, `arena.debugMetrics`.
- Prefabs: `player`, `enemy`, `wall`, `projectile`, `enemySpawner`.
