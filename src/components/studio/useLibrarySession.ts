"use client";

import { useEffect, useState, type ComponentType } from "react";
import type { LibraryEntry, TopicColor } from "@/lib/mindmap";
import {
  applyStoredHistory,
  createSession,
  serializeHistory,
  type SessionState,
  type StoredHistory,
} from "@/lib/studio";
import type { StudioStrings } from "./strings";

// ADR 0097 L6 (lát 7): session state + self-contained session/history handlers
// extracted verbatim from MindmapStudio in mindmap-studio.tsx. Behaviour,
// localStorage keys and UI strings unchanged. The remaining session/history
// surface stays in the host for a later slice: histWarnedRef/histQuotaRef and
// their cap/quota toasts, jumpToSession wiring, and all commit/undo/redo/edit
// session callbacks (they depend on host state such as curLang/t).

export function useLibrarySession(active: LibraryEntry) {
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
  return {
    session, setSession,
    historyOpen, setHistoryOpen,
    HistoryPanelComp,
    histPersistFailed, setHistPersistFailed,
    libSearchText, setLibSearchText,
    libSearchQuery, setLibSearchQuery,
    libColorFilter, setLibColorFilter,
    libSort, setLibSort,
  };
}
