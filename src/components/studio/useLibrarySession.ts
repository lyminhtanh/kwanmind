"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import type { LibraryEntry, TopicColor } from "@/lib/mindmap";
import {
  applyStoredHistory,
  createSession,
  historyCapStatus,
  redoSession,
  serializeHistory,
  undoSession,
  type SessionState,
  type StoredHistory,
} from "@/lib/studio";

export type LibrarySessionArgs = {
  locked: boolean;
  noteLockAttempt: () => void;
  feedback: (msg: string, err: boolean) => void;
  // Thunk: host strings (t) are defined after this hook is called.
  strings: () => { histPersistFailed: string; histCapNearToast: string };
};
import type { StudioStrings } from "./strings";

// ADR 0097 L6 (lát 7): session state + self-contained session/history handlers
// extracted verbatim from MindmapStudio in mindmap-studio.tsx. Behaviour,
// localStorage keys and UI strings unchanged. The remaining session/history
// surface stays in the host for a later slice: jumpToSession wiring and the
// commit/edit/pick/paste callbacks (they depend on host state such as
// curLang and many host setters). histWarnedRef/histQuotaRef, their
// cap/quota toasts, and undo/redo moved here in the next slice via
// LibrarySessionArgs (thunks avoid TDZ: host defines t/ioFeedback later).

export function useLibrarySession(active: LibraryEntry, args: LibrarySessionArgs) {
  const [session, setSession] = useState<SessionState>(() => createSession(active.state, active.locked === true));
  const [sessionEntryId, setSessionEntryId] = useState(active.id);
  if (sessionEntryId !== active.id) {
    setSessionEntryId(active.id);
    let fresh = createSession(active.state, active.locked === true);
    try {
      const raw = window.localStorage.getItem(`kwanmind.history.v1:${active.id}`);
      if (raw) fresh = applyStoredHistory(fresh, JSON.parse(raw) as StoredHistory);
    } catch { /* corrupt/quota: start RAM-only */ }
    setSession(fresh);
  }
  const [historyOpen, setHistoryOpen] = useState(false);
  const [HistoryPanelComp, setHistoryPanelComp] = useState<ComponentType<{ t: StudioStrings; session: SessionState; mapName: string; persistFailed?: boolean; onJump: (i:number)=>void; onClear: ()=>void; onTrim: (s: SessionState)=>void; onClose: ()=>void }> | null>(null);
  const [histPersistFailed, setHistPersistFailed] = useState(false);
  useEffect(() => {
    if (!historyOpen || HistoryPanelComp) return;
    let alive = true;
    void import("./HistoryPanel").then((m) => { if (alive) setHistoryPanelComp(() => m.default); });
    return () => { alive = false; };
  }, [historyOpen, HistoryPanelComp]);
  // Device-local history persistence (ADR 0041 amend): quota fail is reported (once), RAM history continues.
  useEffect(() => {
    if (!session.undoStack.length && !session.redoStack.length) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- quota state mirrors the failed save
    try { window.localStorage.setItem(`kwanmind.history.v1:${active.id}`, JSON.stringify(serializeHistory(session))); setHistPersistFailed(false); }
    catch { setHistPersistFailed(true); }
  }, [session.undoStack, session.redoStack, session.currentAt, active.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // Thư viện search/filter/sort: session-only host state (unlike libFolders, no localStorage) so they survive panel unmount.
  const [libSearchText, setLibSearchText] = useState("");
  const [libSearchQuery, setLibSearchQuery] = useState("");
  const [libColorFilter, setLibColorFilter] = useState<TopicColor | null>(null);
  const [libSort, setLibSort] = useState<"recent" | "name">("recent");
  const histWarnedRef = useRef<string | null>(null);
  const histQuotaRef = useRef<string | null>(null);
  // ADR 0041 amend: quota-fail toast once per map/session; near-cap toast once until below 70%.
  useEffect(() => {
    if (!histPersistFailed) return;
    const key = `quota:${active.id}`;
    if (histQuotaRef.current === key) return;
    histQuotaRef.current = key;
    args.feedback(args.strings().histPersistFailed, true);
  }, [histPersistFailed, active.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const st = historyCapStatus(session);
    const key = `cap:${active.id}`;
    if (st.steps < Math.floor(st.ramCap * 0.7) && histWarnedRef.current === key) histWarnedRef.current = null;
    if (!st.near || histWarnedRef.current === key) return;
    histWarnedRef.current = key;
    args.feedback(args.strings().histCapNearToast.replace("{n}", String(st.steps)).replace("{cap}", String(st.ramCap)), true);
  }, [session.undoStack.length, session.redoStack.length, active.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const undo = () => {
    if (args.locked) {
      args.noteLockAttempt();
      return;
    }
    setSession(undoSession);
  };
  const redo = () => {
    if (args.locked) {
      args.noteLockAttempt();
      return;
    }
    setSession(redoSession);
  };
  return {
    session, setSession, undo, redo,
    historyOpen, setHistoryOpen,
    HistoryPanelComp,
    histPersistFailed, setHistPersistFailed,
    libSearchText, setLibSearchText,
    libSearchQuery, setLibSearchQuery,
    libColorFilter, setLibColorFilter,
    libSort, setLibSort,
  };
}
