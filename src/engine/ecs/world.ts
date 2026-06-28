import {
  DebugState,
  DeterministicClock,
  EventBus,
  SeededRandom,
  cloneSerializable,
  cloneSerializableObject,
  type DebugSnapshot,
  type EventBusSnapshot,
  type RandomSeed,
  type RandomSnapshot,
  type SerializableRecord,
  type SerializableValue,
  type TimeSnapshot
} from "../core";
import {
  componentName,
  type ComponentData,
  type ComponentKey
} from "./component";
import type { UpdateContext } from "./context";

export type EntityId = number;

export type EntityDefinition = {
  id?: EntityId;
  name?: string;
  tags?: readonly string[];
  components?: Readonly<Record<string, ComponentData>>;
};

export type EntitySnapshot = {
  id: EntityId;
  name?: string;
  tags: string[];
  components: Record<string, SerializableRecord>;
};

export type WorldSnapshot = {
  version: 1;
  nextEntityId: number;
  entities: EntitySnapshot[];
  runtime: {
    time: TimeSnapshot;
    random: RandomSnapshot;
    events: EventBusSnapshot;
    debug: DebugSnapshot;
    resources: Record<string, SerializableValue>;
  };
};

export type WorldOptions = {
  seed?: RandomSeed;
  fixedDeltaMs?: number;
};

export type EntityView = {
  readonly id: EntityId;
  readonly name?: string;
  readonly tags: readonly string[];
  readonly components: Readonly<Record<string, SerializableRecord>>;
  get: <TData extends ComponentData>(
    component: ComponentKey<TData>
  ) => TData | undefined;
  has: (component: ComponentKey) => boolean;
};

type StoredEntity = {
  id: EntityId;
  name?: string;
  tags: Set<string>;
  components: Map<string, SerializableRecord>;
};

export class ResourceStore {
  private values = new Map<string, SerializableValue>();

  set<TValue extends SerializableValue>(name: string, value: TValue): void {
    assertNamedResource(name);
    this.values.set(name, cloneSerializable(value));
  }

  get<TValue extends SerializableValue>(name: string): TValue | undefined {
    const value = this.values.get(name);
    return value === undefined ? undefined : (cloneSerializable(value) as TValue);
  }

  has(name: string): boolean {
    return this.values.has(name);
  }

  delete(name: string): boolean {
    return this.values.delete(name);
  }

  clear(): void {
    this.values.clear();
  }

  serialize(): Record<string, SerializableValue> {
    const output: Record<string, SerializableValue> = {};

    for (const key of [...this.values.keys()].sort()) {
      output[key] = cloneSerializable(this.values.get(key) as SerializableValue);
    }

    return output;
  }

  load(resources: Record<string, SerializableValue>): void {
    this.values.clear();

    for (const key of Object.keys(resources).sort()) {
      this.set(key, resources[key] as SerializableValue);
    }
  }
}

export class World {
  readonly random: SeededRandom;
  readonly time: DeterministicClock;
  readonly events = new EventBus();
  readonly debug = new DebugState();
  readonly resources = new ResourceStore();

  private entities = new Map<EntityId, StoredEntity>();
  private nextEntityIdValue = 1;

  constructor(options: WorldOptions = {}) {
    this.random = new SeededRandom(options.seed ?? 1);
    this.time = new DeterministicClock(options.fixedDeltaMs);
  }

  get entityCount(): number {
    return this.entities.size;
  }

  get nextEntityId(): number {
    return this.nextEntityIdValue;
  }

  spawn(definition: EntityDefinition = {}): EntityId {
    const id = definition.id ?? this.nextEntityIdValue;

    if (!Number.isInteger(id) || id <= 0) {
      throw new Error("Entity id must be a positive integer.");
    }

    if (this.entities.has(id)) {
      throw new Error(`Entity ${id} already exists.`);
    }

    this.nextEntityIdValue = Math.max(this.nextEntityIdValue, id + 1);

    const entity: StoredEntity = {
      id,
      tags: new Set(definition.tags ?? []),
      components: new Map()
    };

    if (definition.name !== undefined) {
      entity.name = definition.name;
    }

    for (const [name, data] of Object.entries(definition.components ?? {})) {
      entity.components.set(name, cloneComponent(data));
    }

    this.entities.set(id, entity);
    this.events.emit("entity.spawned", { id });
    this.debug.incrementMetric("world.entities.spawned");

    return id;
  }

  destroy(entityId: EntityId): boolean {
    const deleted = this.entities.delete(entityId);

    if (deleted) {
      this.events.emit("entity.destroyed", { id: entityId });
      this.debug.incrementMetric("world.entities.destroyed");
    }

    return deleted;
  }

  exists(entityId: EntityId): boolean {
    return this.entities.has(entityId);
  }

  get<TData extends ComponentData>(
    entityId: EntityId,
    component: ComponentKey<TData>
  ): TData | undefined {
    const stored = this.entities.get(entityId);
    const data = stored?.components.get(componentName(component));
    return data === undefined ? undefined : (cloneSerializableObject(data) as TData);
  }

  set<TData extends ComponentData>(
    entityId: EntityId,
    component: ComponentKey<TData>,
    data: TData
  ): void {
    const stored = this.requireEntity(entityId);
    const name = componentName(component);
    stored.components.set(name, cloneComponent(data));
    this.events.emit("component.set", { entityId, component: name });
  }

  remove(entityId: EntityId, component: ComponentKey): boolean {
    const stored = this.requireEntity(entityId);
    const name = componentName(component);
    const deleted = stored.components.delete(name);

    if (deleted) {
      this.events.emit("component.removed", { entityId, component: name });
    }

    return deleted;
  }

  has(entityId: EntityId, component: ComponentKey): boolean {
    return (
      this.entities.get(entityId)?.components.has(componentName(component)) ?? false
    );
  }

  addTag(entityId: EntityId, tag: string): void {
    assertTag(tag);
    this.requireEntity(entityId).tags.add(tag);
  }

  removeTag(entityId: EntityId, tag: string): boolean {
    return this.requireEntity(entityId).tags.delete(tag);
  }

  findTagged(tag: string): EntityId[] {
    assertTag(tag);

    return [...this.entities.values()]
      .filter((entity) => entity.tags.has(tag))
      .map((entity) => entity.id)
      .sort((left, right) => left - right);
  }

  query(components: readonly ComponentKey[]): EntityView[] {
    const names = components.map(componentName);

    return [...this.entities.values()]
      .filter((entity) => names.every((name) => entity.components.has(name)))
      .sort((left, right) => left.id - right.id)
      .map((entity) => this.createView(entity));
  }

  all(): EntityView[] {
    return [...this.entities.values()]
      .sort((left, right) => left.id - right.id)
      .map((entity) => this.createView(entity));
  }

  beginFrame(deltaMs?: number): UpdateContext {
    const time = this.time.advance(deltaMs);
    this.events.setFrame(time.frame);
    this.debug.setFrame(time.frame);

    return {
      world: this,
      frame: time.frame,
      delta: time.deltaMs / 1000,
      deltaMs: time.deltaMs,
      time,
      random: this.random,
      events: this.events,
      debug: this.debug,
      phase: "preUpdate"
    };
  }

  clear(): void {
    this.entities.clear();
    this.nextEntityIdValue = 1;
  }

  reset(options: WorldOptions = {}): void {
    this.clear();
    this.random.reset(options.seed ?? this.random.seed);
    this.time.reset(options.fixedDeltaMs ?? this.time.fixedDeltaMs);
    this.events.reset();
    this.debug.reset();
    this.resources.clear();
  }

  serialize(): WorldSnapshot {
    return {
      version: 1,
      nextEntityId: this.nextEntityIdValue,
      entities: [...this.entities.values()]
        .sort((left, right) => left.id - right.id)
        .map((entity) => serializeEntity(entity)),
      runtime: {
        time: this.time.snapshot(),
        random: this.random.snapshot(),
        events: this.events.snapshot(),
        debug: this.debug.snapshot(),
        resources: this.resources.serialize()
      }
    };
  }

  load(snapshot: WorldSnapshot): void {
    if (snapshot.version !== 1) {
      throw new Error(`Unsupported world snapshot version ${snapshot.version}.`);
    }

    if (!Number.isInteger(snapshot.nextEntityId) || snapshot.nextEntityId < 1) {
      throw new Error("World snapshot nextEntityId must be a positive integer.");
    }

    this.entities.clear();
    this.nextEntityIdValue = snapshot.nextEntityId;

    for (const entitySnapshot of snapshot.entities) {
      const entity: StoredEntity = {
        id: entitySnapshot.id,
        tags: new Set(entitySnapshot.tags),
        components: new Map()
      };

      if (entitySnapshot.name !== undefined) {
        entity.name = entitySnapshot.name;
      }

      for (const [name, data] of Object.entries(entitySnapshot.components)) {
        entity.components.set(name, cloneComponent(data));
      }

      this.entities.set(entity.id, entity);
    }

    this.time.load(snapshot.runtime.time);
    this.random.load(snapshot.runtime.random);
    this.events.load(snapshot.runtime.events);
    this.debug.load(snapshot.runtime.debug);
    this.resources.load(snapshot.runtime.resources);
  }

  private requireEntity(entityId: EntityId): StoredEntity {
    const entity = this.entities.get(entityId);

    if (entity === undefined) {
      throw new Error(`Entity ${entityId} does not exist.`);
    }

    return entity;
  }

  private createView(entity: StoredEntity): EntityView {
    return {
      id: entity.id,
      name: entity.name,
      tags: [...entity.tags].sort(),
      components: cloneComponents(entity.components),
      get: <TData extends ComponentData>(component: ComponentKey<TData>) =>
        this.get(entity.id, component),
      has: (component: ComponentKey) => this.has(entity.id, component)
    };
  }
}

export function createWorld(options: WorldOptions = {}): World {
  return new World(options);
}

function serializeEntity(entity: StoredEntity): EntitySnapshot {
  const snapshot: EntitySnapshot = {
    id: entity.id,
    tags: [...entity.tags].sort(),
    components: cloneComponents(entity.components)
  };

  if (entity.name !== undefined) {
    snapshot.name = entity.name;
  }

  return snapshot;
}

function cloneComponents(
  components: Map<string, SerializableRecord>
): Record<string, SerializableRecord> {
  const output: Record<string, SerializableRecord> = {};

  for (const key of [...components.keys()].sort()) {
    output[key] = cloneSerializableObject(
      components.get(key) as SerializableRecord
    ) as SerializableRecord;
  }

  return output;
}

function cloneComponent(data: object): SerializableRecord {
  return cloneSerializableObject(data) as SerializableRecord;
}

function assertTag(tag: string): void {
  if (tag.trim().length === 0) {
    throw new Error("Tag is required.");
  }
}

function assertNamedResource(name: string): void {
  if (name.trim().length === 0) {
    throw new Error("Resource name is required.");
  }
}
