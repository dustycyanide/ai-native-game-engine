# CODX-4: Scaffold Game Forge TypeScript/Vite Workspace

## Ticket

- Linear: https://linear.app/michaelp-personal/issue/CODX-4/scaffold-game-forge-typescriptvite-workspace
- Branch: `codx-4-scaffold-game-forge-typescriptvite-workspace`
- Parent orchestrator: current Codex thread
- Started: 2026-06-28

## Scope

Create the initial runnable project structure for `/root/projects/game-forge`.

Included:

- TypeScript + Vite app.
- npm scripts for dev, build, typecheck, tests, evals, simulation, inspection,
  screenshots, docs generation, and CLI.
- Source/docs/test folder structure aligned with the source brief.
- Project AGENTS guidance and generated docs entry points.

Out of scope:

- Full deterministic ECS implementation.
- Full arena gameplay.
- Full browser automation/eval harness beyond command stubs needed for a
  healthy scaffold.
- Visual polish beyond proving the app boots.

## Acceptance

- `npm install` succeeds.
- `npm run typecheck` is wired and passes.
- `npm run test` is wired and passes.
- `npm run build` is wired and passes.
- The browser app boots from Vite.

## Orchestrator Notes

- A pre-orchestration bootstrap was committed on `main` as
  `85e4d73 chore: seed game forge project`.
- This ticket should validate and complete the scaffold rather than expanding
  into the engine feature tickets.
- Future tickets own runtime depth:
  - `CODX-5`: deterministic ECS runtime and scene APIs.
  - `CODX-6`: renderer, input, physics, and arena gameplay.
  - `CODX-7`: harness/devtools/eval loop.
  - `CODX-8`: generators, templates, and generated docs.

## Worker Updates

- Pending worker handoff.
