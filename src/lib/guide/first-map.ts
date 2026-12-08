// First-map guide flow (PO-K3): a pure async reducer cloned from the
// Kwantalk guide-flow semantics without a graph runtime. Services are
// injected so tests can fake the (currently local, synchronous) apply step.

export type FirstMapStep = "idle" | "goal" | "center" | "branches" | "review" | "done" | "failed";
export type GoalId = "learn" | "plan" | "ideas";

export interface FirstMapState {
  v: 1;
  step: FirstMapStep;
  goal: GoalId | null;
  centerName: string | null;
  branches: string[];
  history: FirstMapStep[];
  applyId: string | null;
  error: string | null;
  /** Transient lock, never persisted. */
  busy?: boolean;
}

export type FirstMapEvent =
  | { type: "START" }
  | { type: "PICK_GOAL"; goal: GoalId }
  | { type: "NEXT"; name?: string; branches?: string[] }
  | { type: "BACK" }
  | { type: "CANCEL" }
  | { type: "CONFIRM" }
  | { type: "RETRY" }
  | { type: "HELP" };

export interface ApplyPayload {
  goal: GoalId | null;
  centerName: string;
  branches: string[];
  applyId: string;
}

export interface FirstMapServices {
  apply: (payload: ApplyPayload, signal: AbortSignal) => Promise<void>;
  makeApplyId?: () => string;
  timeoutMs?: number;
}

export const INITIAL_FIRST_MAP: FirstMapState = {
  v: 1,
  step: "idle",
  goal: null,
  centerName: null,
  branches: [],
  history: [],
  applyId: null,
  error: null,
};

const HISTORY_CAP = 20;
const STEPS: FirstMapStep[] = ["idle", "goal", "center", "branches", "review", "done", "failed"];

function cleanBranches(input: string[] | undefined, fallback: string[]): string[] {
  const src = input ?? fallback;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of src) {
    const name = String(raw).trim();
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    out.push(name);
    if (out.length >= 3) break;
  }
  return out;
}

/** Text commands understood at the center/branches steps (≤2 tokens folded). */
export type TextCommand = "CANCEL" | "BACK" | "HELP" | null;

export function parseCommand(text: string): TextCommand {
  const folded = text
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
  const tokens = folded.split(/\s+/).filter(Boolean);
  if (tokens.length === 0 || tokens.length > 2) return null;
  const joined = tokens.join(" ");
  if (["huy", "cancel", "thoat", "stop"].includes(tokens[0])) return "CANCEL";
  if (joined === "quay lai" || tokens[0] === "back") return "BACK";
  if (joined === "tro giup" || tokens[0] === "help") return "HELP";
  return null;
}

// --- Persistence (versioned, no sensitive data) ---

export const FIRST_MAP_KEY = "kwanmind.firstMap.v1";

export function serializeFirstMap(state: FirstMapState): string {
  const rest: FirstMapState = { ...state };
  delete rest.busy;
  return JSON.stringify({ v: 1, state: rest });
}

export function restoreFirstMap(raw: string | null): { state: FirstMapState; reset: boolean } {
  const reset = { state: { ...INITIAL_FIRST_MAP }, reset: true };
  if (!raw) return { state: { ...INITIAL_FIRST_MAP }, reset: false };
  try {
    const parsed = JSON.parse(raw) as { v?: unknown; state?: Partial<FirstMapState> };
    if (parsed.v !== 1 || !parsed.state || typeof parsed.state !== "object") return reset;
    const st = parsed.state;
    if (typeof st.step !== "string" || !STEPS.includes(st.step as FirstMapStep)) return reset;
    // A review interrupted mid-apply cannot be resumed safely.
    if (st.step === "review") return reset;
    const goal =
      st.goal === "learn" || st.goal === "plan" || st.goal === "ideas" ? st.goal : null;
    return {
      reset: false,
      state: {
        v: 1,
        step: st.step as FirstMapStep,
        goal,
        centerName: typeof st.centerName === "string" ? st.centerName : null,
        branches: Array.isArray(st.branches)
          ? cleanBranches(st.branches.map(String), [])
          : [],
        history: Array.isArray(st.history)
          ? (st.history.filter((h) => typeof h === "string" && STEPS.includes(h as FirstMapStep)) as FirstMapStep[]).slice(-HISTORY_CAP)
          : [],
        applyId: typeof st.applyId === "string" ? st.applyId : null,
        error: typeof st.error === "string" ? st.error : null,
      },
    };
  } catch {
    return reset;
  }
}

export function loadFirstMap(): { state: FirstMapState; reset: boolean } {
  try {
    return restoreFirstMap(window.localStorage.getItem(FIRST_MAP_KEY));
  } catch {
    return { state: { ...INITIAL_FIRST_MAP }, reset: false };
  }
}

export function saveFirstMap(state: FirstMapState): void {
  try {
    window.localStorage.setItem(FIRST_MAP_KEY, serializeFirstMap(state));
  } catch {
    // Preference only.
  }
}
