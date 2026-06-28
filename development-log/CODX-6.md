# CODX-6: Add Renderer, Input, Physics, And Arena Gameplay Slice

## Ticket

- Linear: https://linear.app/michaelp-personal/issue/CODX-6/add-renderer-input-physics-and-arena-gameplay-slice
- Branch: `codx-6-add-renderer-input-physics-and-arena-gameplay-slice`
- Parent orchestrator: current Codex thread
- Started: 2026-06-28

## Scope

Implement a small playable top-down/arena slice.

Included:

- Three.js renderer adapter behind a local renderer abstraction.
- Action-based input map.
- AABB/circle overlap and simple move/collision helpers.
- Player movement.
- Enemy chase/spawn.
- Projectile/combat representation.
- Camera follow.
- HUD/debug overlay updates that expose useful runtime state.

Out of scope:

- Full browser automation and eval harness.
- CLI generators and template expansion.
- Audio, asset pipeline, advanced animation, or postprocessing.
- Full WebGPU backend work beyond using Three.js as the renderer backend.
- Full game design beyond a small playable arena sample.

## Acceptance

- A visible arena sample runs in the browser.
- Player movement responds to keyboard input.
- Enemies spawn/chase and projectile/damage state is represented in snapshots.
- `window.__FORGE_DEVTOOLS__.snapshot()` exposes structured arena state.
- `npm run typecheck` passes.
- `npm run test` passes.
- `npm run build` passes.
- Browser smoke verifies nonblank rendering and no console/page errors.

## Orchestrator Notes

- `CODX-4` delivered the scaffold and visible devtools panel.
- `CODX-5` delivered deterministic ECS, scheduler, scene/prefab helpers, and a
  sample scene used by tests.
- Keep this ticket focused on a thin playable vertical slice. Deeper harness
  evals belong to `CODX-7`.
- Gameplay systems must be deterministic. Do not use `Math.random`.

## Worker Updates

- Implemented smallest finishable arena slice:
  - Added action input capture and scripted input snapshots.
  - Added deterministic 2D collision helpers.
  - Added arena ECS components, prefabs, systems, resources, and structured
    `createArenaDebugSnapshot`.
  - Added Three.js renderer adapter behind a render-scene abstraction.
  - Rewired the browser scaffold into a playable `arena_01` loop with HUD and
    `window.__FORGE_DEVTOOLS__`.
  - Kept `src/game/sampleScene.ts` as a compatibility re-export for CODX-5
    imports.
- Acceptance state:
  - Visible browser arena runs through the Three.js adapter.
  - Keyboard input changes player position.
  - Enemy chase/spawn and projectile state are represented in arena/world
    snapshots.
  - `window.__FORGE_DEVTOOLS__.snapshot()` exposes structured arena state.
- Checks:
  - `npm run typecheck` passed.
  - `npm run test` passed: 2 files, 8 tests.
  - `npm run build` passed. Vite emitted a chunk-size warning for the Three.js
    bundle.
  - `npm run eval` passed. The eval command still reports scaffold-level checks;
    deeper browser/eval harness work remains CODX-7 scope.
- Browser smoke:
  - Ran Playwright against `http://127.0.0.1:5173/`.
  - No console/page errors.
  - `window.__FORGE_DEVTOOLS__.snapshot()` returned arena keys:
    `camera`, `config`, `enemies`, `player`, `projectiles`, `recentDamage`,
    `state`.
  - Player moved right from `x=0` to `x=18.9` after ArrowRight input.
  - Snapshot showed 3 enemies and 1 projectile.
  - Canvas screenshot captured 47,967 bytes.
- Blockers:
  - None for the narrowed CODX-6 slice.
  - Remaining deeper gaps are intentionally deferred: full browser automation
    eval harness, CLI generators, asset/audio pipelines, and template expansion.

## Review Fix

- Fixed blocking review finding: default devtools snapshots no longer include
  `world.serialize()`.
- `createArenaDebugSnapshot` now returns a bounded arena DTO with frame, seed,
  input, arena config/state/camera/player/enemies/projectiles/recentDamage, and
  bounded debug metrics/logs/warnings.
- Full world serialization remains available explicitly through
  `window.__FORGE_DEVTOOLS__.worldSnapshot()`.
- Recent damage is stored in a bounded arena resource instead of scanning the
  full event log during every snapshot.
- Added a regression test that advances 600 frames and asserts the default
  snapshot has no `world` field and serializes below 40 KB.
- Review-fix checks:
  - `npm run typecheck` passed.
  - `npm run test` passed: 2 files, 9 tests.
  - `npm run build` passed. Vite still emits the expected Three.js bundle-size
    warning.
  - `npm run eval` passed.

## Re-Review Fix

- Fixed remaining default snapshot performance blocker: arena snapshots no
  longer call `world.debug.logs()` or `world.debug.warnings()`, which clone full
  accumulated debug history before slicing.
- Added bounded `DebugState.recentLogs(limit)` and
  `DebugState.recentWarnings(limit)` accessors.
- Updated `createArenaDebugSnapshot()` to use those bounded tail accessors for
  the default per-frame snapshot.
- Added regression coverage:
  - Debug tail API returns only the requested tail and does not expose stored
    entries.
  - Arena default snapshot generation does not call the full-history debug
    accessors and remains bounded after 600 frames.
- Re-review checks:
  - `npm run typecheck` passed.
  - `npm run test` passed: 2 files, 10 tests.
  - `npm run build` passed. Vite still emits the expected Three.js bundle-size
    warning.
  - `npm run eval` passed.

## UI/UX Presentation Fix

- Fixed arena presentation at wide desktop and tall mobile aspect ratios:
  - Renderer now raises the effective camera zoom to keep the camera viewport
    inside the arena bounds instead of exposing outside-world canvas.
  - Camera center is clamped to the arena bounds, preserving the existing
    follow-camera behavior without changing gameplay simulation rules.
  - Renderer clear color now matches the arena floor as a fallback.
  - Mobile HUD metrics fit in one row and the HUD shadow is removed on small
    screens so the overlay does not read as a large black block.
- Browser smoke:
  - Ran Playwright against `http://127.0.0.1:5174/` at `1280x720` and
    `390x844`.
  - Captured `artifacts/CODX-6/arena-desktop-uiux.png` and
    `artifacts/CODX-6/arena-mobile-uiux.png`.
  - Pixel probes at the previous edge/corner problem areas reported no black
    samples.
  - No page errors. Desktop emitted WebGL readback performance warnings from
    the smoke probe.
- Checks:
  - `npm run typecheck` passed.
  - `npm run test` passed: 2 files, 10 tests.
  - `npm run eval` passed.
  - `npm run build` passed. Vite still emits the expected Three.js bundle-size
    warning.
