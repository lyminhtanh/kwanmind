// Pure decisions for the PWA resume-update flow (ADR 0119). Kept free of
// DOM/SW types so the reload policy is unit-testable with simulated state.

export type PwaSaveState = "saved" | "saving" | "unsaved";

export interface ReloadDecisionInput {
  /** A node/topic is currently being edited (uncommitted text in memory). */
  editing: boolean;
  /** Header save indicator state: localStorage persist finished or not. */
  saveState: PwaSaveState;
  /** This page load already reloaded once for a SW update (loop guard). */
  alreadyReloaded: boolean;
  /** A controllerchange already fired handling in this page load. */
  alreadyHandled: boolean;
}

/** Reload to pick up the new shell only when no unsaved work can be lost. */
export function shouldReloadOnUpdate(input: ReloadDecisionInput): boolean {
  return !input.editing && input.saveState === "saved" && !input.alreadyReloaded && !input.alreadyHandled;
}

/** Throttle registration.update() checks (visibility/focus) to >=1/minute. */
export function shouldCheckForUpdate(nowMs: number, lastCheckMs: number, minIntervalMs = 60_000): boolean {
  return nowMs - lastCheckMs >= minIntervalMs;
}

/** KWANMIND_REFRESH only makes sense online (the SW handler fetches no-store). */
export function shouldSendRefresh(online: boolean): boolean {
  return online;
}
