// Setup flow for the person's own guide Worker (PO-CF2): LangGraph machine
// cloned from the reference app's setup flow, services injected. Lazily
// imported by the setup card only when the flow starts (ADR 0015 pattern).

import { Annotation, END, START, StateGraph } from "@langchain/langgraph/web";
import type { RunnableConfig } from "@langchain/core/runnables";
import { normalizeWorkerUrl } from "./ai-guide.ts";

export type SetupStep =
  | "idle"
  | "key"
  | "cloudflare"
  | "secret"
  | "bindings"
  | "url"
  | "checking"
  | "done"
  | "failed";

export type SetupErrorCode = "bad-url" | "key" | "origin" | "no-ai" | "unreachable" | "save";

export interface SetupState {
  v: 1;
  step: SetupStep;
  url: string;
  error: SetupErrorCode | null;
  history: SetupStep[];
}

export type SetupEvent =
  | { type: "START" }
  | { type: "NEXT" }
  | { type: "BACK" }
  | { type: "SET_URL"; url: string }
  | { type: "CANCEL" };

export interface SetupHealth {
  features: string[];
  problem?: "key" | "origin";
}

export interface SetupServices {
  ensureKey: () => Promise<void>;
  health: (url: string) => Promise<SetupHealth | null>;
  saveWorker: (url: string, features: string[]) => Promise<void>;
}

export const INITIAL_SETUP: SetupState = {
  v: 1,
  step: "idle",
  url: "",
  error: null,
  history: [],
};

const Graph = Annotation.Root({
  step: Annotation<SetupStep>(),
  url: Annotation<string>(),
  error: Annotation<SetupErrorCode | null>(),
  history: Annotation<SetupStep[]>(),
  event: Annotation<SetupEvent | null>(),
});
type G = typeof Graph.State;
type Update = Partial<G>;

const FORWARD: Partial<Record<SetupStep, SetupStep>> = {
  key: "cloudflare",
  cloudflare: "secret",
  secret: "bindings",
  bindings: "url",
};

const go = (s: G, to: SetupStep): Update => ({
  step: to,
  history: [...s.history, s.step].slice(-20),
  error: null,
});

const servicesOf = (config: RunnableConfig) =>
  config.configurable?.services as SetupServices | undefined;

const graph = new StateGraph(Graph)
  .addNode("start", async (s: G, config: RunnableConfig): Promise<Update> => {
    try {
      await servicesOf(config)?.ensureKey();
    } catch {
      return { step: "failed", error: "save" as SetupErrorCode };
    }
    return go({ ...s, history: [] }, "key");
  })
  .addNode("next", (s: G): Update => {
    const to = FORWARD[s.step];
    return to ? go(s, to) : {};
  })
  .addNode("back", (s: G): Update => {
    const history = [...s.history];
    const to = history.pop() ?? "idle";
    return { step: to, history, error: null };
  })
  .addNode("setUrl", async (s: G, config: RunnableConfig): Promise<Update> => {
    const event = s.event;
    if ((s.step !== "url" && s.step !== "failed") || event?.type !== "SET_URL") return {};
    const url = normalizeWorkerUrl(event.url);
    if (!url) return { error: "bad-url" as SetupErrorCode };
    const checking: G = s.step === "failed" ? { ...s, step: "checking", url, error: null } : { ...s, step: "checking", url, error: null, history: [...s.history, s.step].slice(-20) };
    const services = servicesOf(config);
    if (!services) return { step: "failed", error: "unreachable" as SetupErrorCode, url };
    const health = await services.health(url).catch(() => null);
    if (!health) return { step: "failed", error: "unreachable" as SetupErrorCode, url };
    if (health.problem === "key") return { step: "failed", error: "key" as SetupErrorCode, url };
    if (health.problem === "origin") return { step: "failed", error: "origin" as SetupErrorCode, url };
    if (!health.features.includes("ai-guide")) return { step: "failed", error: "no-ai" as SetupErrorCode, url };
    try {
      await services.saveWorker(url, health.features);
    } catch {
      return { step: "failed", error: "save" as SetupErrorCode, url };
    }
    return { ...checking, step: "done", error: null };
  })
  .addNode("cancel", (): Update => ({ ...INITIAL_SETUP }))
  .addNode("ignore", (): Update => ({}))
  .addConditionalEdges(START, (s: G) => {
    switch (s.event?.type) {
      case "START":
        return s.step === "idle" || s.step === "done" || s.step === "failed" ? "start" : "ignore";
      case "NEXT":
        return "next";
      case "BACK":
        return s.step === "idle" || s.step === "checking" ? "ignore" : "back";
      case "SET_URL":
        return "setUrl";
      case "CANCEL":
        return s.step === "idle" ? "ignore" : "cancel";
      default:
        return "ignore";
    }
  })
  .addEdge("start", END)
  .addEdge("next", END)
  .addEdge("back", END)
  .addEdge("setUrl", END)
  .addEdge("cancel", END)
  .addEdge("ignore", END)
  .compile();

export async function runSetup(
  state: SetupState,
  event: SetupEvent,
  services: SetupServices,
): Promise<SetupState> {
  const out = await graph.invoke({ ...state, event }, { configurable: { services } });
  return {
    v: 1,
    step: out.step,
    url: out.url,
    error: out.error,
    history: out.history,
  };
}

// --- Persistence (versioned; checking never resumes) ---

export const SETUP_KEY = "kwanmind.guideSetup.v1";
const STEPS: SetupStep[] = ["idle", "key", "cloudflare", "secret", "bindings", "url", "checking", "done", "failed"];
const ERROR_CODES: SetupErrorCode[] = ["bad-url", "key", "origin", "no-ai", "unreachable", "save"];

export function serializeSetup(state: SetupState): string {
  return JSON.stringify({ v: 1, state });
}

export function restoreSetup(raw: string | null): { state: SetupState; reset: boolean } {
  const reset = { state: { ...INITIAL_SETUP }, reset: true };
  if (!raw) return { state: { ...INITIAL_SETUP }, reset: false };
  try {
    const parsed = JSON.parse(raw) as { v?: unknown; state?: Partial<SetupState> };
    if (parsed.v !== 1 || !parsed.state || typeof parsed.state !== "object") return reset;
    const st = parsed.state;
    if (typeof st.step !== "string" || !STEPS.includes(st.step as SetupStep)) return reset;
    if (st.step === "checking") return reset;
    return {
      reset: false,
      state: {
        v: 1,
        step: st.step as SetupStep,
        url: typeof st.url === "string" ? st.url : "",
        error:
          typeof st.error === "string" && ERROR_CODES.includes(st.error as SetupErrorCode)
            ? (st.error as SetupErrorCode)
            : null,
        history: Array.isArray(st.history)
          ? (st.history.filter((h) => typeof h === "string" && STEPS.includes(h as SetupStep)) as SetupStep[]).slice(-20)
          : [],
      },
    };
  } catch {
    return reset;
  }
}

export function loadSetup(): { state: SetupState; reset: boolean } {
  try {
    return restoreSetup(window.localStorage.getItem(SETUP_KEY));
  } catch {
    return { state: { ...INITIAL_SETUP }, reset: false };
  }
}

export function saveSetupState(state: SetupState): void {
  try {
    window.localStorage.setItem(SETUP_KEY, serializeSetup(state));
  } catch {
    // Preference only.
  }
}
