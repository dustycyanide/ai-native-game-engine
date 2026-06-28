# Simple 3D Template

Planned thin template for perspective camera, capsule controller, ground checks,
interactable objects, and basic lighting.

## Generate

```bash
forge generate component --name transform3d --out src/game/generated
forge generate prefab --name interactable --out src/game/generated
forge generate system --name camera-rig --out src/game/generated
forge generate eval --name simple3d-smoke --out src/game/generated
```

## Extension Points

- Add transform, camera target, capsule controller, interactable, and light
  components.
- Keep Three.js-specific objects behind renderer adapter code; gameplay systems
  should operate on serializable component data.
- Add systems for controller movement, ground checks, camera follow, interaction,
  and debug metrics.
- Add eval checks for loaded scene, camera framing, interaction count, and
  bounded snapshots.

## Determinism Notes

Use fixed-step controller movement and deterministic interaction rules. Do not
store raw renderer objects in ECS snapshots.
