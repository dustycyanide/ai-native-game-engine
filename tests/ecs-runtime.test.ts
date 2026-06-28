import { describe, expect, it, vi } from "vitest";
import {
  createSeededRandom,
  createSystemScheduler,
  createWorld,
  defineComponent,
  defineSystem
} from "../src/engine";
import {
  EnemyIntent,
  createArenaDebugSnapshot,
  Position,
  sampleArenaScene,
  Velocity
} from "../src/game/sampleScene";

describe("ECS world", () => {
  it("spawns, updates, queries, tags, and destroys serializable entities", () => {
    const TestPosition = defineComponent<{ x: number; y: number }>("testPosition");
    const TestVelocity = defineComponent<{ x: number; y: number }>("testVelocity");
    const world = createWorld({ seed: 42 });

    const player = world.spawn({
      name: "Player",
      tags: ["player", "actor"],
      components: {
        [TestPosition.name]: { x: 1, y: 2 }
      }
    });

    world.set(player, TestVelocity, { x: 3, y: 4 });

    expect(world.get(player, TestPosition)).toEqual({ x: 1, y: 2 });
    expect(world.findTagged("player")).toEqual([player]);
    expect(world.query([TestPosition, TestVelocity]).map((entity) => entity.id)).toEqual([
      player
    ]);

    const clonedPosition = world.get(player, TestPosition);

    if (clonedPosition !== undefined) {
      clonedPosition.x = 99;
    }

    expect(world.get(player, TestPosition)).toEqual({ x: 1, y: 2 });
    expect(world.destroy(player)).toBe(true);
    expect(world.exists(player)).toBe(false);
    expect(world.query([TestPosition])).toEqual([]);
  });

  it("serializes and loads entities plus deterministic runtime resources", () => {
    const Counter = defineComponent<{ value: number }>("counter");
    const world = createWorld({ seed: "snapshot", fixedDeltaMs: 10 });
    const entity = world.spawn({
      tags: ["counter"],
      components: {
        [Counter.name]: { value: 1 }
      }
    });

    world.set(entity, Counter, { value: 2 });
    world.resources.set("score", { value: 10 });
    world.events.emit("custom.event", { ok: true });
    world.debug.log("Snapshot ready", { entity });
    world.random.next();
    world.beginFrame();

    const snapshot = world.serialize();
    const loaded = createWorld({ seed: 999 });

    loaded.load(snapshot);

    expect(loaded.serialize()).toEqual(snapshot);
    expect(loaded.random.next()).toBe(world.random.next());
    expect(loaded.spawn()).toBe(snapshot.nextEntityId);
  });

  it("returns bounded debug tails without exposing stored entries", () => {
    const world = createWorld();

    for (let index = 1; index <= 10; index += 1) {
      world.debug.log(`log ${index}`, { index });
      world.debug.warn(`warn ${index}`, { index });
    }

    const logs = world.debug.recentLogs(2);
    const warnings = world.debug.recentWarnings(3);

    expect(logs.map((entry) => entry.message)).toEqual(["log 9", "log 10"]);
    expect(warnings.map((entry) => entry.message)).toEqual([
      "warn 8",
      "warn 9",
      "warn 10"
    ]);
    expect(world.debug.recentLogs(0)).toEqual([]);

    const data = logs[0]?.data;

    if (data) {
      data.index = 99;
    }

    expect(world.debug.recentLogs(2)[0]?.data).toEqual({ index: 9 });
  });
});

describe("System scheduler", () => {
  it("runs systems by phase and order with deterministic update context", () => {
    const Counter = defineComponent<{ value: number }>("scheduledCounter");
    const world = createWorld({ seed: 5, fixedDeltaMs: 10 });
    const entity = world.spawn({
      components: {
        [Counter.name]: { value: 0 }
      }
    });
    const order: string[] = [];
    const scheduler = createSystemScheduler([
      defineSystem({
        id: "gameplay.late",
        phase: "gameplay",
        order: 10,
        update: ({ world: updateWorld, events }) => {
          const counter = updateWorld.get(entity, Counter);

          if (counter !== undefined) {
            updateWorld.set(entity, Counter, { value: counter.value + 1 });
          }

          events.emit("counter.updated", { entity });
          order.push("gameplay.late");
        }
      }),
      defineSystem({
        id: "pre.early",
        phase: "preUpdate",
        update: ({ frame, deltaMs, debug }) => {
          expect(frame).toBe(1);
          expect(deltaMs).toBe(10);
          debug.log("pre update ran");
          order.push("pre.early");
        }
      }),
      defineSystem({
        id: "ai.first",
        phase: "ai",
        order: -1,
        update: ({ phase }) => {
          expect(phase).toBe("ai");
          order.push("ai.first");
        }
      })
    ]);

    scheduler.step(world);

    expect(order).toEqual(["pre.early", "ai.first", "gameplay.late"]);
    expect(world.get(entity, Counter)).toEqual({ value: 1 });
    expect(world.time.snapshot()).toMatchObject({ frame: 1, elapsedMs: 10 });
    expect(world.events.ofType("counter.updated")).toHaveLength(1);
    expect(world.debug.metric("scheduler.frames")).toBe(1);
    expect(world.debug.metric("scheduler.systemsRun")).toBe(3);
  });
});

describe("Seeded random", () => {
  it("produces repeatable sequences and resumable snapshots", () => {
    const first = createSeededRandom("arena");
    const second = createSeededRandom("arena");
    const different = createSeededRandom("other-arena");

    const firstSequence = [
      first.next(),
      first.int(1, 6),
      first.range(-1, 1),
      first.chance(0.5)
    ];
    const secondSequence = [
      second.next(),
      second.int(1, 6),
      second.range(-1, 1),
      second.chance(0.5)
    ];
    const differentSequence = [
      different.next(),
      different.int(1, 6),
      different.range(-1, 1),
      different.chance(0.5)
    ];

    expect(firstSequence).toEqual(secondSequence);
    expect(firstSequence).not.toEqual(differentSequence);

    const snapshot = first.snapshot();
    const resumed = createSeededRandom(1);
    resumed.load(snapshot);

    expect(resumed.next()).toBe(first.next());
    expect(resumed.next()).toBe(first.next());
  });
});

describe("Scene and prefab helpers", () => {
  it("loads the sample arena scene and keeps scheduled simulation deterministic", () => {
    const firstWorld = createWorld();
    const secondWorld = createWorld();
    const firstLoad = sampleArenaScene.load(firstWorld, { seed: 123 });
    const secondLoad = sampleArenaScene.load(secondWorld, { seed: 123 });

    expect(firstLoad.sceneId).toBe("arena_01");
    expect(firstLoad.spawned).toHaveLength(9);
    expect(firstWorld.findTagged("player")).toHaveLength(1);
    expect(firstWorld.findTagged("enemy")).toHaveLength(3);
    expect(firstWorld.findTagged("wall")).toHaveLength(4);
    expect(firstWorld.resources.get("sample.objective")).toEqual({
      kind: "survive",
      enemyCount: 3
    });

    const firstScheduler = createSystemScheduler(firstLoad.systems);
    const secondScheduler = createSystemScheduler(secondLoad.systems);

    for (let frame = 0; frame < 3; frame += 1) {
      firstScheduler.step(firstWorld);
      secondScheduler.step(secondWorld);
    }

    expect(firstWorld.serialize()).toEqual(secondWorld.serialize());
    expect(firstWorld.query([Position, Velocity, EnemyIntent])).toHaveLength(3);
  });

  it("keeps default arena debug snapshots bounded for repeated polling", () => {
    const world = createWorld();
    const load = sampleArenaScene.load(world, { seed: 123 });
    const scheduler = createSystemScheduler(load.systems);

    for (let frame = 0; frame < 600; frame += 1) {
      scheduler.step(world);
    }

    const logsSpy = vi.spyOn(world.debug, "logs").mockImplementation(() => {
      throw new Error("full log history should not be cloned for default snapshots");
    });
    const warningsSpy = vi.spyOn(world.debug, "warnings").mockImplementation(() => {
      throw new Error("full warning history should not be cloned for default snapshots");
    });
    const snapshot = createArenaDebugSnapshot(world, "running");
    const serialized = JSON.stringify(snapshot);

    expect(logsSpy).not.toHaveBeenCalled();
    expect(warningsSpy).not.toHaveBeenCalled();
    expect("world" in snapshot).toBe(false);
    expect(serialized.length).toBeLessThan(40_000);
    expect(snapshot).toMatchObject({
      status: "running",
      scene: "arena_01",
      seed: 123,
      frame: 600
    });
    expect(snapshot.arena.enemies.length).toBeGreaterThan(0);
  });
});
