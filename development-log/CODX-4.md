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

- Implemented the runnable Vite scaffold:
  - Replaced missing runtime imports in `src/main.ts` with a visible canvas/HUD
    scaffold screen and a minimal `window.__FORGE_DEVTOOLS__` snapshot bridge.
  - Added `src/cli/forge.ts` and `src/harness/scaffold.ts` so `eval`, `sim`,
    `inspect`, `screenshot`, `docs`, and generator help commands return useful
    scaffold responses.
  - Added `tests/scaffold.test.ts` with Vitest coverage for required command
    exposure and deterministic argument parsing.
  - Added npm script aliases for CLI/docs/generator help and pinned Vite/Vitest
    to Node 18-compatible versions without known npm audit findings.
  - Ran `npm install`, creating `package-lock.json`.
- UI/UX scaffold pass:
  - Reworked the visible route into restrained product-tool chrome with a
    compact scaffold status panel and a titled devtools snapshot panel.
  - Made the debug snapshot panel scrollable/clickable while keeping the HUD
    non-interactive.
  - Updated the canvas scaffold drawing to use CSS-pixel sizing on high-DPI
    displays and a less hero-like viewport label.
  - Added responsive rules for narrow and short viewports without adding engine,
    gameplay, or harness depth.

## Checks Run

- `npm install` - passed.
- `npm audit --json` - initially reported Vite/Vitest dev dependency findings;
  updated to Node 18-compatible patched versions and reinstalled.
- `npm audit --audit-level=moderate` - passed with 0 vulnerabilities after the
  dependency update.
- `npm run typecheck` - passed.
- `npm run test` - passed, 1 file / 3 tests.
- `npm run eval` - passed, scaffold JSON report returned.
- `npm run sim` - passed, scaffold JSON report returned.
- `npm run inspect` - passed, scaffold JSON report returned.
- `npm run screenshot` - passed as a wired stub; real browser screenshot capture
  remains CODX-7 scope.
- `npm run docs` - passed, generated-doc entry points reported.
- `npm run generate:help` - passed.
- `node bin/forge.js eval` - passed.
- `npm run build` - passed.
- UI/UX pass verification:
  - `git diff --check` - passed.
  - `npm run typecheck` - passed.
  - `npm run test` - passed, 1 file / 3 tests.
  - `npm run eval` - passed, scaffold JSON report returned.
  - `npm run build` - passed.
  - Browser smoke:
    - Started Vite at `http://127.0.0.1:5174/`; port 5173 was already in use.
    - Playwright desktop viewport 1280x720: HUD visible, debug panel visible,
      devtools snapshot present, canvas center pixel nonblank, and no page or
      console errors.
    - Playwright mobile viewport 390x844: HUD visible, debug panel visible,
      devtools snapshot present, canvas center pixel nonblank, and no page or
      console errors.
- Browser smoke:
  - Started Vite at `http://127.0.0.1:5173/`.
  - Initial Playwright launch was blocked by missing Chromium in
    `/root/.cache/ms-playwright`; ran `npx playwright install chromium`.
  - Retried browser smoke successfully: HUD visible, devtools snapshot present,
    canvas center pixel nonblank, and no page errors.

## Blockers

- No active blocker. Browser automation required a one-time Playwright Chromium
  download before the smoke check could run.
