"use client";

import { useEffect, useRef, useState } from "react";

// ADR 0097 L7 (lat 13), slice 1: pure hint-store state extracted from
// mindmap-studio. Candidate selection, triggers (mode/edit/arm/outline/
// level/lock seqs), the activation/timeout effect and all UI strings stay in
// mindmap-studio for a later slice — the e2e hint-sequence guard for that
// behaviour lives in the still-open PR #357 and is not yet on main.

export type HintId = "child" | "auto" | "topdown" | "balanced" | "radial" | "free" | "edit" | "crosslink" | "outline" | "level" | "lock" | "longpress" | "doubletap" | "grip";
export interface HintRec { n: number; off: boolean }
export type HintStore = Record<HintId, HintRec>;

export const HINT_KEY = "kwanmind.hints.v1";
const emptyHintRec = (): HintRec => ({ n: 0, off: false });
export function freshHintStore(): HintStore {
  return { child: emptyHintRec(), auto: emptyHintRec(), topdown: emptyHintRec(), balanced: emptyHintRec(), radial: emptyHintRec(), free: emptyHintRec(), edit: emptyHintRec(), crosslink: emptyHintRec(), outline: emptyHintRec(), level: emptyHintRec(), lock: emptyHintRec(), longpress: emptyHintRec(), doubletap: emptyHintRec(), grip: emptyHintRec() };
}
export function readHintStore(): HintStore {
  try {
    const raw = window.localStorage.getItem(HINT_KEY);
    if (!raw) return freshHintStore();
    const parsed = JSON.parse(raw) as Partial<HintStore>;
    const base = freshHintStore();
    (Object.keys(base) as HintId[]).forEach((k) => {
      const r = parsed[k];
      if (r && typeof r.n === "number") base[k] = { n: Math.max(0, r.n), off: !!r.off };
    });
    return base;
  } catch {
    return freshHintStore();
  }
}

export function useHints() {
  const [hintStore, setHintStore] = useState<HintStore>(readHintStore);
  const [activeHint, setActiveHint] = useState<{ id: HintId; sig: string } | null>(null);
  const [suppressedSigs, setSuppressedSigs] = useState<string[]>([]);
  const handledSigRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HINT_KEY, JSON.stringify(hintStore));
    } catch {
      // Preference only.
    }
  }, [hintStore]);

  const canShowHint = (id: HintId) => {
    const r = hintStore[id];
    if (r.off) return false;
    return id === "crosslink" ? r.n < 2 : r.n < 3;
  };
  const hintAvail = (id: HintId, sig: string) =>
    !suppressedSigs.includes(sig) && (canShowHint(id) || activeHint?.sig === sig);
  const learnHint = (id: HintId) => {
    setActiveHint(null);
    setHintStore((st) => (st[id].off ? st : { ...st, [id]: { n: st[id].n, off: true } }));
  };
  const dismissHint = (id: HintId) => learnHint(id);
  const endCrosslinkEpisode = (completed: boolean) => {
    setHintStore((st) => {
      const n = st.crosslink.n + 1;
      return { ...st, crosslink: { n, off: completed || n >= 2 || st.crosslink.off } };
    });
    if (completed) setActiveHint(null);
  };
  // Show-count increment for a non-crosslink hint when it becomes active.
  const bumpHintShown = (id: HintId) => {
    setHintStore((st) => (st[id].off ? st : { ...st, [id]: { n: st[id].n + 1, off: st[id].off } }));
  };
  const retireActiveHint = (sig: string) => {
    setActiveHint((cur) => (cur?.sig === sig ? null : cur));
    setSuppressedSigs((arr) => (arr.includes(sig) ? arr : [...arr, sig]));
  };
  const resetHints = () => {
    setHintStore(freshHintStore());
    setSuppressedSigs([]);
    setActiveHint(null);
    handledSigRef.current = null;
  };

  return {
    hintStore, setHintStore,
    activeHint, setActiveHint,
    suppressedSigs, setSuppressedSigs,
    handledSigRef,
    canShowHint, hintAvail, learnHint, dismissHint,
    endCrosslinkEpisode, bumpHintShown, retireActiveHint, resetHints,
  };
}
