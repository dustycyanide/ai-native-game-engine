# Game Forge

Project-specific instructions for this implementation attempt.

## Required Reading

- `/root/projects/AGENTS.md`
- `/root/projects/new-project-intake.md`
- `/root/projects/project-setup/README.md`
- `/root/projects/source-briefs/game-forge-agent-native-browser-game-engine.md`
- This project's `README.md`
- `docs/ENGINE_CAPABILITIES.md` once generated or updated.

## Source Brief

Use
`/root/projects/source-briefs/game-forge-agent-native-browser-game-engine.md` as
the source of truth. Keep the brief reusable; put project-specific research,
planning, QA, and implementation notes in this folder.

## Engineering Rules

- Prefer engine primitives before custom one-off game code.
- Gameplay systems must be deterministic.
- Do not use `Math.random` in gameplay code. Use the seeded random utilities
  from the engine context.
- Expose new runtime state through debug metrics, snapshots, or devtools when it
  helps an agent evaluate behavior.
- Keep Three.js behind the renderer adapter unless the task explicitly changes
  renderer internals.
- Code generation should update the relevant generated JSON/docs where
  possible.

## Required Checks

Run these before handing off implementation work:

```bash
npm run typecheck
npm run test
npm run eval
npm run build
```

For UI/runtime changes, also launch the app and capture or inspect a browser
screenshot.
