# API Reference

Generated skeleton for the first Game Forge slice.

## World

- `world.spawn(definition)`
- `world.destroy(entity)`
- `world.get(entity, Component)`
- `world.set(entity, Component, value)`
- `world.query([ComponentA, ComponentB])`
- `world.findTagged(tag)`
- `world.serialize()`
- `world.load(snapshot)`

## Systems

- `defineSystem({ name, phase, query, update })`

Systems receive an update context containing `world`, `time`, `input`,
`random`, `events`, and `debug`.

## Scenes And Prefabs

- `defineScene(config)`
- `definePrefab(name, factory)`

Scenes register assets, entities, resources, and systems. Prefabs return plain
entity definitions.

## Harness

- `runArenaSimulation(options)`
- `runDeterministicReplay(options)`
- `runGameForgeEval(options)`
- `captureBrowserScreenshot(options)`
- `indexRepository(root)`
- `createPlaceholderAssetManifest()`
