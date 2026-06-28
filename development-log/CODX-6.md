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

- Pending worker handoff.
