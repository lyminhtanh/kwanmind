// LangGraph engine for the first-map guide flow (PO-KR1, ADR 0015):
// Annotation schema mirrors FirstMapState + event, nodes mirror the pure
// reducer semantics of the first slice, services arrive via
// config.configurable. This module is lazy-loaded by the studio only when
// the first flow event runs — never part of first load.

import { Annotation, END, START, StateGraph } from "@langchain/langgraph/web";
import type { RunnableConfig } from "@langchain/core/runnables";
import {
  INITIAL_FIRST_MAP,
  type FirstMapEvent,
  type FirstMapServices,
  type FirstMapState,
  type GoalId,
} from "./first-map.ts";

const Graph = Annotation.Root({
  step: Annotation<FirstMapState["step"]>(),
  goal: Annotation<FirstMapState["goal"]>(),
  centerName: Annotation<string | null>(),
  branches: Annotation<string[]>(),
  history: Annotation<FirstMapState["history"]>(),
  applyId: Annotation<string | null>(),
  error: Annotation<string | null>(),
  busy: Annotation<boolean | undefined>(),
  event: Annotation<FirstMapEvent | null>(),
});
type G = typeof Graph.State;
type Update = Partial<G>;

const GOALS: readonly GoalId[] = ["learn", "plan", "ideas"];

/** Move to another step and remember where the guide came from (bounded). */
const go = (s: G, to: FirstMapState["step"]): Update => ({
  step: to,
  history: [...s.history, s.step].slice(-20),
  error: null,
});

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

const servicesOf = (config: RunnableConfig) =>
  config.configurable?.services as FirstMapServices | undefined;

const graph = new StateGraph(Graph)
  .addNode("start", (s: G): Update => go({ ...s, history: [] }, "goal"))
  .addNode("pickGoal", (s: G): Update => {
    const event = s.event;
    if (s.step !== "goal" || event?.type !== "PICK_GOAL") return {};
    if (!GOALS.includes(event.goal)) return {};
    return { ...go(s, "center"), goal: event.goal };
  })
  .addNode("next", (s: G): Update => {
    const event = s.event;
    if (event?.type !== "NEXT") return {};
    if (s.step === "center") {
      return { ...go(s, "branches"), centerName: (event.name ?? s.centerName ?? "").trim() };
    }
    if (s.step === "branches") {
      return { ...go(s, "review"), branches: cleanBranches(event.branches, s.branches) };
    }
    return {};
  })
  .addNode("back", (s: G): Update => {
    const history = [...s.history];
    const to = history.pop();
    if (!to) return {};
    return { step: to, history, error: null };
  })
  .addNode("confirm", async (s: G, config: RunnableConfig): Promise<Update> => {
    if (s.step !== "review") return {};
    const services = servicesOf(config);
    if (!services) return { step: "failed", error: "services missing" };
    const applyId =
      s.applyId ??
      (services.makeApplyId ? services.makeApplyId() : `apply-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
    const controller = new AbortController();
    const timeoutMs = services.timeoutMs ?? 20000;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => {
        controller.abort();
        reject(new Error("timeout"));
      }, timeoutMs);
    });
    try {
      await Promise.race([
        services.apply(
          { goal: s.goal, centerName: s.centerName ?? "", branches: s.branches, applyId },
          controller.signal,
        ),
        timeout,
      ]);
      if (timer) clearTimeout(timer);
      return { step: "done", busy: false, applyId, error: null };
    } catch (err) {
      if (timer) clearTimeout(timer);
      return {
        step: "failed",
        busy: false,
        applyId,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  })
  .addNode("retry", (s: G): Update =>
    s.step === "failed" ? { step: "review", error: null } : {},
  )
  .addNode("cancel", (): Update => ({ ...INITIAL_FIRST_MAP }))
  .addNode("help", (): Update => ({}))
  .addNode("ignore", (): Update => ({}))
  .addConditionalEdges(START, (s: G) => {
    switch (s.event?.type) {
      case "START":
        return s.step === "idle" || s.step === "done" || s.step === "failed" ? "start" : "ignore";
      case "PICK_GOAL":
        return "pickGoal";
      case "NEXT":
        return "next";
      case "BACK":
        return s.step === "idle" || s.step === "done" ? "ignore" : "back";
      case "CANCEL":
        return s.step === "idle" ? "ignore" : "cancel";
      case "CONFIRM":
        return "confirm";
      case "RETRY":
        return "retry";
      case "HELP":
        return "help";
      default:
        return "ignore";
    }
  })
  .addEdge("start", END)
  .addEdge("pickGoal", END)
  .addEdge("next", END)
  .addEdge("back", END)
  .addEdge("confirm", END)
  .addEdge("retry", END)
  .addEdge("cancel", END)
  .addEdge("help", END)
  .addEdge("ignore", END)
  .compile();

export async function runFirstMap(
  state: FirstMapState,
  event: FirstMapEvent,
  services: FirstMapServices,
): Promise<FirstMapState> {
  if (state.busy) return state;
  if (event.type === "CANCEL" && state.step === "idle") return { ...INITIAL_FIRST_MAP };
  const out = await graph.invoke({ ...state, event }, { configurable: { services } });
  const clean: FirstMapState = {
    v: 1,
    step: out.step,
    goal: out.goal,
    centerName: out.centerName,
    branches: out.branches,
    history: out.history,
    applyId: out.applyId,
    error: out.error,
    ...(out.busy ? { busy: out.busy } : {}),
  };
  return clean;
}
