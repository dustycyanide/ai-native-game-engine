# CODX-8: Add CLI Generators, Templates, And Generated Docs

## Ticket

- Linear: https://linear.app/michaelp-personal/issue/CODX-8/add-cli-generators-templates-and-generated-docs
- Branch: `codx-8-add-cli-generators-templates-and-generated-docs`
- Parent orchestrator: current Codex thread
- Started: 2026-06-28

## Scope

Make the scaffold agent-friendly with code generation, templates, and generated
capability/index docs.

Included:

- `forge` CLI command dispatch for generator and docs commands.
- Generators for components, systems, prefabs, scenes, evals, and placeholder
  assets.
- Top-down template and useful stubs for platformer, arena, puzzle, card, and
  simple3d.
- Generated `ENGINE_CAPABILITIES.md`, component/system/prefab JSON indexes, and
  API reference skeleton that reflect the current engine sample.

Out of scope:

- New gameplay mechanics beyond template/generated examples.
- New browser harness semantics beyond existing CODX-7 commands.
- Deployment and production packaging.
- Full visual editor.

## Acceptance

- CLI commands write consistent files.
- Generated docs/indexes reflect the current engine sample.
- Template folders include README/extension points.
- `npm run typecheck` passes.
- `npm run test` passes.
- `npm run build` passes.
- `npm run eval` passes.

## Orchestrator Notes

- `CODX-4` through `CODX-7` delivered the scaffold, runtime, arena, and harness.
- Keep generators conservative and predictable. Prefer files that import
  existing engine primitives rather than inventing one-off APIs.
- Use deterministic output ordering so generated docs and files are stable.

## Worker Updates

- Implemented deterministic `forge generate` dispatch for `component`,
  `system`, `prefab`, `scene`, `eval`, and `assets`.
- Defaulted non-asset generators to `src/game/generated` so omitted `--out`
  still writes into the typechecked game source tree. Placeholder assets keep
  their `generated/assets` default.
- Added generated-doc helpers and wired `forge docs` to regenerate:
  `docs/ENGINE_CAPABILITIES.md`, `docs/API_REFERENCE.generated.md`,
  `docs/COMPONENTS.generated.json`, `docs/SYSTEMS.generated.json`, and
  `docs/PREFABS.generated.json`.
- Improved all template READMEs with generator examples, extension points, and
  determinism notes.
- Added focused tests in `tests/generation.test.ts` for generator output,
  placeholder asset generation, and docs/index regeneration.

## Command Validation

- `npm run docs` regenerated the committed docs/index files.
- `npm run forge -- docs --out /tmp/game-forge-codx8-docs` wrote all five docs
  to a requested output directory.
- `npm run forge -- generate component --name SmokeComponent --out /tmp/game-forge-codx8-component`
  wrote a component file.
- `npm run forge -- generate system --name SmokeSystem --out /tmp/game-forge-codx8-system`
  wrote a system file.
- `npm run forge -- generate prefab --name SmokePrefab --out /tmp/game-forge-codx8-prefab`
  wrote a prefab file.
- `npm run forge -- generate scene --name SmokeScene --out /tmp/game-forge-codx8-scene`
  wrote a scene file.
- `npm run forge -- generate eval --name SmokeEval --out /tmp/game-forge-codx8-eval`
  wrote an eval file.
- `npm run forge -- generate assets --out /tmp/game-forge-codx8-assets`
  wrote a placeholder asset manifest and SVGs.

## Checks

- `npm run typecheck`: pass.
- `npx vitest run tests/generation.test.ts`: pass, 5 tests.
- `npm run test`: pass, 20 tests.
- `npm run build`: pass; Vite reported the existing large chunk warning.
- `npm run eval`: pass.
- `npm run docs`: pass; generated docs were unchanged.

## Review

- Initial review found one low issue: omitted `--out` for code generators wrote
  to root `generated/`, outside the normal `tsconfig` include.
- Follow-up commit `e85fa65` fixed the default output directory and updated
  help/tests.
- Delta review after the fix was clean.

## Blockers

- None for the narrowed CODX-8 slice.
