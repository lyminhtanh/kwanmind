// Pure editing-session state for one map: selection, text editing,
// cross-link mode, and undo/redo history. Every function takes a
// SessionState and returns a new one (unchanged input on no-ops), so the
// composite operations the studio component used to inline — delete with
// selection fallback, split-topic, drop-to-reparent, history snapshots —
// are unit-testable without a browser. The component owns everything
// browser-bound: rendering, pointer visuals, persistence, keyboard wiring.

import {NODE_W, addSibling, addTopic, isCollapsedOnlyChange, moveTopic, outlineIndentParentId, outlineOutdentParentId, removeTopics, reorderTopic, setCollapsed, setDefinition, setPosition, setText} from "./mindmap.ts";
import {cloneState} from "./tree.ts";
import {childrenOf, descendantsOf, getTopic} from "./tree.ts";
import { NODE_H } from "./node-size.ts";
import { applyFindReplace, countFindReplace, type FindReplaceStats, listFindMatches, type FindMatchTopic } from "./outline-search.ts";
import type { MapState, TopicShape } from "./types.ts";
import { pasteTopicBranch, type TopicClipboardPayload } from "./topic-clipboard.ts";

export interface SessionState {
  map: MapState;
  sel: number;
  multi: number[];
  editing: number | null;
  editDraft: string;
  /** True when the editor opens on a brand-new topic whose sample text starts selected. */
  editSelectAll: boolean;
  linkFrom: number | null;
  undoStack: MapState[];
  redoStack: MapState[];
  /** History timeline (ADR 0041): stepAt[i] is when undoStack[i]'s successor became current. */
  stepAt?: number[];
  redoAt?: number[];
  currentAt?: number;
  /** True between focusing the definition box and blurring it. */
  defSnapDone: boolean;
  /** Editing lock gate (PO-LK): content changes are refused while true. */
  locked?: boolean;
  /** ADR 0041 amend: per-map in-RAM step cap (60 default / 120 opt-in); persisted cap stays 60. */
  historyRamCap?: number;
}

export function createSession(map: MapState, locked = false): SessionState {
  return {
    map,
    sel: 1,
    multi: [1],
    editing: null,
    editDraft: "",
    editSelectAll: false,
    linkFrom: null,
    undoStack: [],
    redoStack: [],
    defSnapDone: false,
    locked,
  };
}

function pushUndo(s: SessionState, base: MapState, now = Date.now()): SessionState {
  const cap = Math.max(1, Math.min(120, s.historyRamCap ?? HISTORY_MAX_STEPS));
  return {
    ...s,
    undoStack: [...s.undoStack.slice(-(cap - 1)), cloneState(base)],
    stepAt: [...(s.stepAt ?? []).slice(-(cap - 1)), now],
    redoStack: [],
    redoAt: [],
    currentAt: now,
  };
}

/** Apply a new map as one undoable step. */
export function commitMap(s: SessionState, next: MapState, now?: number): SessionState {
  if (next === s.map) return s;
  if (s.locked && !isCollapsedOnlyChange(s.map, next)) return s;
  return { ...pushUndo(s, s.map, now), map: next };
}

/** Topics a find-and-replace must leave alone: the one being edited. */
function findReplaceExcludeIds(s: SessionState): number[] {
  return s.editing === null ? [] : [s.editing];
}

/**
 * Live preview for find-and-replace (PO-FR6): exactly what
 * `replaceAllSession` would change. Locked sessions preview nothing.
 */
export function countFindReplaceSession(
  s: SessionState,
  lang: string,
  query: string,
  replacement: string,
  exactMatch: boolean,
): FindReplaceStats {
  if (s.locked) return { occurrences: 0, topics: 0, skipped: 0 };
  return countFindReplace(s.map, lang, query, replacement, exactMatch, findReplaceExcludeIds(s));
}

/** Navigable matches for find-and-replace next/prev: the topics
 *  `replaceAllSession` would change, in preorder. Locked sessions none. */
export function findMatchesSession(
  s: SessionState,
  lang: string,
  query: string,
  replacement: string,
  exactMatch: boolean,
): FindMatchTopic[] {
  if (s.locked) return [];
  return listFindMatches(s.map, lang, query, replacement, exactMatch, findReplaceExcludeIds(s));
}

/**
 * Replace-all as one undoable step (PO-FR7/FR10): the topic being
 * edited is excluded and counted as skipped, selection/multi/linkFrom
 * carry over untouched, and a batch with nothing to change returns the
 * session by reference (no undo step spent). Locked sessions refuse.
 */
export function replaceAllSession(
  s: SessionState,
  lang: string,
  query: string,
  replacement: string,
  exactMatch: boolean,
): { session: SessionState; stats: FindReplaceStats } {
  if (s.locked) return { session: s, stats: { occurrences: 0, topics: 0, skipped: 0 } };
  const result = applyFindReplace(s.map, lang, query, replacement, exactMatch, findReplaceExcludeIds(s));
  const { state, ...stats } = result;
  if (state === s.map) return { session: s, stats };
  return { session: commitMap(s, state), stats };
}

export function undoSession(s: SessionState): SessionState {
  const prev = s.undoStack[s.undoStack.length - 1];
  if (!prev) return s;
  const at = s.stepAt?.[s.stepAt.length - 1];
  return {
    ...s,
    map: prev,
    undoStack: s.undoStack.slice(0, -1),
    stepAt: (s.stepAt ?? []).slice(0, -1),
    redoStack: [...s.redoStack, cloneState(s.map)],
    redoAt: [...(s.redoAt ?? []), s.currentAt ?? at ?? 0],
    currentAt: at,
    editing: null,
    editSelectAll: false,
  };
}

export function redoSession(s: SessionState): SessionState {
  const next = s.redoStack[s.redoStack.length - 1];
  if (!next) return s;
  const at = s.redoAt?.[s.redoAt.length - 1];
  return {
    ...s,
    map: next,
    undoStack: [...s.undoStack, cloneState(s.map)],
    stepAt: [...(s.stepAt ?? []), s.currentAt ?? at ?? 0],
    redoStack: s.redoStack.slice(0, -1),
    redoAt: (s.redoAt ?? []).slice(0, -1),
    currentAt: at,
    editing: null,
    editSelectAll: false,
  };
}

export type HistoryKind = "added" | "removed" | "text" | "moved" | "changed" | "initial";
export type HistoryChangeKind = "added" | "removed" | "text" | "def" | "icon" | "shape" | "color" | "url" | "due" | "done" | "recur" | "moved" | "media" | "links";
export type HistoryCounts = Partial<Record<HistoryChangeKind, number>>;
export interface HistoryEntry { index: number; at: number | undefined; kind: HistoryKind; counts?: HistoryCounts; topicText?: string; beforeText?: string; afterText?: string; isCurrent: boolean; isFuture: boolean; }

function topicTextOf(m: MapState, id: number): string {
  const t = getTopic(m, id);
  if (!t) return "";
  return t.text.vi ?? t.text[m.langs[0] ?? ""] ?? Object.values(t.text)[0] ?? "";
}

const langMapEq = (a: Record<string,string>, b: Record<string,string>) => JSON.stringify(a)===JSON.stringify(b);

/** Full diff counts per change type between consecutive snapshots (ADR 0041). */
export function diffHistoryCounts(prev: MapState, next: MapState): HistoryCounts {
  const counts: HistoryCounts = {};
  const bump = (k: HistoryChangeKind) => { counts[k] = (counts[k] ?? 0) + 1; };
  const pm = new Map(prev.nodes.map((n) => [n.id, n]));
  const nm = new Map(next.nodes.map((n) => [n.id, n]));
  for (const n of next.nodes) if (!pm.has(n.id)) bump("added");
  for (const n of prev.nodes) if (!nm.has(n.id)) bump("removed");
  for (const n of next.nodes) {
    const o = pm.get(n.id); if (!o) continue;
    if (!langMapEq(o.text, n.text)) bump("text");
    if (!langMapEq(o.def, n.def)) bump("def");
    if ((o.icon ?? null) !== (n.icon ?? null)) bump("icon");
    if ((o.shape ?? null) !== (n.shape ?? null)) bump("shape");
    if ((o.color ?? null) !== (n.color ?? null)) bump("color");
    if ((o.url ?? null) !== (n.url ?? null)) bump("url");
    if ((o.due ?? null) !== (n.due ?? null)) bump("due");
    if ((o.rpt ?? null) !== (n.rpt ?? null)) bump("recur");
    else if (((o.due ?? null) !== (n.due ?? null)) && n.rpt) bump("recur");
    if ((o.done ?? null) !== (n.done ?? null)) bump("done");
    if (o.parent !== n.parent) bump("moved");
    if (JSON.stringify(o.image ?? null) !== JSON.stringify(n.image ?? null) || JSON.stringify(o.attachments ?? null) !== JSON.stringify(n.attachments ?? null)) bump("media");
  }
  const linkKey = (l: {from:number;to:number}) => `${Math.min(l.from,l.to)}-${Math.max(l.from,l.to)}`;
  const pl = new Set(prev.links.map(linkKey)), nl = new Set(next.links.map(linkKey));
  let linkDiff = 0;
  for (const k of nl) if (!pl.has(k)) linkDiff++;
  for (const k of pl) if (!nl.has(k)) linkDiff++;
  if (linkDiff) counts.links = linkDiff;
  return counts;
}

/** Label a step from the full diff (ADR 0041): primary kind kept for
 *  single-type steps; multi-type steps are "changed" with counts so the
 *  panel can summarise every type instead of only the first. */
export function diffHistoryLabel(prev: MapState, next: MapState): { kind: HistoryKind; counts: HistoryCounts; topicText?: string; beforeText?: string; afterText?: string } {
  const counts = diffHistoryCounts(prev, next);
  const keys = Object.keys(counts) as HistoryChangeKind[];
  if (keys.length === 1) {
    const k = keys[0];
    const pm = new Map(prev.nodes.map((n) => [n.id, n]));
    if (k === "added") for (const n of next.nodes) if (!pm.has(n.id)) { const tx = topicTextOf(next, n.id); return { kind: "added", counts, topicText: tx, afterText: tx }; }
    if (k === "removed") { const nm = new Map(next.nodes.map((n) => [n.id, n])); for (const n of prev.nodes) if (!nm.has(n.id)) { const tx = topicTextOf(prev, n.id); return { kind: "removed", counts, topicText: tx, beforeText: tx }; } }
    if (k === "text") for (const n of next.nodes) { const o = pm.get(n.id)!; if (!langMapEq(o.text,n.text)) { const ot = o.text.vi ?? Object.values(o.text)[0] ?? ""; const nt = n.text.vi ?? Object.values(n.text)[0] ?? ""; return { kind: "text", counts, topicText: nt, beforeText: ot, afterText: nt }; } }
    if (k === "moved") for (const n of next.nodes) if (pm.get(n.id)!.parent !== n.parent) return { kind: "moved", counts, topicText: topicTextOf(next, n.id) };
  }
  return { kind: "changed", counts };
}

/** Chronological timeline: undoStack oldest→current→redo (next first). Index = jump target. */
export function historyTimeline(s: SessionState): HistoryEntry[] {
  const states = [...s.undoStack, s.map, ...[...s.redoStack].reverse()];
  const ats: (number | undefined)[] = [...(s.stepAt ?? []), s.currentAt, ...[...(s.redoAt ?? [])].reverse()];
  const cur = s.undoStack.length;
  return states.map((st, i) => {
    if (i === 0) return { index: i, at: ats[i], kind: "initial" as const, topicText: topicTextOf(st, 1) || undefined, isCurrent: i === cur, isFuture: i > cur };
    const d = diffHistoryLabel(states[i - 1], st);
    return { index: i, at: ats[i], kind: d.kind, counts: d.counts, topicText: d.topicText, beforeText: d.beforeText, afterText: d.afterText, isCurrent: i === cur, isFuture: i > cur };
  });
}

/** Jump to any timeline index via undo/redo only (ADR 0041); locked sessions refuse. */
export function jumpToSession(s: SessionState, index: number): SessionState {
  if (s.locked || !Number.isInteger(index)) return s;
  const cur = s.undoStack.length;
  const total = s.undoStack.length + 1 + s.redoStack.length;
  if (index < 0 || index >= total || index === cur) return s;
  let out = s;
  if (index < cur) for (let i = 0; i < cur - index; i++) out = undoSession(out);
  else for (let i = 0; i < index - cur; i++) out = redoSession(out);
  return out;
}

export const HISTORY_MAX_STEPS = 60;
export const HISTORY_MAX_BYTES = 5_000_000;
export interface StoredHistory { undo: { at: number; map: MapState }[]; redo: { at: number; map: MapState }[]; currentAt: number }

/** Serialize device-local history, evicting oldest whole steps past 60 / ~5MB (FIFO). */
export function serializeHistory(s: SessionState): StoredHistory {
  const data: StoredHistory = {
    undo: s.undoStack.map((m, i) => ({ at: (s.stepAt ?? [])[i] ?? 0, map: m })),
    redo: s.redoStack.map((m, i) => ({ at: (s.redoAt ?? [])[i] ?? 0, map: m })),
    currentAt: s.currentAt ?? 0,
  };
  const total = () => data.undo.length + data.redo.length;
  while (total() > HISTORY_MAX_STEPS && (data.redo.length ? data.redo.shift() : data.undo.shift())) { /* FIFO */ }
  while (total() > 1 && JSON.stringify(data).length > HISTORY_MAX_BYTES) {
    if (!data.redo.shift() && !data.undo.shift()) break;
  }
  return data;
}

export const HISTORY_WARN_STEPS = 48;
export const HISTORY_WARN_BYTES = 4_000_000;
export const HISTORY_TRIM_KEEP = 30;
export interface HistoryCapStatus { steps: number; bytes: number; ramCap: number; near: boolean; atCap: boolean; }
/** ADR 0041 amend: 80% warning tier (>=48 steps or >=4MB serialized); atCap = FIFO evicting. */
export function historyCapStatus(s: SessionState, serializedBytes?: number): HistoryCapStatus {
  const steps = s.undoStack.length + s.redoStack.length;
  const bytes = serializedBytes ?? JSON.stringify(serializeHistory(s)).length;
  const ramCap = s.historyRamCap ?? HISTORY_MAX_STEPS;
  return { steps, bytes, ramCap, near: steps >= HISTORY_WARN_STEPS || bytes >= HISTORY_WARN_BYTES, atCap: steps >= ramCap || bytes > HISTORY_MAX_BYTES };
}
/** Keep only the newest `keep` undo steps (current map untouched); redo cleared. */
export function trimHistory(s: SessionState, keep = HISTORY_TRIM_KEEP): SessionState {
  const k = Math.max(0, Math.floor(keep));
  return { ...s, undoStack: s.undoStack.slice(-k), stepAt: (s.stepAt ?? []).slice(-k), redoStack: [], redoAt: [] };
}

export function applyStoredHistory(s: SessionState, data: StoredHistory): SessionState {
  if (!data || !Array.isArray(data.undo) || !Array.isArray(data.redo)) return s;
  const valid = (e: { map?: unknown }) => validHistoryMap(e?.map);
  return {
    ...s, editing: null, editSelectAll: false,
    undoStack: data.undo.filter(valid).slice(-HISTORY_MAX_STEPS).map((e) => cloneState(e.map as MapState)),
    stepAt: data.undo.filter(valid).slice(-HISTORY_MAX_STEPS).map((e) => e.at ?? 0),
    redoStack: data.redo.filter(valid).slice(0, HISTORY_MAX_STEPS).map((e) => cloneState(e.map as MapState)),
    redoAt: data.redo.filter(valid).slice(0, HISTORY_MAX_STEPS).map((e) => e.at ?? 0),
    currentAt: data.currentAt ?? undefined,
  };
}
function validHistoryMap(v: unknown): v is MapState {
  const m = v as MapState;
  return !!m && Array.isArray(m.nodes) && m.nodes.length > 0 && Array.isArray(m.langs);
}

export function pickTopic(s: SessionState, id: number): SessionState {
  if (!getTopic(s.map, id) || (s.sel === id && s.multi.length === 1 && s.multi[0] === id)) {
    return s;
  }
  return { ...s, sel: id, multi: [id] };
}

/**
 * Selection for a pointer press. Returns the next session plus the ids a
 * drag should carry (toggle-off drags the clicked topic alone).
 */
export function applyPointerSelect(
  s: SessionState,
  id: number,
  kind: "single" | "toggle" | "branch",
): { session: SessionState; ids: number[] } {
  if (kind === "branch") {
    const ids = [id, ...descendantsOf(s.map, id)];
    return { session: { ...s, sel: id, multi: ids }, ids };
  }
  if (kind === "toggle") {
    const next = s.multi.includes(id)
      ? s.multi.filter((x) => x !== id)
      : [...s.multi, id];
    const effective = next.length ? next : [id];
    return {
      session: { ...s, sel: id, multi: effective },
      ids: effective.includes(id) ? effective : [id],
    };
  }
  return { session: pickTopic(s, id), ids: [id] };
}

export interface LassoBox {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LassoRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * Selection for a lasso drag over empty canvas (ADR 0034). `boxes` are the
 * currently visible topics in preorder with their canvas-space boxes; any
 * box touching the normalized rect is selected (partial overlap counts).
 * Additive unions with the current `multi` (preorder, deduped); an empty
 * frame leaves the session untouched. `sel` becomes the first hit in
 * preorder. Selection only — never a commitMap/undo step.
 */
export function applyLassoSelect(
  s: SessionState,
  rect: LassoRect,
  boxes: LassoBox[],
  additive: boolean,
): SessionState {
  const x1 = Math.min(rect.x, rect.x + rect.w);
  const x2 = Math.max(rect.x, rect.x + rect.w);
  const y1 = Math.min(rect.y, rect.y + rect.h);
  const y2 = Math.max(rect.y, rect.y + rect.h);
  const hits = boxes
    .filter((b) => b.x < x2 && b.x + b.w > x1 && b.y < y2 && b.y + b.h > y1)
    .map((b) => b.id);
  if (!hits.length) return s;
  if (!additive) return { ...s, sel: hits[0], multi: hits };
  const hitSet = new Set(hits);
  const oldSet = new Set(s.multi);
  const inBoxes = new Set(boxes.map((b) => b.id));
  const merged = boxes.map((b) => b.id).filter((id) => hitSet.has(id) || oldSet.has(id));
  for (const id of s.multi) if (!inBoxes.has(id) && !merged.includes(id)) merged.push(id);
  return { ...s, sel: hits[0], multi: merged };
}

/** Toggle cross-link mode: armed from the selection, or cleared. */
export function toggleLinkFrom(s: SessionState): SessionState {
  return { ...s, linkFrom: s.linkFrom === null ? s.sel : null };
}

export function clearLinkFrom(s: SessionState): SessionState {
  return s.linkFrom === null ? s : { ...s, linkFrom: null };
}

export function normalizeEditDraft(value: string): string {
  return value.replace(/[\r\n]+/g, " ");
}

export function isImeComposing(e: { isComposing?: boolean; keyCode?: number }): boolean {
  return !!e.isComposing || e.keyCode === 229;
}

/** The draft text shown in the inline editor. */
export function setEditDraft(s: SessionState, value: string): SessionState {
  return { ...s, editDraft: normalizeEditDraft(value) };
}

function textIn(s: SessionState, id: number, lang: string): string {
  const topic = getTopic(s.map, id);
  if (!topic) return "";
  return topic.text[lang] ?? Object.values(topic.text)[0] ?? "";
}

export function beginEditSession(s: SessionState, id: number, lang: string): SessionState {
  if (s.locked || !getTopic(s.map, id)) return s;
  const picked = pickTopic(s, id);
  return { ...picked, editing: id, editDraft: textIn(s, id, lang), editSelectAll: false };
}

function draftCommittedMap(s: SessionState, lang: string): MapState {
  if (s.editing === null) return s.map;
  const value = normalizeEditDraft(s.editDraft).trim();
  if (!value || value === textIn(s, s.editing, lang)) return s.map;
  return setText(s.map, s.editing, lang, value);
}

function openedNewTopic(s: SessionState, id: number, lang: string): SessionState {
  return {
    ...s,
    sel: id,
    multi: [id],
    editing: id,
    editDraft: textIn(s, id, lang),
    editSelectAll: true,
  };
}

export function addChildSession(
  s: SessionState,
  parentId: number,
  lang: string,
  at?: { x: number; y: number },
  shape?: TopicShape | null,
): SessionState {
  if (s.locked) return s;
  const added = addTopic(s.map, parentId, lang, undefined, shape);
  if (added.id < 0) return s;
  const next = at
    ? setPosition(added.state, added.id, at.x - NODE_W / 2, at.y - NODE_H / 2)
    : added.state;
  const committed = commitMap(s, next);
  return openedNewTopic(committed, added.id, lang);
}

/** Paste a copied branch as ONE undo step (ADR 0052); selects the first pasted root, no edit mode. Locked refuses (commitMap). */
export function pasteTopicSession(
  s: SessionState, payload: TopicClipboardPayload, parentId: number, at?: { x: number; y: number }, insertAfterId?: number,
): SessionState {
  if (s.locked) return s;
  let seq = 0;
  const { state, firstId } = pasteTopicBranch(s.map, payload, parentId, () => `att-${Date.now().toString(36)}-${seq++}`, insertAfterId);
  if (firstId === null || state === s.map) return s;
  const next = at ? setPosition(state, firstId, at.x - NODE_W / 2, at.y - NODE_H / 2) : state;
  const committed = commitMap(s, next);
  if (committed === s) return s;
  return { ...committed, sel: firstId, multi: [firstId], editing: null, editSelectAll: false };
}

export function addSiblingSession(
  s: SessionState,
  id: number,
  lang: string,
  shape?: TopicShape | null,
): SessionState {
  if (s.locked) return s;
  const added = addSibling(s.map, id, lang, undefined, shape);
  if (added.id < 0) return s;
  const committed = commitMap(s, added.state);
  return openedNewTopic(committed, added.id, lang);
}

export function commitAndAddChildSession(
  s: SessionState,
  lang: string,
  at?: { x: number; y: number },
  shape?: TopicShape | null,
): SessionState {
  if (s.editing === null) return addChildSession(s, s.sel, lang, at, shape);
  const baseMap = draftCommittedMap(s, lang);
  const added = addTopic(baseMap, s.editing, lang, undefined, shape);
  if (added.id < 0) return finishEditSession(s, lang);
  const next = at
    ? setPosition(added.state, added.id, at.x - NODE_W / 2, at.y - NODE_H / 2)
    : added.state;
  const committed = commitMap({ ...s, editing: null, editSelectAll: false }, next);
  return openedNewTopic(committed, added.id, lang);
}

export function commitAndAddSiblingSession(s: SessionState, lang: string, shape?: TopicShape | null): SessionState {
  if (s.editing === null) return addSiblingSession(s, s.sel, lang, shape);
  const baseMap = draftCommittedMap(s, lang);
  const added = addSibling(baseMap, s.editing, lang, undefined, shape);
  if (added.id < 0) return finishEditSession(s, lang);
  const committed = commitMap({ ...s, editing: null, editSelectAll: false }, added.state);
  return openedNewTopic(committed, added.id, lang);
}

/** ADR 0072: Esc while editing discards the draft, keeping previous text. */
export function cancelEditSession(s: SessionState): SessionState {
  if (s.editing === null) return s;
  return { ...s, editing: null, editSelectAll: false };
}

function commitAndRestructureSession(s: SessionState, lang: string, dir: 1 | -1): SessionState {
  if (s.locked || s.editing === null) return s;
  const id = s.editing;
  const baseMap = draftCommittedMap(s, lang);
  const par = dir === 1 ? outlineIndentParentId(baseMap, id) : outlineOutdentParentId(baseMap, id);
  const moved = par === null ? baseMap : moveTopic(baseMap, id, par);
  const committed = moved === s.map && baseMap === s.map ? s : commitMap({ ...s, editing: null, editSelectAll: false }, moved);
  if (committed === s) return { ...s, editing: id, editDraft: textIn(s, id, lang), editSelectAll: false };
  return { ...committed, sel: id, multi: [id], editing: id, editDraft: textIn(committed, id, lang), editSelectAll: false };
}
/** ADR 0072: Tab while editing commits then indents the edited topic (stay editing). */
export function commitAndIndentSession(s: SessionState, lang: string): SessionState { return commitAndRestructureSession(s, lang, 1); }
/** ADR 0072: Shift+Tab while editing commits then outdents the edited topic (stay editing). */
export function commitAndOutdentSession(s: SessionState, lang: string): SessionState { return commitAndRestructureSession(s, lang, -1); }

/** End inline editing, committing the trimmed draft as one undoable step. */
export function finishEditSession(s: SessionState, lang: string): SessionState {
  if (s.editing === null) return s;
  const value = normalizeEditDraft(s.editDraft).trim();
  const base = { ...s, editing: null, editSelectAll: false };
  if (!value || value === textIn(base, s.editing, lang)) return base;
  return commitMap(base, setText(base.map, s.editing, lang, value));
}

/**
 * Alt+Enter while editing (ADR 0072, Map only): keep text before the cursor on this topic,
 * move the rest to a new sibling and edit that. One undoable step.
 */
export function splitTopicSession(
  s: SessionState,
  lang: string,
  cursorPos: number,
): SessionState {
  if (s.locked || s.editing === null || s.editing === 1) return s;
  const id = s.editing;
  const draft = normalizeEditDraft(s.editDraft);
  const left = draft.slice(0, cursorPos).trim() || textIn(s, id, lang);
  const right = draft.slice(cursorPos).trim();
  const withText = setText(s.map, id, lang, left);
  const added = addSibling(withText, id, lang, right || "Ý mới");
  if (added.id < 0) return s;
  const committed = commitMap(s, added.state);
  return {
    ...committed,
    sel: added.id,
    multi: [added.id],
    editing: added.id,
    editDraft: right || textIn({ ...s, map: added.state }, added.id, lang),
    editSelectAll: !right,
  };
}

/** Delete the selection (never the root); selection falls back to the parent. */
export function deleteSelectedSession(s: SessionState): SessionState {
  if (s.locked) return s;
  const ids = s.multi.filter((id) => id !== 1);
  if (!ids.length) return s;
  const firstParent = getTopic(s.map, ids[0])?.parent ?? 1;
  const nextSel = ids.includes(firstParent) ? 1 : firstParent;
  const committed = commitMap(s, removeTopics(s.map, ids));
  return { ...committed, sel: nextSel, multi: [nextSel], linkFrom: null };
}

/** First focus into the definition box snapshots history exactly once. */
export function beginDefinitionEdit(s: SessionState): SessionState {
  if (s.defSnapDone) return s;
  return { ...pushUndo(s, s.map), defSnapDone: true };
}

export function endDefinitionEdit(s: SessionState): SessionState {
  return s.defSnapDone ? { ...s, defSnapDone: false } : s;
}

/** Typing in the definition box changes the map without its own undo step. */
export function setDefinitionDraft(
  s: SessionState,
  lang: string,
  value: string,
): SessionState {
  return { ...s, map: setDefinition(s.map, s.sel, lang, value) };
}

export interface DropInput {
  ids: number[];
  /** Topic dropped onto, or null for empty space. */
  targetId: number | null;
  /** Drag offset in map coordinates (free-form moves only). */
  dx: number;
  dy: number;
  free: boolean;
  /** Auto layout only: sibling to insert before, or null for the end. */
  reorderBeforeId?: number | null;
}

/**
 * Decide a finished drag: dropped on a topic → re-parent the dragged
 * branches there; free-form on empty space → move by the offset; auto
 * layout on empty space → reorder a single dragged topic among siblings.
 */
export function applyDrop(s: SessionState, drop: DropInput): SessionState {
  if (s.locked) return s;
  const dragged = new Set(drop.ids);
  if (drop.targetId !== null && !dragged.has(drop.targetId)) {
    const tops = drop.ids.filter(
      (id) => !dragged.has(getTopic(s.map, id)?.parent ?? -1),
    );
    let next = s.map;
    for (const id of tops) next = moveTopic(next, id, drop.targetId);
    next = setCollapsed(next, drop.targetId, false);
    return next === s.map ? s : commitMap(s, next);
  }
  if (!drop.free) {
    if (drop.ids.length !== 1) return s;
    const id = drop.ids[0];
    const next = reorderTopic(s.map, id, drop.reorderBeforeId ?? null);
    if (next === s.map) return s;
    const parent = getTopic(s.map, id)?.parent ?? 0;
    const before = childrenOf(s.map, parent).map((c) => c.id).join(",");
    const after = childrenOf(next, parent).map((c) => c.id).join(",");
    return before === after ? s : commitMap(s, next);
  }
  let next = s.map;
  for (const id of drop.ids) {
    const orig = getTopic(s.map, id);
    if (orig) next = setPosition(next, id, orig.x + drop.dx, orig.y + drop.dy);
  }
  return next === s.map ? s : commitMap(s, next);
}
