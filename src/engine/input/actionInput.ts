export type ActionName =
  | "moveUp"
  | "moveDown"
  | "moveLeft"
  | "moveRight"
  | "fire"
  | "dash"
  | "pause"
  | "debugToggle";

export type ActionState = {
  pressed: boolean;
  justPressed: boolean;
  justReleased: boolean;
  value: number;
  heldFrames: number;
};

export type PointerState = {
  x: number;
  y: number;
  pressed: boolean;
};

export type InputSnapshot = {
  frame: number;
  actions: Record<ActionName, ActionState>;
  pointer: PointerState;
};

export type ActionBinding = {
  action: ActionName;
  keys: readonly string[];
};

export type BrowserInputOptions = {
  target: Window;
  pointerElement: HTMLElement;
  bindings?: readonly ActionBinding[];
};

export type BrowserActionInput = {
  snapshot: (frame: number) => InputSnapshot;
  setActionPressed: (action: ActionName, pressed: boolean) => void;
  dispose: () => void;
};

export const allActions: readonly ActionName[] = [
  "moveUp",
  "moveDown",
  "moveLeft",
  "moveRight",
  "fire",
  "dash",
  "pause",
  "debugToggle"
];

export const defaultActionBindings: readonly ActionBinding[] = [
  { action: "moveUp", keys: ["KeyW", "ArrowUp"] },
  { action: "moveDown", keys: ["KeyS", "ArrowDown"] },
  { action: "moveLeft", keys: ["KeyA", "ArrowLeft"] },
  { action: "moveRight", keys: ["KeyD", "ArrowRight"] },
  { action: "fire", keys: ["Space", "KeyJ"] },
  { action: "dash", keys: ["ShiftLeft", "ShiftRight"] },
  { action: "pause", keys: ["KeyP", "Escape"] },
  { action: "debugToggle", keys: ["Backquote"] }
];

export function createEmptyInputSnapshot(frame = 0): InputSnapshot {
  return {
    frame,
    actions: Object.fromEntries(
      allActions.map((action) => [
        action,
        {
          pressed: false,
          justPressed: false,
          justReleased: false,
          value: 0,
          heldFrames: 0
        } satisfies ActionState
      ])
    ) as Record<ActionName, ActionState>,
    pointer: { x: 0, y: 0, pressed: false }
  };
}

export function createScriptedInputSnapshot(
  frame: number,
  pressedActions: readonly ActionName[],
  previous: InputSnapshot = createEmptyInputSnapshot(frame - 1)
): InputSnapshot {
  const pressed = new Set(pressedActions);
  const snapshot = createEmptyInputSnapshot(frame);

  for (const action of allActions) {
    const wasPressed = previous.actions[action]?.pressed ?? false;
    const isPressed = pressed.has(action);

    snapshot.actions[action] = {
      pressed: isPressed,
      justPressed: isPressed && !wasPressed,
      justReleased: !isPressed && wasPressed,
      value: isPressed ? 1 : 0,
      heldFrames: isPressed ? (previous.actions[action]?.heldFrames ?? 0) + 1 : 0
    };
  }

  snapshot.pointer = { ...previous.pointer };
  return snapshot;
}

export function createBrowserActionInput(
  options: BrowserInputOptions
): BrowserActionInput {
  const bindings = options.bindings ?? defaultActionBindings;
  const keyToActions = new Map<string, ActionName[]>();
  const pressedKeys = new Set<string>();
  const forcedActions = new Set<ActionName>();
  let previous = createEmptyInputSnapshot();
  let pointer: PointerState = { x: 0, y: 0, pressed: false };

  for (const binding of bindings) {
    for (const key of binding.keys) {
      const actions = keyToActions.get(key) ?? [];
      actions.push(binding.action);
      keyToActions.set(key, actions);
    }
  }

  const onKeyDown = (event: KeyboardEvent): void => {
    if (keyToActions.has(event.code)) {
      event.preventDefault();
      pressedKeys.add(event.code);
    }
  };

  const onKeyUp = (event: KeyboardEvent): void => {
    if (keyToActions.has(event.code)) {
      event.preventDefault();
      pressedKeys.delete(event.code);
    }
  };

  const onPointerMove = (event: PointerEvent): void => {
    pointer = readPointer(event, options.pointerElement, pointer.pressed);
  };

  const onPointerDown = (event: PointerEvent): void => {
    pointer = readPointer(event, options.pointerElement, true);
    forcedActions.add("fire");
  };

  const onPointerUp = (event: PointerEvent): void => {
    pointer = readPointer(event, options.pointerElement, false);
    forcedActions.delete("fire");
  };

  options.target.addEventListener("keydown", onKeyDown);
  options.target.addEventListener("keyup", onKeyUp);
  options.pointerElement.addEventListener("pointermove", onPointerMove);
  options.pointerElement.addEventListener("pointerdown", onPointerDown);
  options.target.addEventListener("pointerup", onPointerUp);
  options.target.addEventListener("blur", clear);

  return {
    snapshot: (frame: number) => {
      const activeActions = new Set<ActionName>(forcedActions);

      for (const key of pressedKeys) {
        for (const action of keyToActions.get(key) ?? []) {
          activeActions.add(action);
        }
      }

      previous = createScriptedInputSnapshot(frame, [...activeActions], {
        ...previous,
        pointer
      });
      previous.pointer = pointer;
      return previous;
    },
    setActionPressed: (action: ActionName, pressed: boolean) => {
      if (pressed) {
        forcedActions.add(action);
      } else {
        forcedActions.delete(action);
      }
    },
    dispose: () => {
      options.target.removeEventListener("keydown", onKeyDown);
      options.target.removeEventListener("keyup", onKeyUp);
      options.pointerElement.removeEventListener("pointermove", onPointerMove);
      options.pointerElement.removeEventListener("pointerdown", onPointerDown);
      options.target.removeEventListener("pointerup", onPointerUp);
      options.target.removeEventListener("blur", clear);
    }
  };

  function clear(): void {
    pressedKeys.clear();
    forcedActions.clear();
    pointer = { ...pointer, pressed: false };
  }
}

export function movementAxis(input: InputSnapshot): { x: number; y: number } {
  const x =
    actionValue(input, "moveRight") -
    actionValue(input, "moveLeft");
  const y =
    actionValue(input, "moveDown") -
    actionValue(input, "moveUp");
  const length = Math.hypot(x, y);

  return length > 1
    ? {
        x: x / length,
        y: y / length
      }
    : { x, y };
}

export function actionValue(input: InputSnapshot, action: ActionName): number {
  return input.actions[action]?.value ?? 0;
}

export function actionPressed(
  input: InputSnapshot,
  action: ActionName
): boolean {
  return input.actions[action]?.pressed ?? false;
}

export function actionJustPressed(
  input: InputSnapshot,
  action: ActionName
): boolean {
  return input.actions[action]?.justPressed ?? false;
}

function readPointer(
  event: PointerEvent,
  element: HTMLElement,
  pressed: boolean
): PointerState {
  const bounds = element.getBoundingClientRect();

  return {
    x: event.clientX - bounds.left,
    y: event.clientY - bounds.top,
    pressed
  };
}
