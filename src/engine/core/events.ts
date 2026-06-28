import {
  cloneSerializable,
  type SerializableValue
} from "./serializable";

export type ForgeEvent<TPayload extends SerializableValue = SerializableValue> = {
  type: string;
  frame: number;
  sequence: number;
  payload?: TPayload;
};

export type EventBusSnapshot = {
  frame: number;
  nextSequence: number;
  events: ForgeEvent[];
};

export class EventBus {
  private frameValue = 0;
  private nextSequenceValue = 1;
  private eventsValue: ForgeEvent[] = [];

  setFrame(frame: number): void {
    if (!Number.isInteger(frame) || frame < 0) {
      throw new Error("Event frame must be a non-negative integer.");
    }

    this.frameValue = frame;
  }

  emit<TPayload extends SerializableValue>(
    type: string,
    payload?: TPayload
  ): ForgeEvent<TPayload> {
    if (type.trim().length === 0) {
      throw new Error("Event type is required.");
    }

    const event: ForgeEvent<TPayload> =
      payload === undefined
        ? {
            type,
            frame: this.frameValue,
            sequence: this.nextSequenceValue
          }
        : {
            type,
            frame: this.frameValue,
            sequence: this.nextSequenceValue,
            payload: cloneSerializable(payload)
          };

    this.nextSequenceValue += 1;
    this.eventsValue.push(event as ForgeEvent);

    return cloneEvent(event);
  }

  all(): ForgeEvent[] {
    return this.eventsValue.map(cloneEvent);
  }

  ofType<TPayload extends SerializableValue>(
    type: string
  ): ForgeEvent<TPayload>[] {
    return this.eventsValue
      .filter((event) => event.type === type)
      .map((event) => cloneEvent(event) as ForgeEvent<TPayload>);
  }

  drain(type?: string): ForgeEvent[] {
    const drained =
      type === undefined
        ? this.eventsValue
        : this.eventsValue.filter((event) => event.type === type);

    this.eventsValue =
      type === undefined
        ? []
        : this.eventsValue.filter((event) => event.type !== type);

    return drained.map(cloneEvent);
  }

  clear(): void {
    this.eventsValue = [];
  }

  reset(): void {
    this.frameValue = 0;
    this.nextSequenceValue = 1;
    this.clear();
  }

  snapshot(): EventBusSnapshot {
    return {
      frame: this.frameValue,
      nextSequence: this.nextSequenceValue,
      events: this.all()
    };
  }

  load(snapshot: EventBusSnapshot): void {
    if (!Number.isInteger(snapshot.frame) || snapshot.frame < 0) {
      throw new Error("Event snapshot frame must be a non-negative integer.");
    }

    if (!Number.isInteger(snapshot.nextSequence) || snapshot.nextSequence < 1) {
      throw new Error("Event snapshot nextSequence must be a positive integer.");
    }

    this.frameValue = snapshot.frame;
    this.nextSequenceValue = snapshot.nextSequence;
    this.eventsValue = snapshot.events.map((event) => cloneEvent(event));
  }
}

function cloneEvent<TPayload extends SerializableValue>(
  event: ForgeEvent<TPayload>
): ForgeEvent<TPayload> {
  return event.payload === undefined
    ? {
        type: event.type,
        frame: event.frame,
        sequence: event.sequence
      }
    : {
        type: event.type,
        frame: event.frame,
        sequence: event.sequence,
        payload: cloneSerializable(event.payload)
      };
}
