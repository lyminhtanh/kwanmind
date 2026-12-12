"use client";

import { useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from "react";
import type { MapState } from "../../lib/types";
import {getTopic} from "../../lib/tree.ts";
import { type LayoutMode } from "../../lib/layout-mode.ts";
import { presentationNextBranchIndex, type PresentationStep } from "../../lib/presentation";
import type { UiLang } from "./strings";
import type { SessionState } from "../../lib/studio";

export interface PresentationSession {
  snapshotState: MapState;
  maxLevel: number;
  collapsedAtEntry: number[];
  lang: string;
  steps: PresentationStep[];
  scopeRootId: number | null;
  scopeKind: "whole" | "branch" | "topic";
  mode: LayoutMode;
  restore: PresentationRestore;
}

export interface PresentationRestore {
  zoom: number;
  scrollLeft: number;
  scrollTop: number;
  sel: number;
  multi: number[];
  view: "map" | "outline";
  focusMode: boolean;
  railOpen: boolean;
  ui: UiLang;
  curSel: string | null;
}

export interface PresentationRestoreDeps {
  zoomRef: RefObject<number>;
  setZoomLevel: Dispatch<SetStateAction<number>>;
  setSession: Dispatch<SetStateAction<SessionState>>;
  setView: Dispatch<SetStateAction<"map" | "outline">>;
  setFocusMode: Dispatch<SetStateAction<boolean>>;
  setRailOverride: (open: boolean) => void;
  setUiOverride: (ui: UiLang) => void;
  setCurSel: Dispatch<SetStateAction<string | null>>;
  presentRestoreScrollRef: RefObject<{ left: number; top: number } | null>;
}

/** Teardown order is load-bearing: zoom+session+view setters, then scroll pending for the post-render effect. */
export function applyPresentationRestore(r: PresentationRestore, d: PresentationRestoreDeps) {
  (d.zoomRef as { current: number }).current = r.zoom;
  d.setZoomLevel(r.zoom);
  d.setSession((s) => ({ ...s, sel: r.sel, multi: r.multi, editing: null, editDraft: "" }));
  d.setView(r.view);
  d.setFocusMode(r.focusMode);
  d.setRailOverride(r.railOpen);
  d.setUiOverride(r.ui);
  d.setCurSel(r.curSel);
  d.presentRestoreScrollRef.current = r.view === "map" ? { left: r.scrollLeft, top: r.scrollTop } : null;
}

export function usePresentation(args: {
  activeId: string;
  zoomLevel: number;
  view: "map" | "outline";
  stageRef: RefObject<HTMLDivElement | null>;
  frameStep: (index: number) => void;
  restoreDeps: Omit<PresentationRestoreDeps, "presentRestoreScrollRef">;
}) {
const { activeId, zoomLevel, view, stageRef, frameStep, restoreDeps } = args;
const [presentation, setPresentation] = useState<PresentationSession | null>(null);
const [presentIndex, setPresentIndex] = useState(0);
const [presentNotesOn, setPresentNotesOn] = useState(false);
const [presentChromeVisible, setPresentChromeVisible] = useState(true);
const [presentAnimMs, setPresentAnimMs] = useState(0);
const presentationRef = useRef<PresentationSession | null>(null);
const presentResumeEntryRef = useRef(activeId);
const presentResumeRef = useRef<Map<string, number | null>>(new Map());
useEffect(() => {
  if (presentResumeEntryRef.current !== activeId) {
    presentResumeEntryRef.current = activeId;
    presentResumeRef.current.clear();
  }
}, [activeId]);
const presentChromeTimerRef = useRef<number | null>(null);
const presentAnimTokenRef = useRef(0);
const presentTouchRef = useRef<{ x: number; y: number; id: number; onNode: boolean } | null>(null);
const presentRestoreScrollRef = useRef<{ left: number; top: number } | null>(null);
useEffect(() => {
  presentationRef.current = presentation;
});
const pokePresentChrome = () => {
  setPresentChromeVisible(true);
  if (presentChromeTimerRef.current !== null) window.clearTimeout(presentChromeTimerRef.current);
  presentChromeTimerRef.current = window.setTimeout(() => setPresentChromeVisible(false), 3000);
};

const goPresentStep = (next: number) => {
  const sess = presentationRef.current;
  if (!sess) return;
  setPresentIndex(Math.max(0, Math.min(sess.steps.length, next)));
  setPresentNotesOn(false); // notes are per-step (Ghi chú người trình bày); never leak to next step
  pokePresentChrome();
};

const goPresentNextBranch = () => {
  const sess = presentationRef.current;
  if (!sess) return;
  const idx = presentationNextBranchIndex(sess.snapshotState, sess.steps, presentIndex, sess.scopeRootId);
  if (idx >= sess.steps.length) return; // last branch: blocked no-op, never ends the walk
  goPresentStep(idx);
};

const exitPresentation = () => {
  const sess = presentationRef.current;
  if (!sess) return;
  // ADR 0087 section 4: remember last topic step per map+scope, session-only.
  const lastStep = sess.steps[Math.min(presentIndex, sess.steps.length - 1)];
  presentResumeRef.current.set(
    `${activeId}:${sess.scopeRootId ?? "all"}`,
    lastStep?.kind === "topic" ? lastStep.topicId : null,
  );
  presentationRef.current = null;
  presentAnimTokenRef.current += 1;
  setPresentation(null);
  setPresentNotesOn(false);
  if (document.fullscreenElement) {
    try {
      void document.exitFullscreen().catch(() => undefined);
    } catch {
      // Already leaving fullscreen; state restore continues regardless.
    }
  }
  applyPresentationRestore(sess.restore, { ...restoreDeps, presentRestoreScrollRef });
};

const handlePresentKey = (e: KeyboardEvent) => {
  const sess = presentationRef.current;
  if (!sess) return;
  pokePresentChrome();
  if (e.key === "Escape") {
    e.preventDefault();
    // Leaving browser fullscreen (Esc) stays in presentation in-app; a second Esc (non-fullscreen) exits.
    if (document.fullscreenElement) {
      try { void document.exitFullscreen().catch(() => undefined); } catch { exitPresentation(); }
      return;
    }
    exitPresentation();
    return;
  }
  const ae = document.activeElement as HTMLElement | null;
  if (
    (e.key === " " || e.key === "Enter") &&
    ae &&
    (ae.dataset?.kmPresentExit !== undefined || ae.dataset?.kmPresentAgain !== undefined)
  ) {
    return;
  }
  if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " " || e.key === "Enter") {
    e.preventDefault();
    goPresentStep(presentIndex + 1);
  } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
    e.preventDefault();
    goPresentStep(presentIndex - 1);
  } else if (e.key === "Home") {
    e.preventDefault();
    goPresentStep(0);
  } else if (e.key === "End") {
    e.preventDefault();
    goPresentStep(sess.steps.length - 1);
  } else if ((e.key === "b" || e.key === "B") && !e.metaKey && !e.ctrlKey && !e.altKey) {
    e.preventDefault();
    goPresentNextBranch();
  } else if ((e.key === "n" || e.key === "N") && !e.metaKey && !e.ctrlKey && !e.altKey) {
    const step = sess.steps[Math.min(presentIndex, sess.steps.length - 1)];
    if (step.kind === "topic") {
      const topic = getTopic(sess.snapshotState, step.topicId);
      const def = topic ? (topic.def[sess.lang] ?? topic.def[sess.snapshotState.langs[0]] ?? "").trim() : "";
      void def; setPresentNotesOn((v) => !v);
    }
  }
};
useEffect(() => {
  if (presentation) frameStep(presentIndex);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [presentation, presentIndex]);

useEffect(() => {
  if (!presentation) return;
  // eslint-disable-next-line react-hooks/set-state-in-effect -- show the bar immediately on entry, then the 3s timer owns it
  pokePresentChrome();
  const poke = () => pokePresentChrome();
  window.addEventListener("pointermove", poke);
  window.addEventListener("pointerdown", poke);
  return () => {
    window.removeEventListener("pointermove", poke);
    window.removeEventListener("pointerdown", poke);
    if (presentChromeTimerRef.current !== null) window.clearTimeout(presentChromeTimerRef.current);
  };
}, [presentation]);

useEffect(() => {
  const onFs = () => {
    if (!presentationRef.current) return;
    // Leaving fullscreen stays in presentation in-app (silent fallback stage); only Exit/Esc-outside-fullscreen ends it.
    frameStep(presentIndex);
    pokePresentChrome();
  };
  document.addEventListener("fullscreenchange", onFs);
  return () => document.removeEventListener("fullscreenchange", onFs);
  // eslint-disable-next-line react-hooks/exhaustive-deps
}, [presentation, presentIndex]);

useEffect(() => {
  if (presentation) return;
  const pend = presentRestoreScrollRef.current;
  const stage = stageRef.current;
  if (!pend || !stage) return;
  stage.scrollLeft = pend.left;
  stage.scrollTop = pend.top;
  presentRestoreScrollRef.current = null;
}, [presentation, zoomLevel, view]);

  return {
    presentation, setPresentation,
    presentIndex, setPresentIndex,
    presentNotesOn, setPresentNotesOn,
    presentChromeVisible, setPresentChromeVisible,
    presentAnimMs, setPresentAnimMs,
    presentationRef, presentResumeRef, presentChromeTimerRef, presentAnimTokenRef, presentTouchRef, presentRestoreScrollRef,
    pokePresentChrome, goPresentStep, goPresentNextBranch, exitPresentation, handlePresentKey,
  };
}
