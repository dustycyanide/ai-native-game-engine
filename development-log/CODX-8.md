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

- Pending worker handoff.
