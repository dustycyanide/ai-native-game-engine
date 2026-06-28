# Platformer Template

Planned thin template for gravity, jumps, coyote time, one-way platforms, coins,
moving platforms, and level exits.

## Generate

```bash
forge generate component --name platformer-controller --out src/game/generated
forge generate prefab --name coin --out src/game/generated
forge generate system --name gravity --out src/game/generated
forge generate eval --name platformer-route --out src/game/generated
```

## Extension Points

- Add controller data for gravity, jump impulse, coyote frames, and grounded
  state.
- Add prefabs for platforms, coins, hazards, checkpoints, and exits.
- Add systems for gravity, horizontal control, collision resolution, collection,
  and level completion.
- Add debug metrics for grounded state, collected coins, active checkpoint, and
  exit reachability.

## Determinism Notes

Keep collision and jump state frame-based. Evals should replay fixed input
scripts and compare snapshots at route checkpoints.
