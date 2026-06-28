# Engine Capabilities

This document describes the first Game Forge vertical slice. Regenerate the
machine-readable indexes with:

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

- Entity IDs with names and tags.
- Plain serializable component data.
- Query by component set.
- System phases: `preUpdate`, `input`, `ai`, `physics`, `gameplay`,
  `animation`, `camera`, `renderSync`, `postUpdate`.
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
- `forge screenshot` for browser screenshots when Playwright can launch a
  browser.
- Repo indexer and code generators for components, systems, prefabs, scenes,
  evals, and docs.
