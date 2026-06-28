export type SerializablePrimitive = string | number | boolean | null;
export type SerializableValue =
  | SerializablePrimitive
  | SerializableValue[]
  | { [key: string]: SerializableValue };
export type SerializableRecord = { [key: string]: SerializableValue };

export function cloneSerializable<T extends SerializableValue>(value: T): T {
  return cloneUnknownSerializable(value, "value") as T;
}

export function cloneSerializableObject<T extends object>(value: T): T {
  return cloneUnknownSerializable(value, "object") as T;
}

export function assertSerializableValue(
  value: unknown,
  label = "value"
): asserts value is SerializableValue {
  cloneUnknownSerializable(value, label);
}

function cloneUnknownSerializable(value: unknown, path: string): SerializableValue {
  if (value === null) {
    return null;
  }

  if (typeof value === "string" || typeof value === "boolean") {
    return value;
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      throw new Error(`${path} must be a finite number.`);
    }

    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item, index) =>
      cloneUnknownSerializable(item, `${path}[${index}]`)
    );
  }

  if (typeof value === "object") {
    const prototype = Object.getPrototypeOf(value);

    if (prototype !== Object.prototype && prototype !== null) {
      throw new Error(`${path} must be plain serializable data.`);
    }

    const output: SerializableRecord = {};
    const record = value as Record<string, unknown>;

    for (const key of Object.keys(record).sort()) {
      output[key] = cloneUnknownSerializable(record[key], `${path}.${key}`);
    }

    return output;
  }

  throw new Error(`${path} must be JSON-serializable data.`);
}
