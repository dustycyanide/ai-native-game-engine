# Card Template

Planned thin template for decks, hands, turns, drag/drop, effects, and evals
that inspect legal moves.

## Generate

```bash
forge generate component --name card-view --out src/game/generated
forge generate prefab --name card --out src/game/generated
forge generate system --name turn-rules --out src/game/generated
forge generate eval --name legal-moves --out src/game/generated
```

## Extension Points

- Model deck, discard, hand, board, mana/action points, and turn state as
  serializable resources or components.
- Add prefabs for cards and board slots, with render data separate from rules
  state.
- Add systems for draw, play, target validation, effect resolution, and turn
  advancement.
- Add eval checks for deterministic shuffles, legal move generation, and replayed
  scripted turns.

## Determinism Notes

Shuffle only through the seeded random resource and persist enough state to
resume or compare turn snapshots exactly.
