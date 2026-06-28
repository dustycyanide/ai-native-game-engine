import {
  cloneSerializable,
  type SerializableRecord
} from "./serializable";

export type DebugEntry = {
  level: "log" | "warn";
  message: string;
  frame: number;
  sequence: number;
  data?: SerializableRecord;
};

export type DebugSnapshot = {
  frame: number;
  nextSequence: number;
  metrics: Record<string, number>;
  logs: DebugEntry[];
  warnings: DebugEntry[];
};

export class DebugState {
  private frameValue = 0;
  private nextSequenceValue = 1;
  private metricsValue = new Map<string, number>();
  private logsValue: DebugEntry[] = [];
  private warningsValue: DebugEntry[] = [];

  setFrame(frame: number): void {
    if (!Number.isInteger(frame) || frame < 0) {
      throw new Error("Debug frame must be a non-negative integer.");
    }

    this.frameValue = frame;
  }

  setMetric(name: string, value: number): void {
    assertMetricName(name);

    if (!Number.isFinite(value)) {
      throw new Error("Metric value must be finite.");
    }

    this.metricsValue.set(name, value);
  }

  incrementMetric(name: string, amount = 1): number {
    assertMetricName(name);

    if (!Number.isFinite(amount)) {
      throw new Error("Metric increment must be finite.");
    }

    const value = (this.metricsValue.get(name) ?? 0) + amount;
    this.metricsValue.set(name, value);
    return value;
  }

  metric(name: string): number | undefined {
    return this.metricsValue.get(name);
  }

  metrics(): Record<string, number> {
    const output: Record<string, number> = {};

    for (const key of [...this.metricsValue.keys()].sort()) {
      output[key] = this.metricsValue.get(key) as number;
    }

    return output;
  }

  log(message: string, data?: SerializableRecord): DebugEntry {
    const entry = this.createEntry("log", message, data);
    this.logsValue.push(entry);
    return cloneDebugEntry(entry);
  }

  warn(message: string, data?: SerializableRecord): DebugEntry {
    const entry = this.createEntry("warn", message, data);
    this.warningsValue.push(entry);
    return cloneDebugEntry(entry);
  }

  logs(): DebugEntry[] {
    return this.logsValue.map(cloneDebugEntry);
  }

  warnings(): DebugEntry[] {
    return this.warningsValue.map(cloneDebugEntry);
  }

  recentLogs(limit: number): DebugEntry[] {
    assertTailLimit(limit);
    if (limit === 0) {
      return [];
    }

    return this.logsValue.slice(-limit).map(cloneDebugEntry);
  }

  recentWarnings(limit: number): DebugEntry[] {
    assertTailLimit(limit);
    if (limit === 0) {
      return [];
    }

    return this.warningsValue.slice(-limit).map(cloneDebugEntry);
  }

  entries(): DebugEntry[] {
    return [...this.logsValue, ...this.warningsValue]
      .sort((left, right) => left.sequence - right.sequence)
      .map(cloneDebugEntry);
  }

  clearEntries(): void {
    this.logsValue = [];
    this.warningsValue = [];
  }

  reset(): void {
    this.frameValue = 0;
    this.nextSequenceValue = 1;
    this.metricsValue.clear();
    this.clearEntries();
  }

  snapshot(): DebugSnapshot {
    return {
      frame: this.frameValue,
      nextSequence: this.nextSequenceValue,
      metrics: this.metrics(),
      logs: this.logs(),
      warnings: this.warnings()
    };
  }

  load(snapshot: DebugSnapshot): void {
    if (!Number.isInteger(snapshot.frame) || snapshot.frame < 0) {
      throw new Error("Debug snapshot frame must be a non-negative integer.");
    }

    if (!Number.isInteger(snapshot.nextSequence) || snapshot.nextSequence < 1) {
      throw new Error("Debug snapshot nextSequence must be a positive integer.");
    }

    this.frameValue = snapshot.frame;
    this.nextSequenceValue = snapshot.nextSequence;
    this.metricsValue = new Map(
      Object.entries(snapshot.metrics).map(([key, value]) => {
        if (!Number.isFinite(value)) {
          throw new Error(`Metric ${key} must be finite.`);
        }

        return [key, value];
      })
    );
    this.logsValue = snapshot.logs.map(cloneDebugEntry);
    this.warningsValue = snapshot.warnings.map(cloneDebugEntry);
  }

  private createEntry(
    level: "log" | "warn",
    message: string,
    data?: SerializableRecord
  ): DebugEntry {
    if (message.trim().length === 0) {
      throw new Error("Debug message is required.");
    }

    const entry: DebugEntry =
      data === undefined
        ? {
            level,
            message,
            frame: this.frameValue,
            sequence: this.nextSequenceValue
          }
        : {
            level,
            message,
            frame: this.frameValue,
            sequence: this.nextSequenceValue,
            data: cloneSerializable(data) as SerializableRecord
          };

    this.nextSequenceValue += 1;
    return entry;
  }
}

function cloneDebugEntry(entry: DebugEntry): DebugEntry {
  return entry.data === undefined
    ? {
        level: entry.level,
        message: entry.message,
        frame: entry.frame,
        sequence: entry.sequence
      }
    : {
        level: entry.level,
        message: entry.message,
        frame: entry.frame,
        sequence: entry.sequence,
        data: cloneSerializable(entry.data) as SerializableRecord
      };
}

function assertMetricName(name: string): void {
  if (name.trim().length === 0) {
    throw new Error("Metric name is required.");
  }
}

function assertTailLimit(limit: number): void {
  if (!Number.isInteger(limit) || limit < 0) {
    throw new Error("Debug tail limit must be a non-negative integer.");
  }
}
