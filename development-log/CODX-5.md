# CODX-5: Implement Deterministic ECS Runtime And Scene APIs

## Ticket

- Linear: https://linear.app/michaelp-personal/issue/CODX-5/implement-deterministic-ecs-runtime-and-scene-apis
- Branch: `codx-5-implement-deterministic-ecs-runtime-and-scene-apis`
- Parent orchestrator: current Codex thread
- Started: 2026-06-28

## Scope

Build the first useful engine kernel.

Included:

- Entity/component world.
- System scheduler with named phases.
- Deterministic time and seeded random utilities.
- Event/debug resources.
- Serializable snapshots/load.
- Scene and prefab definition helpers.

Out of scope:

- Three.js renderer adapter and browser runtime integration.
- Input, physics, audio, asset pipeline, UI system, or gameplay primitive depth.
- Browser automation and full eval harness.
- Code generators and template expansion.

## Acceptance

- Unit tests cover spawn/query/systems/snapshots/deterministic random.
- A sample scene can spawn a player, enemies, walls, and systems.
- `npm run typecheck` passes.
- `npm run test` passes.
- `npm run build` remains green.

## Orchestrator Notes

- `CODX-4` completed the scaffold and CLI command stubs on local `main`.
- Keep this ticket focused on code-first runtime APIs that future tickets can
  use.
- Prefer deterministic test coverage over demo breadth.
- Do not use `Math.random` in engine or sample gameplay code.

## Worker Updates

- Pending worker handoff.
