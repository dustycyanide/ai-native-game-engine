# Arena Template

Arena games add wave spawners, enemy variants, upgrades, score, timers, and
juice effects on top of the top-down movement slice.

## Generate

```bash
forge generate prefab --name elite-enemy --out src/game/generated
forge generate system --name wave-director --out src/game/generated
forge generate component --name upgrade-state --out src/game/generated
forge generate eval --name arena-survival --out src/game/generated
```

## Extension Points

- Add enemy prefabs with distinct speed, health, contact damage, and score value.
- Add a wave director system that reads arena state and writes debug metrics for
  wave number, remaining enemies, and next spawn frame.
- Add upgrade or pickup components as plain serializable data.
- Add eval checks for survival duration, kill count, projectile hits, and bounded
  snapshot size.

## Determinism Notes

Enemy placement, upgrade selection, and wave timing should use the seeded random
resource exposed by world/prefab/system contexts.
