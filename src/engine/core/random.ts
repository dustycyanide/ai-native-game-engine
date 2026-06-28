export type RandomSeed = number | string;

export type RandomSnapshot = {
  seed: number;
  state: number;
  calls: number;
};

const UINT32_RANGE = 0x100000000;

export class SeededRandom {
  private seedValue: number;
  private stateValue: number;
  private callsValue = 0;

  constructor(seed: RandomSeed = 1) {
    this.seedValue = normalizeSeed(seed);
    this.stateValue = this.seedValue;
  }

  get seed(): number {
    return this.seedValue;
  }

  get state(): number {
    return this.stateValue;
  }

  get calls(): number {
    return this.callsValue;
  }

  next(): number {
    this.stateValue = (this.stateValue + 0x6d2b79f5) >>> 0;

    let value = this.stateValue;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    this.callsValue += 1;

    return ((value ^ (value >>> 14)) >>> 0) / UINT32_RANGE;
  }

  range(min: number, max: number): number {
    assertFiniteNumber(min, "min");
    assertFiniteNumber(max, "max");

    if (max < min) {
      throw new Error("max must be greater than or equal to min.");
    }

    return min + this.next() * (max - min);
  }

  int(min: number, maxInclusive: number): number {
    if (!Number.isInteger(min) || !Number.isInteger(maxInclusive)) {
      throw new Error("int bounds must be integers.");
    }

    if (maxInclusive < min) {
      throw new Error("maxInclusive must be greater than or equal to min.");
    }

    return min + Math.floor(this.next() * (maxInclusive - min + 1));
  }

  chance(probability: number): boolean {
    assertFiniteNumber(probability, "probability");

    if (probability < 0 || probability > 1) {
      throw new Error("probability must be between 0 and 1.");
    }

    return this.next() < probability;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) {
      throw new Error("Cannot pick from an empty collection.");
    }

    return items[this.int(0, items.length - 1)] as T;
  }

  reset(seed: RandomSeed = this.seedValue): void {
    this.seedValue = normalizeSeed(seed);
    this.stateValue = this.seedValue;
    this.callsValue = 0;
  }

  snapshot(): RandomSnapshot {
    return {
      seed: this.seedValue,
      state: this.stateValue,
      calls: this.callsValue
    };
  }

  load(snapshot: RandomSnapshot): void {
    this.seedValue = normalizeSeed(snapshot.seed);
    this.stateValue = normalizeUint32(snapshot.state, "state");

    if (!Number.isInteger(snapshot.calls) || snapshot.calls < 0) {
      throw new Error("Random snapshot calls must be a non-negative integer.");
    }

    this.callsValue = snapshot.calls;
  }
}

export function createSeededRandom(seed: RandomSeed = 1): SeededRandom {
  return new SeededRandom(seed);
}

export function normalizeSeed(seed: RandomSeed): number {
  if (typeof seed === "string") {
    return hashSeedString(seed);
  }

  return normalizeUint32(seed, "seed");
}

function hashSeedString(seed: string): number {
  let hash = 0x811c9dc5;

  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }

  return hash >>> 0;
}

function normalizeUint32(value: number, label: string): number {
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    throw new Error(`${label} must be a finite integer.`);
  }

  return value >>> 0;
}

function assertFiniteNumber(value: number, label: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(`${label} must be a finite number.`);
  }
}
