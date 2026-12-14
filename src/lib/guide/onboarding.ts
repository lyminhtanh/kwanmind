// New-user onboarding state (PO-O1, ADR 0111): pure, versioned, device-local.
// Mirrors first-map.ts semantics; machine in onboarding-machine.ts is lazy.

export type OnboardingStep = "idle" | "theme" | "stylesheet" | "sample" | "firstMap" | "done" | "failed";
export type OnboardingStepId = "theme" | "stylesheet" | "sample" | "firstMap";
export type ThemeChoice = "system" | "light" | "dark" | "contrast";
export type OnboardingErrorCode = "save" | "apply";

export interface OnboardingState {
  v: 1;
  step: OnboardingStep;
  completed: OnboardingStepId[];
  skipped: OnboardingStepId[];
  themeChoice: ThemeChoice | null;
  stylesheetChoice: string | null;
  sampleViewed: boolean;
  sampleDismissed: boolean;
  firstMapStarted: boolean;
  history: OnboardingStep[];
  error: OnboardingErrorCode | null;
  collapsed: boolean;
  /** Transient lock, never persisted. */
  busy?: boolean;
  lang: "vi" | "en";
}

export type OnboardingEvent =
  | { type: "START" }
  | { type: "PICK_THEME"; choice: ThemeChoice }
  | { type: "PICK_STYLESHEET"; id: string }
  | { type: "OPEN_SAMPLE" }
  | { type: "DISMISS_SAMPLE" }
  | { type: "START_FIRST_MAP" }
  | { type: "START_FROM_TEMPLATE" }
  | { type: "NEXT" }
  | { type: "BACK" }
  | { type: "SKIP" }
  | { type: "CANCEL" }
  | { type: "RETRY" }
  | { type: "HELP" };

export function initialOnboarding(lang: "vi" | "en" = "vi"): OnboardingState {
  return {
    v: 1, step: "idle", completed: [], skipped: [],
    themeChoice: null, stylesheetChoice: null,
    sampleViewed: false, sampleDismissed: false, firstMapStarted: false,
    history: [], error: null, collapsed: false, lang,
  };
}

export const INITIAL_ONBOARDING: OnboardingState = initialOnboarding("vi");
export const ONBOARDING_ORDER: OnboardingStepId[] = ["theme", "stylesheet", "sample", "firstMap"];
const STEPS: OnboardingStep[] = ["idle", "theme", "stylesheet", "sample", "firstMap", "done", "failed"];
const HISTORY_CAP = 20;

export const ONBOARDING_KEY = "kwanmind.onboarding.v1";

function cleanSteps(input: unknown): OnboardingStepId[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>(); const out: OnboardingStepId[] = [];
  for (const x of input) {
    const s = String(x);
    if (ONBOARDING_ORDER.includes(s as OnboardingStepId) && !seen.has(s)) { seen.add(s); out.push(s as OnboardingStepId); }
  }
  return out;
}

export function serializeOnboarding(state: OnboardingState): string {
  const rest: OnboardingState = { ...state };
  delete rest.busy;
  return JSON.stringify({ v: 1, state: rest });
}

export function restoreOnboarding(raw: string | null, fallbackLang: "vi" | "en" = "vi"): { state: OnboardingState; reset: boolean } {
  const reset = { state: initialOnboarding(fallbackLang), reset: true };
  if (!raw) return { state: initialOnboarding(fallbackLang), reset: false };
  try {
    const parsed = JSON.parse(raw) as { v?: unknown; state?: Partial<OnboardingState> };
    if (parsed.v !== 1 || !parsed.state || typeof parsed.state !== "object") return reset;
    const st = parsed.state;
    if (typeof st.step !== "string" || !STEPS.includes(st.step as OnboardingStep)) return reset;
    // A step interrupted mid-apply never resumes (PO-O1): firstMap is the apply step.
    const step = st.step === "firstMap" ? "sample" : (st.step as OnboardingStep);
    const tc = st.themeChoice;
    return {
      reset: false,
      state: {
        v: 1,
        step,
        completed: cleanSteps(st.completed),
        skipped: cleanSteps(st.skipped),
        themeChoice: tc === "system" || tc === "light" || tc === "dark" || tc === "contrast" ? tc : null,
        stylesheetChoice: typeof st.stylesheetChoice === "string" && st.stylesheetChoice ? st.stylesheetChoice : null,
        sampleViewed: st.sampleViewed === true,
        sampleDismissed: st.sampleDismissed === true,
        firstMapStarted: st.firstMapStarted === true,
        history: Array.isArray(st.history)
          ? (st.history.filter((h) => typeof h === "string" && STEPS.includes(h as OnboardingStep)) as OnboardingStep[]).slice(-HISTORY_CAP)
          : [],
        error: st.error === "save" || st.error === "apply" ? st.error : null,
        collapsed: st.collapsed === true,
        lang: st.lang === "en" ? "en" : st.lang === "vi" ? "vi" : fallbackLang,
      },
    };
  } catch { return reset; }
}

export function readUiLang(): "vi" | "en" {
  try { return window.localStorage.getItem("kwanmind.uiLang") === "en" ? "en" : "vi"; } catch { return "vi"; }
}

export function loadOnboarding(): { state: OnboardingState; reset: boolean; existed: boolean } {
  try {
    const raw = window.localStorage.getItem(ONBOARDING_KEY);
    const r = restoreOnboarding(raw, readUiLang());
    return { ...r, existed: raw !== null };
  } catch { return { state: initialOnboarding("vi"), reset: false, existed: false }; }
}

export function saveOnboarding(state: OnboardingState): void {
  try { window.localStorage.setItem(ONBOARDING_KEY, serializeOnboarding(state)); } catch { /* preference only */ }
}
