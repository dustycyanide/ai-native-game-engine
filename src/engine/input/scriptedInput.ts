import {
  allActions,
  createEmptyInputSnapshot,
  createScriptedInputSnapshot,
  type ActionName,
  type InputSnapshot,
  type PointerState
} from "./actionInput";

export type ScriptedInputSegment = {
  label?: string;
  startFrame: number;
  endFrame?: number;
  durationFrames?: number;
  actions: readonly ActionName[];
  pointer?: Partial<PointerState>;
};

export type ScriptedInputDefinition = {
  id: string;
  description?: string;
  segments: readonly ScriptedInputSegment[];
};

export type ScriptedInputFrame = {
  scriptFrame: number;
  outputFrame: number;
  activeSegments: readonly ScriptedInputSegment[];
  actions: readonly ActionName[];
  snapshot: InputSnapshot;
};

export type ScriptedInputPlayer = {
  readonly script: ScriptedInputDefinition;
  snapshot: (
    scriptFrame: number,
    previous?: InputSnapshot,
    outputFrame?: number
  ) => ScriptedInputFrame;
  activeSegments: (scriptFrame: number) => readonly ScriptedInputSegment[];
};

const actionSet = new Set<ActionName>(allActions);

export function createScriptedInputPlayer(
  definition: ScriptedInputDefinition
): ScriptedInputPlayer {
  const script = normalizeScriptedInputDefinition(definition);

  return {
    script,
    snapshot: (
      scriptFrame: number,
      previous = createEmptyInputSnapshot(scriptFrame - 1),
      outputFrame = scriptFrame
    ) => {
      assertFrame(scriptFrame, "scriptFrame");
      assertFrame(outputFrame, "outputFrame");

      const active = activeSegmentsForFrame(script, scriptFrame);
      const actions = activeActions(active);
      const pointer = active.reduce<PointerState>(
        (current, segment) =>
          segment.pointer === undefined
            ? current
            : {
                ...current,
                ...segment.pointer
              },
        previous.pointer
      );
      const snapshot = createScriptedInputSnapshot(outputFrame, actions, {
        ...previous,
        pointer
      });

      snapshot.pointer = pointer;

      return {
        scriptFrame,
        outputFrame,
        activeSegments: active,
        actions,
        snapshot
      };
    },
    activeSegments: (scriptFrame: number) => {
      assertFrame(scriptFrame, "scriptFrame");
      return activeSegmentsForFrame(script, scriptFrame);
    }
  };
}

export function createScriptedInputSnapshotForFrame(
  definition: ScriptedInputDefinition,
  scriptFrame: number,
  previous?: InputSnapshot,
  outputFrame?: number
): InputSnapshot {
  return createScriptedInputPlayer(definition).snapshot(
    scriptFrame,
    previous,
    outputFrame
  ).snapshot;
}

export function normalizeScriptedInputDefinition(
  definition: ScriptedInputDefinition
): ScriptedInputDefinition {
  if (definition.id.trim().length === 0) {
    throw new Error("Scripted input id is required.");
  }

  return {
    id: definition.id,
    ...(definition.description === undefined
      ? {}
      : { description: definition.description }),
    segments: [...definition.segments]
      .map(normalizeSegment)
      .sort(
        (left, right) =>
          left.startFrame - right.startFrame ||
          segmentEndFrame(left) - segmentEndFrame(right) ||
          (left.label ?? "").localeCompare(right.label ?? "")
      )
  };
}

export function summarizeScriptedInputCoverage(
  definition: ScriptedInputDefinition,
  frames: number
): {
  activeFrames: number;
  actionUsage: Record<ActionName, number>;
} {
  assertNonNegativeInteger(frames, "frames");

  const player = createScriptedInputPlayer(definition);
  const actionUsage = Object.fromEntries(
    allActions.map((action) => [action, 0])
  ) as Record<ActionName, number>;
  let activeFrames = 0;

  for (let frame = 1; frame <= frames; frame += 1) {
    const actions = player.snapshot(frame).actions;

    if (actions.length > 0) {
      activeFrames += 1;
    }

    for (const action of actions) {
      actionUsage[action] += 1;
    }
  }

  return {
    activeFrames,
    actionUsage
  };
}

function normalizeSegment(segment: ScriptedInputSegment): ScriptedInputSegment {
  assertFrame(segment.startFrame, "segment.startFrame");

  if (segment.endFrame !== undefined) {
    assertFrame(segment.endFrame, "segment.endFrame");
  }

  if (segment.durationFrames !== undefined) {
    assertPositiveInteger(segment.durationFrames, "segment.durationFrames");
  }

  const endFrame = segmentEndFrame(segment);

  if (endFrame < segment.startFrame) {
    throw new Error("Scripted input segment endFrame must be >= startFrame.");
  }

  for (const action of segment.actions) {
    if (!actionSet.has(action)) {
      throw new Error(`Unknown scripted input action: ${action}`);
    }
  }

  const output: ScriptedInputSegment = {
    startFrame: segment.startFrame,
    endFrame,
    actions: activeActions([segment])
  };

  if (segment.label !== undefined) {
    output.label = segment.label;
  }

  if (segment.pointer !== undefined) {
    output.pointer = normalizePointer(segment.pointer);
  }

  return output;
}

function activeSegmentsForFrame(
  definition: ScriptedInputDefinition,
  frame: number
): readonly ScriptedInputSegment[] {
  return definition.segments.filter(
    (segment) => frame >= segment.startFrame && frame <= segmentEndFrame(segment)
  );
}

function activeActions(
  segments: readonly Pick<ScriptedInputSegment, "actions">[]
): readonly ActionName[] {
  const pressed = new Set<ActionName>();

  for (const segment of segments) {
    for (const action of segment.actions) {
      pressed.add(action);
    }
  }

  return allActions.filter((action) => pressed.has(action));
}

function segmentEndFrame(segment: ScriptedInputSegment): number {
  if (segment.endFrame !== undefined) {
    return segment.endFrame;
  }

  return segment.startFrame + (segment.durationFrames ?? 1) - 1;
}

function normalizePointer(pointer: Partial<PointerState>): Partial<PointerState> {
  const output: Partial<PointerState> = {};

  if (pointer.x !== undefined) {
    assertFiniteNumber(pointer.x, "pointer.x");
    output.x = pointer.x;
  }

  if (pointer.y !== undefined) {
    assertFiniteNumber(pointer.y, "pointer.y");
    output.y = pointer.y;
  }

  if (pointer.pressed !== undefined) {
    output.pressed = pointer.pressed;
  }

  return output;
}

function assertFrame(value: number, label: string): void {
  assertPositiveInteger(value, label);
}

function assertPositiveInteger(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`${label} must be a positive integer.`);
  }
}

function assertNonNegativeInteger(value: number, label: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative integer.`);
  }
}

function assertFiniteNumber(value: number, label: string): void {
  if (!Number.isFinite(value)) {
    throw new Error(`${label} must be finite.`);
  }
}
