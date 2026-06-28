# Puzzle Template

Planned thin template for grids, push blocks, switches, doors, undo/reset, and
deterministic state diffing.

## Generate

```bash
forge generate component --name grid-position --out src/game/generated
forge generate prefab --name push-block --out src/game/generated
forge generate system --name puzzle-rules --out src/game/generated
forge generate eval --name puzzle-solution --out src/game/generated
```

## Extension Points

- Add grid-position, pushable, switch, door, goal, and undo-stack components.
- Add systems that convert action input into one discrete move per accepted
  frame.
- Store puzzle state in serializable resources so undo/reset and snapshot diffing
  are cheap.
- Add eval checks for solved state, move count, blocked invalid moves, and stable
  replay digests.

## Determinism Notes

Prefer integer grid coordinates and explicit turn counters over continuous
motion for rules-critical state.
