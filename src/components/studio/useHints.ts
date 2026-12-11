"use client";

import { useEffect, useRef, useState } from "react";

// ADR 0097 L7 (lat 13): hint store + candidate selection + seq/pending
// triggers + activation/timeout effect extracted from mindmap-studio.
// Studio passes trigger inputs and UI texts via args; logic, sig formats,
// the 6s timeout and localStorage key kwanmind.hints.v1 are unchanged.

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

export interface UseHintsTexts {
  hintEdit: string; hintLink: string; lockHint: string; hintChild: string;
  hintAutoMode: string; hintTopdownMode: string; hintBalancedMode: string;
  hintRadialMode: string; hintFreeMode: string; hintOutline: string;
  hintLevel: string; hintLongPress: string; hintDoubleTap: string; hintGrip: string;
}
export interface UseHintsArgs {
  texts: UseHintsTexts;
  editing: number | null;
  linkFrom: number | null;
  view: "map" | "outline";
  mode: string;
  locked: boolean;
  focusMode: boolean;
  showWelcome: boolean;
  hasRootChildren: boolean;
  activeId: string;
  sel: number;
  // Optional studio callbacks (thunks): welcome resolution (ADR 0049) and
  // the balanced/radial first-frame fit stay in studio; the hook only
  // decides when to invoke them. Order preserved: onLearnHint runs first.
  onLearnHint?: (id: HintId) => void;
  onResetHints?: () => void;
  onBalancedFit?: () => void;
}
export interface HintCandidate { id: HintId; sig: string; text: string }

export function useHints(args: UseHintsArgs) {
  const { texts: t } = args;
  const [hintStore, setHintStore] = useState<HintStore>(readHintStore);
  const [activeHint, setActiveHint] = useState<{ id: HintId; sig: string } | null>(null);
  const [suppressedSigs, setSuppressedSigs] = useState<string[]>([]);
  const handledSigRef = useRef<string | null>(null);
  const [modeHintPending, setModeHintPending] = useState<{ mode: string; seq: number } | null>(null);
  const [modeSeq, setModeSeq] = useState(0);
  const [editSeq, setEditSeq] = useState(0);
  const [armSeq, setArmSeq] = useState(0);
  const [outlineSeq, setOutlineSeq] = useState(0);
  const [isTouchCoarse, setIsTouchCoarse] = useState(false);
  const [gripSeq, setGripSeq] = useState(0);
  const levelSeqRef = useRef(0);
  const [levelHintPending, setLevelHintPending] = useState<number | null>(null);
  const [lockHintPending, setLockHintPending] = useState(false);
  const [lockSeq, setLockSeq] = useState(0);
  const prevEditingRef = useRef<number | null>(null);
  const prevLinkRef = useRef<number | null>(null);
  const prevViewRef = useRef<"map" | "outline">("map");
  const lockAttemptedRef = useRef(false);
  const balancedFitSeqRef = useRef(0);
  useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)");
    const sync = () => setIsTouchCoarse(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  useEffect(() => {
    if (args.editing !== null && prevEditingRef.current === null) setEditSeq((n) => n + 1);
    prevEditingRef.current = args.editing;
  }, [args.editing]);
  useEffect(() => {
    if (args.linkFrom !== null && prevLinkRef.current === null) setArmSeq((n) => n + 1);
    prevLinkRef.current = args.linkFrom;
  }, [args.linkFrom]);
  useEffect(() => {
    if (args.view === "outline" && prevViewRef.current !== "outline") setOutlineSeq((n) => n + 1);
    prevViewRef.current = args.view;
  }, [args.view]);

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
    args.onLearnHint?.(id);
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
    args.onResetHints?.();
  };
  const noteLockAttempt = () => {
    if (!args.locked || lockAttemptedRef.current) return;
    lockAttemptedRef.current = true;
    setLockHintPending(true);
  };
  const resetLockAttempt = () => { lockAttemptedRef.current = false; };

  let candidate: HintCandidate | null = null;
  if (!args.focusMode && !args.showWelcome) {
    if (args.editing !== null && hintAvail("edit", `edit:${editSeq}`)) {
      candidate = { id: "edit", sig: `edit:${editSeq}`, text: t.hintEdit };
    } else if (args.linkFrom !== null && hintAvail("crosslink", `link:${armSeq}`)) {
      candidate = { id: "crosslink", sig: `link:${armSeq}`, text: t.hintLink };
    } else if (args.locked && lockHintPending && hintAvail("lock", `lock:${lockSeq}`)) {
      candidate = { id: "lock", sig: `lock:${lockSeq}`, text: t.lockHint };
    } else if (args.view === "map" && !args.hasRootChildren && hintAvail("child", `child:${args.activeId}`)) {
      candidate = { id: "child", sig: `child:${args.activeId}`, text: t.hintChild };
    } else if (
      args.view === "map" &&
      modeHintPending &&
      modeHintPending.mode === args.mode &&
      hintAvail(args.mode as HintId, `mode:${modeHintPending.seq}`)
    ) {
      candidate = {
        id: args.mode as HintId,
        sig: `mode:${modeHintPending.seq}`,
        text: args.mode === "auto" ? t.hintAutoMode : args.mode === "topdown" ? t.hintTopdownMode : args.mode === "balanced" ? t.hintBalancedMode : args.mode === "radial" ? t.hintRadialMode : t.hintFreeMode,
      };
    } else if (args.view === "outline" && !isTouchCoarse && hintAvail("outline", `outline:${outlineSeq}`)) {
      candidate = { id: "outline", sig: `outline:${outlineSeq}`, text: t.hintOutline };
    } else if (levelHintPending !== null && hintAvail("level", `level:${levelHintPending}`)) {
      candidate = { id: "level", sig: `level:${levelHintPending}`, text: t.hintLevel };
    } else if (args.view === "map" && isTouchCoarse && args.sel !== 1 && hintAvail("longpress", `longpress:${args.activeId}`)) {
      candidate = { id: "longpress", sig: `longpress:${args.activeId}`, text: t.hintLongPress };
    } else if (args.view === "outline" && isTouchCoarse && args.sel !== 1 && hintAvail("doubletap", `doubletap:${outlineSeq}:${args.activeId}`)) {
      candidate = { id: "doubletap", sig: `doubletap:${outlineSeq}:${args.activeId}`, text: t.hintDoubleTap };
    } else if (args.view === "outline" && gripSeq > 0 && hintAvail("grip", `grip:${gripSeq}`)) {
      candidate = { id: "grip", sig: `grip:${gripSeq}`, text: t.hintGrip };
    }
  }
  const candidateSig = candidate ? `${candidate.id}:${candidate.sig}` : null;
  useEffect(() => {
    if (!candidate) return;
    if (handledSigRef.current === candidate.sig) return;
    handledSigRef.current = candidate.sig;
    setActiveHint({ id: candidate.id, sig: candidate.sig });
    if (candidate.id !== "crosslink") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      bumpHintShown(candidate.id);
    }
    const sig = candidate.sig;
    const timer = window.setTimeout(() => retireActiveHint(sig), 6000);
    return () => window.clearTimeout(timer);
    // candidateSig identifies the episode; candidate itself is rebuilt each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateSig]);
  // Switching to Balanced/Radial frames the tree once (ADR 0034): fit it
  // like a first load. The fit itself (stage/treeBounds) stays in studio
  // via onBalancedFit; this decides once per pending seq.
  useEffect(() => {
    if ((args.mode !== "balanced" && args.mode !== "radial") || !modeHintPending || modeHintPending.mode !== args.mode) return;
    if (balancedFitSeqRef.current === modeHintPending.seq) return;
    balancedFitSeqRef.current = modeHintPending.seq;
    args.onBalancedFit?.();
    // onBalancedFit is rebuilt each render; modeHintPending only changes
    // via armModeHint, which flips mode in the same commit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [args.mode, modeHintPending]);
  const armModeHint = (m: string) => {
    const seq = modeSeq + 1;
    setModeSeq(seq);
    setModeHintPending({ mode: m, seq });
  };
  const armLevelHint = () => {
    levelSeqRef.current += 1;
    setLevelHintPending(levelSeqRef.current);
  };
  const armLockHintPending = () => setLockHintPending(true);
  const clearLockHintPending = () => setLockHintPending(false);
  const bumpLockSeq = () => setLockSeq((n) => n + 1);
  const bumpGripSeq = () => setGripSeq((n) => n + 1);

  return {
    candidate, modeHintPending,
    armModeHint, armLevelHint, armLockHintPending, clearLockHintPending, bumpLockSeq, bumpGripSeq,
    hintStore, setHintStore,
    activeHint, setActiveHint,
    suppressedSigs, setSuppressedSigs,
    handledSigRef,
    canShowHint, hintAvail, learnHint, dismissHint, noteLockAttempt, resetLockAttempt, lockAttemptedRef,
    endCrosslinkEpisode, bumpHintShown, retireActiveHint, resetHints,
  };
}
