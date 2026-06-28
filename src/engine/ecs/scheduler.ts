import type { World } from "./world";
import type { UpdateContext } from "./context";
import {
  SYSTEM_PHASES,
  isSystemPhase,
  systemPhaseIndex,
  type SystemPhase
} from "./phases";

export type SystemDefinition = {
  id: string;
  phase: SystemPhase;
  order?: number;
  update: (context: UpdateContext) => void;
};

export type SchedulerStepOptions = {
  deltaMs?: number;
};

export class SystemScheduler {
  private systems = new Map<string, Required<SystemDefinition>>();

  constructor(systems: readonly SystemDefinition[] = []) {
    for (const system of systems) {
      this.add(system);
    }
  }

  add(system: SystemDefinition): void {
    validateSystem(system);

    if (this.systems.has(system.id)) {
      throw new Error(`System ${system.id} already exists.`);
    }

    this.systems.set(system.id, {
      id: system.id,
      phase: system.phase,
      order: system.order ?? 0,
      update: system.update
    });
  }

  remove(systemId: string): boolean {
    return this.systems.delete(systemId);
  }

  clear(): void {
    this.systems.clear();
  }

  list(phase?: SystemPhase): SystemDefinition[] {
    return [...this.systems.values()]
      .filter((system) => phase === undefined || system.phase === phase)
      .sort(compareSystems)
      .map((system) => ({
        id: system.id,
        phase: system.phase,
        order: system.order,
        update: system.update
      }));
  }

  step(world: World, options: SchedulerStepOptions = {}): UpdateContext {
    const context = world.beginFrame(options.deltaMs);
    let systemsRun = 0;

    for (const phase of SYSTEM_PHASES) {
      context.phase = phase;

      for (const system of this.list(phase)) {
        system.update(context);
        systemsRun += 1;
      }
    }

    context.debug.incrementMetric("scheduler.frames");
    context.debug.incrementMetric("scheduler.systemsRun", systemsRun);

    return context;
  }

  run(world: World, options: SchedulerStepOptions = {}): UpdateContext {
    return this.step(world, options);
  }
}

export function defineSystem(system: SystemDefinition): SystemDefinition {
  validateSystem(system);

  return Object.freeze({
    id: system.id,
    phase: system.phase,
    order: system.order ?? 0,
    update: system.update
  });
}

export function createSystemScheduler(
  systems: readonly SystemDefinition[] = []
): SystemScheduler {
  return new SystemScheduler(systems);
}

function validateSystem(system: SystemDefinition): void {
  if (system.id.trim().length === 0) {
    throw new Error("System id is required.");
  }

  if (!isSystemPhase(system.phase)) {
    throw new Error(`Unknown system phase ${system.phase}.`);
  }

  if (system.order !== undefined && !Number.isFinite(system.order)) {
    throw new Error(`System ${system.id} order must be finite.`);
  }
}

function compareSystems(
  left: Required<SystemDefinition>,
  right: Required<SystemDefinition>
): number {
  return (
    systemPhaseIndex(left.phase) - systemPhaseIndex(right.phase) ||
    left.order - right.order ||
    left.id.localeCompare(right.id)
  );
}
