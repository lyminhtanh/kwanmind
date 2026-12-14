// LangGraph engine for new-user onboarding (PO-O2/O3, ADR 0111): one invoke
// per event, routing at START by event.type, services via configurable.
// Lazy-loaded by the studio only when the first onboarding event runs.

import { Annotation, END, START, StateGraph } from "@langchain/langgraph/web";
import type { RunnableConfig } from "@langchain/core/runnables";
import { BUILTIN_STYLESHEET_IDS } from "../builtin-stylesheets.ts";
import {
  ONBOARDING_ORDER,
  initialOnboarding,
  type OnboardingErrorCode,
  type OnboardingEvent,
  type OnboardingState,
  type OnboardingStep,
  type OnboardingStepId,
} from "./onboarding.ts";

export interface OnboardingServices {
  applyTheme: (choice: "system" | "light" | "dark" | "contrast") => Promise<void> | void;
  applyStylesheet: (id: string) => Promise<void> | void;
  openSample?: () => Promise<void> | void;
  startFirstMap?: () => Promise<void> | void;
  openTemplateLibrary?: () => Promise<void> | void;
  timeoutMs?: number;
}

const Graph = Annotation.Root({
  step: Annotation<OnboardingState["step"]>(),
  completed: Annotation<OnboardingState["completed"]>(),
  skipped: Annotation<OnboardingState["skipped"]>(),
  themeChoice: Annotation<OnboardingState["themeChoice"]>(),
  stylesheetChoice: Annotation<OnboardingState["stylesheetChoice"]>(),
  sampleViewed: Annotation<boolean>(),
  sampleDismissed: Annotation<boolean>(),
  firstMapStarted: Annotation<boolean>(),
  history: Annotation<OnboardingState["history"]>(),
  error: Annotation<OnboardingErrorCode | null>(),
  collapsed: Annotation<boolean>(),
  busy: Annotation<boolean | undefined>(),
  lang: Annotation<"vi" | "en">(),
  event: Annotation<OnboardingEvent | null>(),
});
type G = typeof Graph.State;
type Update = Partial<G>;

const nextAfter = (step: OnboardingStepId): OnboardingStep =>
  ONBOARDING_ORDER[ONBOARDING_ORDER.indexOf(step) + 1] ?? "done";

const go = (s: G, to: OnboardingStep): Update => ({
  step: to, history: [...s.history, s.step].slice(-20), error: null,
});
const addStep = (arr: OnboardingStepId[], step: OnboardingStepId) =>
  arr.includes(step) ? arr : [...arr, step];
const without = (arr: OnboardingStepId[], step: OnboardingStepId) => arr.filter((x) => x !== step);

async function withTimeout<T>(p: Promise<T> | T, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, rej) => { timer = setTimeout(() => rej(new Error("timeout")), ms); });
  try { const r = await Promise.race([Promise.resolve(p), timeout]); if (timer) clearTimeout(timer); return r; }
  catch (e) { if (timer) clearTimeout(timer); throw e; }
}

const servicesOf = (c: RunnableConfig) => c.configurable?.services as OnboardingServices | undefined;
const fail = (s: G, error: OnboardingErrorCode = "apply"): Update => ({ step: "failed", error, busy: false });

const graph = new StateGraph(Graph)
  .addNode("start", (s: G): Update =>
    s.step === "idle" || s.step === "done" || s.step === "failed"
      ? go({ ...s, history: [] }, "theme")
      : {})
  .addNode("pickTheme", async (s: G, c: RunnableConfig): Promise<Update> => {
    const ev = s.event;
    if (s.step !== "theme" || ev?.type !== "PICK_THEME") return {};
    const svc = servicesOf(c); if (!svc) return fail(s);
    try {
      const ms = svc.timeoutMs ?? 20000;
      await withTimeout(svc.applyTheme(ev.choice), ms);
      return { ...go(s, "stylesheet"), themeChoice: ev.choice, completed: addStep(without(s.completed, "theme"), "theme"), skipped: without(s.skipped, "theme") };
    } catch { return { ...fail(s), themeChoice: ev.choice }; }
  })
  .addNode("pickStylesheet", async (s: G, c: RunnableConfig): Promise<Update> => {
    const ev = s.event;
    if (s.step !== "stylesheet" || ev?.type !== "PICK_STYLESHEET") return {};
    if (!BUILTIN_STYLESHEET_IDS.includes(ev.id)) return {};
    const svc = servicesOf(c); if (!svc) return fail(s);
    try {
      await withTimeout(svc.applyStylesheet(ev.id), svc.timeoutMs ?? 20000);
      // Live preview only: stay on the stylesheet step until explicit NEXT/SKIP.
      return { stylesheetChoice: ev.id, error: null };
    } catch { return { ...fail(s), stylesheetChoice: ev.id }; }
  })
  .addNode("openSample", async (s: G, c: RunnableConfig): Promise<Update> => {
    if (s.step !== "sample" || s.event?.type !== "OPEN_SAMPLE") return {};
    const svc = servicesOf(c);
    try { if (svc?.openSample) await withTimeout(svc.openSample(), svc?.timeoutMs ?? 20000); }
    catch { return fail(s); }
    return { ...go(s, "firstMap"), sampleViewed: true, completed: addStep(without(s.completed, "sample"), "sample"), skipped: without(s.skipped, "sample") };
  })
  .addNode("dismissSample", (s: G): Update => {
    if (s.step !== "sample" || s.event?.type !== "DISMISS_SAMPLE") return {};
    return { ...go(s, "firstMap"), sampleDismissed: true, completed: addStep(without(s.completed, "sample"), "sample"), skipped: without(s.skipped, "sample") };
  })
  .addNode("startFirstMap", async (s: G, c: RunnableConfig): Promise<Update> => {
    if (s.step !== "firstMap" || s.event?.type !== "START_FIRST_MAP") return {};
    const svc = servicesOf(c);
    try { if (svc?.startFirstMap) await withTimeout(svc.startFirstMap(), svc?.timeoutMs ?? 20000); }
    catch { return fail(s); }
    return { ...go(s, "done"), firstMapStarted: true, completed: addStep(without(s.completed, "firstMap"), "firstMap"), skipped: without(s.skipped, "firstMap") };
  })
  .addNode("startFromTemplate", async (s: G, c: RunnableConfig): Promise<Update> => {
    if (s.step !== "firstMap" || s.event?.type !== "START_FROM_TEMPLATE") return {};
    const svc = servicesOf(c);
    try { if (svc?.openTemplateLibrary) await withTimeout(svc.openTemplateLibrary(), svc?.timeoutMs ?? 20000); }
    catch { return fail(s); }
    return { ...go(s, "done"), completed: addStep(without(s.completed, "firstMap"), "firstMap"), skipped: without(s.skipped, "firstMap") };
  })
  .addNode("next", (s: G): Update => {
    if (s.event?.type !== "NEXT") return {};
    if (s.step === "sample" && (s.sampleViewed || s.sampleDismissed)) return go(s, "firstMap");
    if (s.step === "stylesheet" && s.stylesheetChoice)
      return { ...go(s, nextAfter(s.step)), completed: addStep(without(s.completed, "stylesheet"), "stylesheet"), skipped: without(s.skipped, "stylesheet") };
    if (s.step === "theme" || s.step === "stylesheet" || s.step === "firstMap") return go(s, nextAfter(s.step));
    return {};
  })
  .addNode("skip", (s: G): Update => {
    if (s.event?.type !== "SKIP") return {};
    const cur = s.step as OnboardingStepId;
    if (!ONBOARDING_ORDER.includes(cur)) return {};
    const cleared: Update = cur === "theme" ? { themeChoice: null }
      : cur === "stylesheet" ? { stylesheetChoice: null }
      : cur === "sample" ? { sampleViewed: false, sampleDismissed: false }
      : { firstMapStarted: false };
    return { ...go(s, nextAfter(cur)), ...cleared, skipped: addStep(s.skipped, cur), completed: without(s.completed, cur) };
  })
  .addNode("cancel", (s: G): Update => {
    if (s.event?.type !== "CANCEL") return {};
    const curIdx = ONBOARDING_ORDER.indexOf(s.step as OnboardingStepId);
    if (curIdx < 0) return {};
    const remaining = ONBOARDING_ORDER.slice(curIdx);
    return {
      step: "done", error: null,
      skipped: [...new Set([...s.skipped, ...remaining])],
      completed: s.completed.filter((x) => !remaining.includes(x)),
      history: [...s.history, s.step].slice(-20),
    };
  })
  .addNode("back", (s: G): Update => {
    const history = [...s.history]; const to = history.pop();
    if (!to || s.step === "theme") return {};
    return { step: to, history, error: null };
  })
  .addNode("retry", (s: G): Update => {
    if (s.step !== "failed") return {};
    // Return to the step whose choice is recorded but not completed.
    const to: OnboardingStepId = s.themeChoice && !s.completed.includes("theme") ? "theme"
      : s.stylesheetChoice && !s.completed.includes("stylesheet") ? "stylesheet"
      : s.firstMapStarted ? "firstMap" : "sample";
    return { step: to, error: null };
  })
  .addNode("help", (): Update => ({}))
  .addNode("ignore", (): Update => ({}))
  .addConditionalEdges(START, (s: G) => {
    switch (s.event?.type) {
      case "START": return "start";
      case "PICK_THEME": return "pickTheme";
      case "PICK_STYLESHEET": return "pickStylesheet";
      case "OPEN_SAMPLE": return "openSample";
      case "DISMISS_SAMPLE": return "dismissSample";
      case "START_FIRST_MAP": return "startFirstMap";
      case "START_FROM_TEMPLATE": return "startFromTemplate";
      case "NEXT": return "next";
      case "BACK": return s.step === "theme" || s.step === "idle" || s.step === "done" ? "ignore" : "back";
      case "SKIP": return "skip";
      case "CANCEL": return s.step === "idle" || s.step === "done" ? "ignore" : "cancel";
      case "RETRY": return "retry";
      case "HELP": return "help";
      default: return "ignore";
    }
  })
  .addEdge("start", END).addEdge("pickTheme", END).addEdge("pickStylesheet", END)
  .addEdge("openSample", END).addEdge("dismissSample", END).addEdge("startFirstMap", END).addEdge("startFromTemplate", END)
  .addEdge("next", END).addEdge("skip", END).addEdge("cancel", END)
  .addEdge("back", END).addEdge("retry", END).addEdge("help", END).addEdge("ignore", END)
  .compile();

export async function runOnboarding(
  state: OnboardingState,
  event: OnboardingEvent,
  services: OnboardingServices,
): Promise<OnboardingState> {
  if (state.busy) return state;
  if (event.type === "CANCEL" && (state.step === "idle" || state.step === "done")) return state;
  const out = await graph.invoke({ ...state, event }, { configurable: { services } });
  return {
    v: 1,
    step: out.step ?? state.step,
    completed: out.completed ?? [],
    skipped: out.skipped ?? [],
    themeChoice: out.themeChoice ?? null,
    stylesheetChoice: out.stylesheetChoice ?? null,
    sampleViewed: out.sampleViewed === true,
    sampleDismissed: out.sampleDismissed === true,
    firstMapStarted: out.firstMapStarted === true,
    history: out.history ?? [],
    error: out.error ?? null,
    collapsed: out.collapsed === true,
    lang: out.lang ?? state.lang,
    ...(out.busy ? { busy: out.busy } : {}),
  };
}

export { initialOnboarding };
