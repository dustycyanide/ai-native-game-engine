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

- Implemented the CODX-7 harness slice:
  - Added a reusable headless arena simulation harness with deterministic
    scripted input, replay digest comparison, bounded snapshots by default, and
    explicit `includeWorld` full serialization.
  - Replaced scaffold-only CLI behavior for `forge eval`, `forge sim`,
    `forge inspect`, `forge screenshot`, and `forge docs` with structured JSON
    reports.
  - Added a browser screenshot harness that starts Vite, drives
    `window.__FORGE_DEVTOOLS__` through Playwright, and writes
    `artifacts/screenshots/arena_01.png` when Chromium can launch.
  - Expanded the devtools bridge with `setInput`, `replayInput`,
    `queryEntities`, `mutateEntity`, and `spawnEntity` while keeping full world
    snapshots behind explicit `worldSnapshot()`.
  - Added minimal repo indexing and placeholder SVG asset manifest helpers for
    eval/docs output.
  - Added focused tests for scripted input frame semantics, deterministic replay,
    explicit world snapshot opt-in, and playability eval checks.

## Checks

- `npm run typecheck`: pass.
- `npm run test`: pass, 13 tests.
- `npm run build`: pass. Vite emitted the existing large chunk warning for the
  bundled Three.js slice.
- `npm run eval`: pass. Report status `pass`; includes explicit movement,
  enemies, projectiles, bounded snapshot, and headless no-error checks.
  Deterministic digest
  `a07f147c473a7feaa0845c5b9f31a633ae0d6222a1c8e3a6fe149606ecde30c0`; arena
  replay reached frame 600 with 27 shots, 72 damage, and 2 kills.
- `npm run sim`: pass. Deterministic replay comparison returned matching
  digests for the `arena_smoke` script.
- `npm run inspect`: pass. Returned bounded structured JSON at frame 120 without
  full world serialization by default.
- `npm run screenshot`: pass. Playwright launched Chromium and captured
  `artifacts/screenshots/arena_01.png`.
- `rg "Math\\.random" src tests`: no matches.

## Blockers

- None.

## Review Fixes

- Addressed implementation review follow-up:
  - Screenshot captures now load the browser runtime with `harness=1`, `scene`,
    and `seed` query params. Harness mode starts paused, preventing RAF drift
    before the harness calls `step(frames)`.
  - `destroyEntity` now repaints after successful mutation so paused screenshots
    reflect agent-driven entity removal.
  - CLI option parsing now uses the last occurrence of each option so appended
    npm args such as `npm run sim -- --frames 10` override package-script
    defaults.
- Targeted validation:
  - `npm run sim -- --frames 10`: pass, output frame 10.
  - `npm run inspect -- --frames 10`: pass, output frame 10.
  - `npx tsx src/cli/forge.ts screenshot --seed 999 --frames 1 --out /tmp/codx-7-review.png`:
    pass, `framesStepped: 1`, `snapshot.frame: 1`, `snapshot.seed: 999`.
