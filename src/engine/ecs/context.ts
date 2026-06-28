import type { DebugState, EventBus, SeededRandom, TimeSnapshot } from "../core";
import type { SystemPhase } from "./phases";
import type { World } from "./world";

export type UpdateContext = {
  world: World;
  frame: number;
  delta: number;
  deltaMs: number;
  time: TimeSnapshot;
  random: SeededRandom;
  events: EventBus;
  debug: DebugState;
  phase: SystemPhase;
};
