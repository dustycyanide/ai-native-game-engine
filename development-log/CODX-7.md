# CODX-7: Build Agent Harness, Devtools Bridge, And Eval Loop

## Ticket

- Linear: https://linear.app/michaelp-personal/issue/CODX-7/build-agent-harness-devtools-bridge-and-eval-loop
- Branch: `codx-7-build-agent-harness-devtools-bridge-and-eval-loop`
- Parent orchestrator: current Codex thread
- Started: 2026-06-28

## Scope

Expose the runtime to code agents through structured tools and objective
reports.

Included:

- Expand `window.__FORGE_DEVTOOLS__` with snapshot, pause/resume, step, input,
  entity query, mutation, spawn/destroy, screenshot, and replay hooks.
- Node harness modules for deterministic simulation, inspection, screenshot
  capture, repo indexing, eval reports, and placeholder asset generation.
- Generic smoke/playability evals that exercise the playable arena slice.

Out of scope:

- CLI code generators and template expansion.
- Audio, asset packer depth, or production deployment.
- New gameplay mechanics beyond what is needed for harness observability.
- Full multi-agent orchestration beyond local CLI/harness primitives.

## Acceptance

- `npm run eval` produces a playability report.
- `npm run inspect` returns structured JSON state.
- `npm run sim` can replay scripted input deterministically.
- Browser screenshot capture works when Playwright can launch a browser.
- `npm run typecheck` passes.
- `npm run test` passes.
- `npm run build` passes.

## Orchestrator Notes

- `CODX-4` created the scaffold and CLI stubs.
- `CODX-5` created the deterministic ECS/runtime.
- `CODX-6` created the visible arena, bounded devtools snapshot, explicit
  `worldSnapshot()`, renderer, input, physics, and gameplay slice.
- Preserve deterministic behavior. Do not use `Math.random` in gameplay or
  replay logic.
- Keep full world serialization explicit and avoid unbounded default polling
  payloads.

## Worker Updates

- Pending worker handoff.
