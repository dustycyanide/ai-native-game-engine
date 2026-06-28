export const DEFAULT_FIXED_DELTA_MS = 1000 / 60;

export type TimeSnapshot = {
  frame: number;
  elapsedMs: number;
  deltaMs: number;
  fixedDeltaMs: number;
  scale: number;
};

export class DeterministicClock {
  private frameValue = 0;
  private elapsedMsValue = 0;
  private deltaMsValue: number;
  private fixedDeltaMsValue: number;
  private scaleValue = 1;

  constructor(fixedDeltaMs = DEFAULT_FIXED_DELTA_MS) {
    assertPositiveFinite(fixedDeltaMs, "fixedDeltaMs");
    this.fixedDeltaMsValue = fixedDeltaMs;
    this.deltaMsValue = fixedDeltaMs;
  }

  get frame(): number {
    return this.frameValue;
  }

  get elapsedMs(): number {
    return this.elapsedMsValue;
  }

  get deltaMs(): number {
    return this.deltaMsValue;
  }

  get deltaSeconds(): number {
    return this.deltaMsValue / 1000;
  }

  get fixedDeltaMs(): number {
    return this.fixedDeltaMsValue;
  }

  get scale(): number {
    return this.scaleValue;
  }

  setScale(scale: number): void {
    assertPositiveFinite(scale, "scale");
    this.scaleValue = scale;
  }

  advance(deltaMs = this.fixedDeltaMsValue): TimeSnapshot {
    assertPositiveFinite(deltaMs, "deltaMs");

    const scaledDeltaMs = deltaMs * this.scaleValue;
    this.frameValue += 1;
    this.deltaMsValue = scaledDeltaMs;
    this.elapsedMsValue += scaledDeltaMs;

    return this.snapshot();
  }

  reset(fixedDeltaMs = this.fixedDeltaMsValue): void {
    assertPositiveFinite(fixedDeltaMs, "fixedDeltaMs");
    this.frameValue = 0;
    this.elapsedMsValue = 0;
    this.fixedDeltaMsValue = fixedDeltaMs;
    this.deltaMsValue = fixedDeltaMs;
    this.scaleValue = 1;
  }

  snapshot(): TimeSnapshot {
    return {
      frame: this.frameValue,
      elapsedMs: this.elapsedMsValue,
      deltaMs: this.deltaMsValue,
      fixedDeltaMs: this.fixedDeltaMsValue,
      scale: this.scaleValue
    };
  }

  load(snapshot: TimeSnapshot): void {
    if (!Number.isInteger(snapshot.frame) || snapshot.frame < 0) {
      throw new Error("Time snapshot frame must be a non-negative integer.");
    }

    assertNonNegativeFinite(snapshot.elapsedMs, "elapsedMs");
    assertPositiveFinite(snapshot.deltaMs, "deltaMs");
    assertPositiveFinite(snapshot.fixedDeltaMs, "fixedDeltaMs");
    assertPositiveFinite(snapshot.scale, "scale");

    this.frameValue = snapshot.frame;
    this.elapsedMsValue = snapshot.elapsedMs;
    this.deltaMsValue = snapshot.deltaMs;
    this.fixedDeltaMsValue = snapshot.fixedDeltaMs;
    this.scaleValue = snapshot.scale;
  }
}

function assertPositiveFinite(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be a positive finite number.`);
  }
}

function assertNonNegativeFinite(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error(`${label} must be a non-negative finite number.`);
  }
}
