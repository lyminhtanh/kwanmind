"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";
import type { MapState, Topic } from "@/lib/types";
import { expandAncestors, isCollapsedOnlyChange } from "@/lib/mindmap";
import {getTopic, treeNavTarget} from "@/lib/tree";
import {type TopicColor} from "@/lib/topic-color";
import { type LibraryEntry } from "@/lib/library";
import { hasMediaRefs, parseTopicClipboard, type TopicClipboardPayload } from "@/lib/topic-clipboard";
import {
  addChildSession,
  addSiblingSession,
  applyLassoSelect,
  applyPointerSelect,
  beginDefinitionEdit,
  beginEditSession,
  clearLinkFrom,
  endDefinitionEdit,
  setDefinitionDraft,
  toggleLinkFrom,
  applyStoredHistory,
  commitMap,
  createSession,
  deleteSelectedSession,
  finishEditSession,
  pasteTopicSession,
  applyDrop,
  cancelEditSession,
  commitAndAddChildSession,
  commitAndAddSiblingSession,
  commitAndIndentSession,
  commitAndOutdentSession,
  setEditDraft,
  splitTopicSession,
  type DropInput,
  pickTopic,
  replaceAllSession,
  historyCapStatus,
  jumpToSession,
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
  strings: () => { histPersistFailed: string; histCapNearToast: string; mediaNotCopied: string };
  // Host state/effects the moved callbacks need; thunks because the host
  // defines curLang/cloud/clipboard state after calling this hook.
  getCurLang: () => string;
    getNewTopicShape?: () => import("@/lib/types").TopicShape | null;
  clearCloudLastErrorKind: () => void;
  getTopicClip: () => TopicClipboardPayload | null;
  setClipNotice: (msg: string) => void;
  probeSystemClip: () => void;
};
import type { StudioStrings } from "./strings";

// ADR 0097 L6: session state + session/history handlers extracted verbatim
// from MindmapStudio in mindmap-studio.tsx. Behaviour, localStorage keys and
// UI strings unchanged. hist toasts + undo/redo moved in the previous slice;
// commit/finishEdit/pick/paste/findReplaceAll/textOf (plus the named
// add-child/add-sibling/delete wrappers) moved here via LibrarySessionArgs
// thunks (host defines curLang/cloud/clipboard state after this hook runs).
// Remaining in host: only sites needing host state defined after this hook
// runs (presentation restore setters, clipboard snapshot). Edit-draft,
// keyboard-paste payload, drop and restore-selection wrappers above take
// plain args via thunks. This slice moved the
// pure-transform sites via wrappers below: locked-sync, link toggle/clear,
// pointer multi-select, lasso, expand-ancestors, keyboard begin-edit/pick.

export function useLibrarySession(active: LibraryEntry, args: LibrarySessionArgs) {
  // QA C-bottombar #4: stored history must restore on FIRST load too, not
  // only when switching maps mid-session — otherwise after a reload Undo
  // stays disabled even though the persisted edits are on device (ADR 0041).
  const freshSession = (entry: LibraryEntry) => {
    const fresh = createSession(entry.state, entry.locked === true);
    try {
      const raw = window.localStorage.getItem(`kwanmind.history.v1:${entry.id}`);
      if (raw) return applyStoredHistory(fresh, JSON.parse(raw) as StoredHistory);
    } catch { /* corrupt/quota: start RAM-only */ }
    return fresh;
  };
  const activeRef = useRef(active);
  useEffect(() => { activeRef.current = active; }, [active]);
  const [session, setSession] = useState<SessionState>(() => createSession(active.state, active.locked === true));
  const [sessionEntryId, setSessionEntryId] = useState(active.id);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const currentActive = activeRef.current;
      setSession((current) => {
        if (current.editing !== null || current.undoStack.length > 0 || current.redoStack.length > 0) return current;
        try {
          const raw = window.localStorage.getItem(`kwanmind.history.v1:${currentActive.id}`);
          return raw ? applyStoredHistory(current, JSON.parse(raw) as StoredHistory) : current;
        } catch { return current; }
      });
    }, 0);
    return () => window.clearTimeout(t);
  }, [active.id]);
  if (sessionEntryId !== active.id) {
    setSessionEntryId(active.id);
    setSession(freshSession(active));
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
  const commit = (next: MapState) => {
    if (args.locked && !isCollapsedOnlyChange(session.map, next)) args.noteLockAttempt();
    if (!isCollapsedOnlyChange(session.map, next)) args.clearCloudLastErrorKind();
    setSession((s) => commitMap(s, next));
  };
  // Find-and-replace (PO-FR): one commitMap step via the session wrapper;
  // the topic being edited is excluded there and counted as skipped.
  const findReplaceAll = (query: string, replacement: string, exactMatch: boolean) => {
    const result = replaceAllSession(session, args.getCurLang(), query, replacement, exactMatch);
    if (result.session !== session) setSession(result.session);
    return result.stats;
  };
  const textOf = (n: Topic | undefined, lang = args.getCurLang()): string => {
    if (!n) return "";
    return n.text[lang] ?? Object.values(n.text)[0] ?? "";
  };
  const pick = (id: number) => {
    setSession((s) => pickTopic(s, id));
  };
  const syncLocked = (locked: boolean) => {
    setSession((s) => (s.locked === locked ? s : { ...s, locked }));
  };
  const toggleLink = () => { setSession(toggleLinkFrom); };
  const clearLink = () => { setSession(clearLinkFrom); };
  const pointerSelect = (id: number, kind: "single" | "toggle" | "branch"): number[] => {
    const r = applyPointerSelect(session, id, kind);
    setSession(r.session);
    return r.ids;
  };
  const lassoSelect = (rect: Parameters<typeof applyLassoSelect>[1], boxes: Parameters<typeof applyLassoSelect>[2], additive: boolean) => {
    setSession((s) => applyLassoSelect(s, rect, boxes, additive));
  };
  const pickExpanded = (id: number) => {
    setSession((s) => pickTopic({ ...s, map: expandAncestors(s.map, id) }, id));
  };
  const expandAncestorsOf = (id: number) => {
    setSession((s) => ({ ...s, map: expandAncestors(s.map, id) }));
  };
  const beginEditTopic = (id: number) => {
    const lang = args.getCurLang();
    setSession((s) => beginEditSession(s, id, lang));
  };
  const beginEditSelected = () => {
    setSession((s) => beginEditSession(s, s.sel, args.getCurLang()));
  };
  const pickByKeyboard = (key: "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown") => {
    setSession((s) => pickTopic(s, treeNavTarget(s.map, s.sel, key)));
  };
  const finishingRef = useRef(false);
  const guardFinishing = () => {
    finishingRef.current = true;
    window.setTimeout(() => {
      finishingRef.current = false;
    }, 0);
  };
  const finishEdit = () => {
    if (session.editing === null || finishingRef.current) return;
    guardFinishing();
    setSession((s) => finishEditSession(s, args.getCurLang()));
  };
  const pasteTopicsTo = async (parentId: number, at?: { x: number; y: number }, insertAfterId?: number) => {
    let payload = args.getTopicClip();
    try { const sys = await navigator.clipboard?.readText(); const p = sys ? parseTopicClipboard(sys) : null; if (p) payload = p; } catch { /* use memory */ }
    if (!payload) return;
    if (hasMediaRefs(payload)) args.setClipNotice(args.strings().mediaNotCopied);
    setSession((sess) => pasteTopicSession(sess, payload!, parentId, at, insertAfterId));
    args.probeSystemClip();
  };
  const pasteSiblingOf = (nodeId: number) => { const node = getTopic(session.map, nodeId); if (!node || node.id === 1) { void pasteTopicsTo(nodeId); return; } void pasteTopicsTo(node.parent, undefined, node.id); };
  const addChildAndEdit = (parentId: number, at?: { x: number; y: number }) => {
    const lang = args.getCurLang();
    setSession((s) => addChildSession(s, parentId, lang, at, args.getNewTopicShape?.() ?? null));
  };
  const addSiblingAndEdit = (id: number) => {
    const lang = args.getCurLang();
    setSession((s) => addSiblingSession(s, id, lang, args.getNewTopicShape?.() ?? null));
  };
  const deleteSelected = () => {
    setSession(deleteSelectedSession);
  };
  const beginDefinitionEditSession = () => { setSession(beginDefinitionEdit); };
  const endDefinitionEditSession = () => { setSession(endDefinitionEdit); };
  const changeDefinitionDraft = (value: string) => {
    setSession((s) => setDefinitionDraft(s, args.getCurLang(), value));
  };
  const jumpHistory = (i: number) => {
    setSession((s) => jumpToSession(s, i));
  };
  const trimHistory = (ns: SessionState) => {
    setSession(ns);
  };
  const clearHistory = () => {
    try { window.localStorage.removeItem(`kwanmind.history.v1:${active.id}`); } catch { /* quota/unavailable: clear RAM state anyway */ }
    setSession((s) => ({ ...s, undoStack: [], redoStack: [], stepAt: [], redoAt: [], currentAt: undefined }));
    setHistPersistFailed(false);
    setHistoryOpen(false);
  };
  const changeEditDraft = (value: string) => { setSession((s) => setEditDraft(s, value)); };
  const cancelEdit = () => { setSession(cancelEditSession); };
  const splitEdit = (pos: number) => { setSession((s) => splitTopicSession(s, args.getCurLang(), pos)); };
  const commitEditIndent = () => { setSession((s) => commitAndIndentSession(s, args.getCurLang())); };
  const commitEditOutdent = () => { setSession((s) => commitAndOutdentSession(s, args.getCurLang())); };
  const commitEditAddSibling = (shape?: import("@/lib/types").TopicShape | null) => { setSession((s) => commitAndAddSiblingSession(s, args.getCurLang(), shape)); };
  const commitEditAddChild = (shape?: import("@/lib/types").TopicShape | null) => { setSession((s) => commitAndAddChildSession(s, args.getCurLang(), undefined, shape)); };
  const pastePayloadAt = (payload: TopicClipboardPayload, parentId: number, insertAfterId?: number) => { setSession((sess) => pasteTopicSession(sess, payload, parentId, undefined, insertAfterId)); };
  const applyDropSession = (drop: DropInput) => { setSession((s) => applyDrop(s, drop)); };
  const restoreSelection = (r: { sel: number; multi: number[] }) => { setSession((s) => ({ ...s, sel: r.sel, multi: r.multi, editing: null, editDraft: "" })); };
  const redo = () => {
    if (args.locked) {
      args.noteLockAttempt();
      return;
    }
    setSession(redoSession);
  };
  return {
    session, setSession, undo, redo, commit, finishEdit, guardFinishing, pick, syncLocked, toggleLink, clearLink, pointerSelect, lassoSelect, pickExpanded, expandAncestorsOf, beginEditTopic, beginEditSelected, pickByKeyboard, pasteTopicsTo, pasteSiblingOf, changeEditDraft, cancelEdit, splitEdit, commitEditIndent, commitEditOutdent, commitEditAddSibling, commitEditAddChild, pastePayloadAt, applyDropSession, restoreSelection,
    findReplaceAll, textOf, addChildAndEdit, addSiblingAndEdit, deleteSelected,
    beginDefinitionEditSession, endDefinitionEditSession, changeDefinitionDraft,
    historyOpen, setHistoryOpen, jumpHistory, trimHistory, clearHistory,
    HistoryPanelComp,
    histPersistFailed, setHistPersistFailed,
    libSearchText, setLibSearchText,
    libSearchQuery, setLibSearchQuery,
    libColorFilter, setLibColorFilter,
    libSort, setLibSort,
  };
}
