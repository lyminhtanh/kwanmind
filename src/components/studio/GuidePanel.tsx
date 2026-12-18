"use client";

import { useEffect, useRef, useState } from "react";
import {
  parseCommand,
  type FirstMapState,
  type GoalId,
} from "@/lib/guide/first-map";
import { GUIDE_PASSAGES, nearestGuideTitles, searchGuide } from "@/lib/guide/passages";
import { askGuideModel, hasGuideAiConfig } from "@/lib/guide/ai-guide";
import { matchDriveIntent, type DriveEvent, type DriveState } from "@/lib/guide/flow/drive-flow";
import { GuideSetupCard } from "./GuideSetupCard";
import { Shortcuts } from "./Shortcuts";
import { GuideDriveCard } from "./GuideDriveCard";
import type { StudioStrings, UiLang } from "./strings";
import { Sprout } from "./Sprout";
import { foldForSearch } from "@/lib/outline-search";

interface Props {
  t: StudioStrings;
  ui: UiLang;
  flow: FirstMapState;
  busy: boolean;
  resetNotice: boolean;
  reviewLines: string[];
  currentRootName: string;
  onClose: () => void;
  onStart: () => void;
  onPickGoal: (goal: GoalId) => void;
  onNextCenter: (name: string) => void;
  onNextBranches: (branches: string[]) => void;
  onBack: () => void;
  onCancel: () => void;
  onConfirm: () => void;
  onRetry: () => void;
  locked?: boolean;
  /** Pre-seeded question (ADR 0074 Phase 1 coach entry points). */
  seedQuery?: string | null;
  driveState?: DriveState;
  driveBusy?: boolean;
  onDriveEvent?: (event: DriveEvent) => void;
  /** Re-enable smart hints (was in the old static help dialog). */
  onShowHintsAgain?: () => void;
}

interface Bubble {
  role: "user" | "guide";
  text: string;
  sources?: string[];
  warning?: boolean;
  chips?: string[];
}

const STEP_ORDER = ["goal", "center", "branches", "review"] as const;

export function GuidePanel({
  t,
  ui,
  flow,
  busy,
  resetNotice,
  reviewLines,
  currentRootName,
  onClose,
  onStart,
  onPickGoal,
  onNextCenter,
  onNextBranches,
  onBack,
  onCancel,
  onConfirm,
  onRetry,
  locked = false,
  seedQuery = null,
  driveState,
  driveBusy = false,
  onDriveEvent,
  onShowHintsAgain,
}: Props) {
  const [messages, setMessages] = useState<Bubble[]>([{ role: "guide", text: t.guideGreeting }]);
  const [input, setInput] = useState("");
  const [topicFilter, setTopicFilter] = useState("");
  const [kbInset, setKbInset] = useState(0);
  const [setupOpen, setSetupOpen] = useState(false);
  const [setupDismissed, setSetupDismissed] = useState<boolean>(() => {
    try { return window.localStorage.getItem("kwanmind.guideSetupSkipped.v1") === "1"; } catch { return false; }
  });
  const seededRef = useRef(false);
  const [askPending, setAskPending] = useState(false);
  const [, setCfgTick] = useState(0);
  const configured = hasGuideAiConfig();
  const gripStartY = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => setKbInset(Math.max(0, window.innerHeight - vv.height));
    vv.addEventListener("resize", onResize);
    return () => vv.removeEventListener("resize", onResize);
  }, []);
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, flow.step]);

  const push = (b: Bubble) => setMessages((m) => [...m, b]);

  const submit = (raw: string) => {
    const text = raw.trim();
    if (!text || busy) return;
    push({ role: "user", text });
    setInput("");
    const cmdAny = parseCommand(text);
    if (cmdAny === "CANCEL" && flow.step !== "idle" && flow.step !== "done") {
      onCancel();
      push({ role: "guide", text: t.guideCancelled });
      return;
    }
    if (cmdAny === "HELP" && flow.step !== "idle" && flow.step !== "done") {
      push({ role: "guide", text: t.guideHelpText });
      return;
    }
    if (flow.step === "center" || flow.step === "branches") {
      const cmd = parseCommand(text);
      if (cmd === "CANCEL") {
        onCancel();
        push({ role: "guide", text: t.guideCancelled });
        return;
      }
      if (cmd === "BACK") {
        onBack();
        return;
      }
      if (cmd === "HELP") {
        push({ role: "guide", text: t.guideHelpText });
        return;
      }
      if (flow.step === "center") onNextCenter(text);
      else onNextBranches(text.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 3));
      return;
    }
    if (onDriveEvent && matchDriveIntent(text)) {
      onDriveEvent({ type: "OPEN" });
      return;
    }
    const hits = searchGuide(text, ui);
    if (!hits.length) {
      push({
        role: "guide",
        text: `${t.noGuide} ${t.noGuideHint}`,
        chips: nearestGuideTitles(text, ui, 3),
      });
      return;
    }
    setAskPending(true);
    void askGuideModel(
      text,
      hits.map((h) => ({ id: h.passage.id, title: h.title, text: h.body })),
      ui,
    )
      .then((ai) => {
        if (ai) {
          const titles = ai.used
            .map((id) => hits.find((h) => h.passage.id === id)?.title)
            .filter((x): x is string => Boolean(x));
          push({ role: "guide", text: ai.answer, sources: titles, warning: true });
        } else {
          push({ role: "guide", text: hits[0].body, sources: hits.map((h) => h.title) });
        }
      })
      .finally(() => setAskPending(false));
  };

  useEffect(() => {
    if (!seedQuery || seededRef.current) return;
    seededRef.current = true;
    submit(seedQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedQuery]);
  const stepIndex = STEP_ORDER.indexOf(flow.step as (typeof STEP_ORDER)[number]);
  const suggestions =
    flow.goal === "plan"
      ? t.branchesPlan.split("|")
      : flow.goal === "ideas"
        ? t.branchesIdeas.split("|")
        : t.branchesLearn.split("|");
  const normalizedTopicFilter = foldForSearch(topicFilter.trim());
  const filterActive = normalizedTopicFilter.length > 0;
  const filteredPassages = GUIDE_PASSAGES.filter((passage) =>
    !filterActive ||
    foldForSearch(passage.titleVi).includes(normalizedTopicFilter) ||
    foldForSearch(passage.titleEn).includes(normalizedTopicFilter),
  );

  return (
    <div className="km-guidewrap">
      <button className="km-guide-scrim" aria-label={t.closePanel} onClick={onClose} />
      <section
        className="km-guide"
        role="dialog"
        aria-label={t.guideAssistant}
        style={kbInset > 0 ? { bottom: kbInset } : undefined}
      >
        <div className="km-guidehead">
          <div className="km-gripwrap">
            <button
              type="button"
              className="km-sheetgrip"
              aria-label={t.sheetGrip}
              onPointerDown={(e) => {
                gripStartY.current = e.clientY;
                e.currentTarget.setPointerCapture(e.pointerId);
              }}
              onPointerUp={(e) => {
                if (gripStartY.current !== null && e.clientY - gripStartY.current > 80) onClose();
                gripStartY.current = null;
              }}
              onPointerCancel={() => {
                gripStartY.current = null;
              }}
            >
              <span className="km-sheetbar" aria-hidden="true" />
            </button>
          </div>
          <Sprout className="lg" />
          <b>{t.guideAssistant}</b>
          <button
            type="button"
            className="km-railclose"
            aria-label={t.closePanel}
            title={t.closePanel}
            onClick={onClose}
          >
            <span aria-hidden="true">{"×"}</span>
          </button>
        </div>
        <div className="km-guidefilter">
          <input
            type="search"
            value={topicFilter}
            placeholder={t.guideFilterPlaceholder}
            aria-label={t.guideFilterLabel}
            onChange={(event) => setTopicFilter(event.target.value)}
          />
          {topicFilter ? (
            <button type="button" onClick={() => setTopicFilter("")}>{t.guideFilterClear}</button>
          ) : null}
        </div>
        <div className="km-guidemsgs" ref={scrollRef}>
          {resetNotice ? <p className="km-lb">{t.guideResetNotice}</p> : null}
          {messages.map((m, i) => (
            <div key={i} className={`km-guidebubble ${m.role}`}>
              <span>{m.text}</span>
              {m.sources?.length ? (
                <span className="km-guidesources">
                  {t.sourcesLabel}: {m.sources.join(", ")}
                </span>
              ) : null}
              {m.warning ? <span className="km-guidesources">{t.aiWarning}</span> : null}
              {m.chips?.length ? (
                <span className="km-guidechips">
                  {m.chips.map((c) => (
                    <button key={c} type="button" onClick={() => submit(c)}>
                      {c}
                    </button>
                  ))}
                </span>
              ) : null}
            </div>
          ))}
          {busy || askPending ? <p className="km-lb">{t.guideBusy}</p> : null}
          {!configured && !setupOpen && !setupDismissed ? (
            <span className="km-guidesetupfoot">
              <button type="button" onClick={() => setSetupOpen(true)}>
                {t.setupAi}
              </button>
              <button
                type="button"
                onClick={() => {
                  try { window.localStorage.setItem("kwanmind.guideSetupSkipped.v1", "1"); } catch { /* private mode */ }
                  setSetupDismissed(true);
                }}
              >
                {t.setupAiDismiss}
              </button>
            </span>
          ) : null}
          {setupOpen ? (
            <GuideSetupCard
              t={t}
              onCloseSetup={() => setSetupOpen(false)}
              onConfiguredChange={() => setCfgTick((n) => n + 1)}
            />
          ) : null}
          {driveState && driveState.step === "idle" && onDriveEvent ? (
            <button type="button" onClick={() => onDriveEvent({ type: "OPEN" })}>
              {t.driveCardTitle}
            </button>
          ) : null}
          {driveState && onDriveEvent ? (
            <GuideDriveCard t={t} state={driveState} busy={driveBusy} onEvent={onDriveEvent} />
          ) : null}
          {setupOpen ? null : flow.step !== "idle" && flow.step !== "done" ? (
            <StepCard
              key={`${flow.step}-${flow.applyId ?? ""}`}
              t={t}
              flow={flow}
              busy={busy}
              stepIndex={stepIndex}
              suggestions={suggestions}
              currentRootName={currentRootName}
              reviewLines={reviewLines}
              onPickGoal={onPickGoal}
              onNextCenter={onNextCenter}
              onNextBranches={onNextBranches}
              onBack={onBack}
              onCancel={onCancel}
              onConfirm={onConfirm}
              onRetry={onRetry}
              locked={locked}
            />
          ) : flow.step === "idle" ? (
            <div className="km-stepcard">
              <button type="button" onClick={onStart} disabled={busy}>
                {t.startFirstMap}
              </button>
            </div>
          ) : (
            <div className="km-stepcard">
              <p>{t.guideDone}</p>
              <button type="button" onClick={onClose}>
                {t.closePanel}
              </button>
            </div>
          )}
          <div className="km-guidetopics">
            {!filterActive ? (
              <details open>
                <summary>{t.shortcutsSection}</summary>
                <Shortcuts ui={ui} />
                {onShowHintsAgain ? (
                  <button type="button" onClick={onShowHintsAgain}>{t.showHintsAgain}</button>
                ) : null}
              </details>
            ) : null}
            {filteredPassages.map((p) => (
              <details key={`${p.id}-${filterActive ? "filtered" : "all"}`} open={filterActive || undefined}>
                <summary>{ui === "vi" ? p.titleVi : p.titleEn}</summary>
                <p>{ui === "vi" ? p.bodyVi : p.bodyEn}</p>
              </details>
            ))}
            {filterActive && !filteredPassages.length ? <p className="km-guidefilterempty" role="status">{t.guideFilterEmpty}</p> : null}
          </div>
        </div>
        <form
          className="km-guideform"
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <input
            type="text"
            value={input}
            placeholder={t.howtoPlaceholder}
            aria-label={t.howtoLabel}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" disabled={busy || askPending || !input.trim()}>
            {t.askBtn}
          </button>
        </form>
      </section>
    </div>
  );
}

function StepCard({
  t,
  flow,
  busy,
  stepIndex,
  suggestions,
  currentRootName,
  reviewLines,
  onPickGoal,
  onNextCenter,
  onNextBranches,
  onBack,
  onCancel,
  onConfirm,
  onRetry,
  locked = false,
}: {
  t: StudioStrings;
  flow: FirstMapState;
  busy: boolean;
  stepIndex: number;
  suggestions: string[];
  currentRootName: string;
  reviewLines: string[];
  onPickGoal: (g: GoalId) => void;
  onNextCenter: (name: string) => void;
  onNextBranches: (branches: string[]) => void;
  onBack: () => void;
  onCancel: () => void;
  onConfirm: () => void;
  onRetry: () => void;
  locked?: boolean;
}) {
  const [centerDraft, setCenterDraft] = useState(flow.centerName ?? currentRootName);
  // QA F (2026-12-13): suggestions are placeholders only — never prefill them
  // as drafts, or untouched suggestions get submitted as user branches.
  const [branchDrafts, setBranchDrafts] = useState<string[]>(
    [0, 1, 2].map((i) => flow.branches[i] ?? ""),
  );
  const goals: { id: GoalId; label: string }[] = [
    { id: "learn", label: t.goalLearn },
    { id: "plan", label: t.goalPlan },
    { id: "ideas", label: t.goalIdeas },
  ];
  return (
    <div className="km-stepcard">
      {stepIndex >= 0 ? (
        <div className="km-lb">
          {t.stepOf.replace("{n}", String(stepIndex + 1)).replace("{total}", "4")}
        </div>
      ) : null}
      {flow.step === "goal" ? (
        <>
          <p>{t.goalPrompt}</p>
          <div className="km-stepgoals">
            {goals.map((g) => (
              <button key={g.id} type="button" disabled={busy} onClick={() => onPickGoal(g.id)}>
                {g.label}
              </button>
            ))}
          </div>
        </>
      ) : null}
      {flow.step === "center" ? (
        <>
          <p>{t.centerPrompt}</p>
          <input
            type="text"
            value={centerDraft}
            aria-label={t.centerPrompt}
            onChange={(e) => setCenterDraft(e.target.value)}
          />
        </>
      ) : null}
      {flow.step === "branches" ? (
        <>
          <p>{t.branchesPrompt}</p>
          {branchDrafts.map((v, i) => (
            <input
              key={i}
              type="text"
              value={v}
              placeholder={suggestions[i] ?? ""}
              aria-label={`${t.branchesPrompt} ${i + 1}`}
              onChange={(e) =>
                setBranchDrafts((d) => d.map((x, j) => (j === i ? e.target.value : x)))
              }
            />
          ))}
        </>
      ) : null}
      {flow.step === "review" ? (
        <>
          <b>{t.reviewTitle}</b>
          {locked ? <p className="km-lb">{t.lockedReviewHint}</p> : null}
          {reviewLines.map((line, i) => (
            <div key={i}>{line}</div>
          ))}
        </>
      ) : null}
      {flow.step === "failed" ? (
        <>
          <p>{t.guideFailed}</p>
          {flow.error ? <p className="km-lb">{flow.error}</p> : null}
        </>
      ) : null}
      <div className="km-stepactions">
        {flow.step !== "goal" ? (
          <button type="button" disabled={busy} onClick={onBack}>
            {t.backBtn}
          </button>
        ) : null}
        <button type="button" disabled={busy} onClick={onCancel}>
          {t.cancel}
        </button>
        {flow.step === "center" ? (
          <button type="button" disabled={busy} onClick={() => onNextCenter(centerDraft)}>
            {t.nextBtn}
          </button>
        ) : null}
        {flow.step === "branches" ? (
          <button type="button" disabled={busy} onClick={() => onNextBranches(branchDrafts)}>
            {t.nextBtn}
          </button>
        ) : null}
        {flow.step === "review" ? (
          <button type="button" disabled={busy || locked} onClick={onConfirm}>
            {t.confirmBtn}
          </button>
        ) : null}
        {flow.step === "failed" ? (
          <button type="button" disabled={busy} onClick={onRetry}>
            {t.retryBtn}
          </button>
        ) : null}
      </div>
    </div>
  );
}
