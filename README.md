# Game Forge

Implementation attempt for
`/root/projects/source-briefs/game-forge-agent-native-browser-game-engine.md`.

## Links

- Source brief:
  `/root/projects/source-briefs/game-forge-agent-native-browser-game-engine.md`
- Linear project:
  https://linear.app/michaelp-personal/project/game-forge-ecbd04cc0051
- Linear starter ticket:
  https://linear.app/michaelp-personal/issue/CODX-2/set-up-this-implementation-project
- Linear status: created
- Readiness path: Implementation ready
- Current phase: implementation
- Next decision: broaden template coverage after the top-down closed loop is
  verified.

## Current State

Created from `/root/projects/new-project-intake.md`.

This attempt implements the first useful slice of the source brief:

- TypeScript + Vite + Three.js browser runtime.
- Custom ECS with deterministic fixed-timestep simulation.
- Scene/prefab/system APIs.
- Action input maps and replayable scripted input.
- 2D collision helpers and gameplay primitives for a small arena sample.
- DOM debug overlay and `window.__FORGE_DEVTOOLS__` runtime bridge.
- CLI commands for dev/build/typecheck/test/eval/sim/inspect/screenshot/codegen.
- Harness modules for repo indexing, browser snapshots, eval reporting, and
  placeholder asset generation.
- Generated engine capability docs and machine-readable component/system/prefab
  indexes.

## Triage

- Path: Implementation ready
- Reason: the source material already specifies the product shape, architecture,
  stack, critical APIs, initial phase order, quality gates, and non-goals.
- Next artifact: Linear implementation tickets and a working scaffold.
- Likely quality gates: `npm run typecheck`, `npm run test`, `npm run eval`,
  production build, browser smoke screenshot, and implementation review.
- Context notes: prioritize closed-loop agent feedback over completeness. New
  features should expose structured debug state when useful.

## Run

```bash
npm install
npm run dev
```

Open the Vite URL printed by the dev server.

## Verification

```bash
npm run typecheck
npm run test
npm run eval
npm run build
```

## Notes

Gameplay code must remain deterministic. Do not use `Math.random` in systems,
prefabs, or evals; use the engine random resource.
