export const SYSTEM_PHASES = [
  "preUpdate",
  "input",
  "ai",
  "physics",
  "gameplay",
  "animation",
  "camera",
  "renderSync",
  "postUpdate"
] as const;

export type SystemPhase = (typeof SYSTEM_PHASES)[number];

export function isSystemPhase(value: string): value is SystemPhase {
  return (SYSTEM_PHASES as readonly string[]).includes(value);
}

export function systemPhaseIndex(phase: SystemPhase): number {
  return SYSTEM_PHASES.indexOf(phase);
}
