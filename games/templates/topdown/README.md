# Top-Down Template

Playable first: player movement, camera follow, walls, enemy chase, projectiles,
health, score, and a smoke eval.

## Generate

```bash
forge generate scene --name topdown-level --out src/game/generated
forge generate prefab --name pickup --out src/game/generated
forge generate system --name objective-tracker --out src/game/generated
forge generate eval --name topdown-smoke --out src/game/generated
```

## Extension Points

- Add arena-compatible prefabs for pickups, hazards, doors, goals, and NPCs.
- Add gameplay systems in the `gameplay` phase for objectives, timers, scoring,
  and combat variants.
- Add `postUpdate` debug metrics for player health, objective state, and active
  interactables so `forge inspect` and evals can judge progress.
- Add scripted input segments that cover movement, firing, interaction, and win
  or lose conditions.

## Determinism Notes

Use the engine random resource from update/prefab contexts for placement and
spawn timing. Do not use `Math.random` in gameplay systems.
