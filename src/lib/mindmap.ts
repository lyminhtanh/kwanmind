// Pure mind-map logic. No DOM, no React: every function takes a MapState
// and returns a new one, so the same rules run in the UI and in unit tests.
// The file format is the lesson-mindmap JSON shape (ADR 0003).

import { TOPIC_ICON_IDS, type TopicIconId } from "./topic-icon-paths.ts";
import { getTopic, childrenOf, treeNavTarget, descendantsOf, hiddenDescendantCount, topicSubtreeText, rootsOf, cloneState } from "./tree.ts";
import { searchOutlineDetailed } from "./outline-search.ts";
import { patch } from "./patch.ts";
// ADR 0097 slice 21: balancedLayoutOne lives in ./balanced-layout.ts;


import { NODE_H, nodeSizeFor } from "./node-size.ts";
import type { NodeSizeOptions } from "./node-size.ts";
// ADR 0097 slice 13: LayoutMode/normalizeLayoutMode/topicSize live in
// ./layout-mode.ts; import them from there (no re-export here).
// ADR 0097 slice 19: autoLayoutOne lives in ./auto-layout.ts; import it
// from there (no re-export here).
// ADR 0097 slice 22/24: radialLayoutOne/RADIAL_RING_GAP and the radialLayout
// wrapper live in ./radial-layout.ts; import them from there (no re-export here).
// ADR 0097 slice 18: blankState/mapTitle/libraryFromMap/sampleLibrary/
// SAMPLE_FILE/sampleState live in ./sample.ts; import them from there
// (no re-export here).
import {
  ATTACHMENTS_MAX_PER_TOPIC,
  NODE_IMAGE_H,
  sanitizeAttachments,
  sanitizeAttachment,
  sanitizeNodeImage,
} from "./node-media.ts";
import type {
  AttachmentRef,
  NodeImageRef,
  TopicInputImage,
} from "./node-media.ts";

// ADR 0097 L3: shared types live in ./types.ts; imported for internal use only (barrel re-export cut).
import { TOPIC_SHAPE_IDS, type TopicShape, type Topic, type MapState, type NodeRole } from "./types.ts";


import {
  TOPIC_COLOR_IDS,
  DEFAULT_TOPIC_COLOR,
  normalizeTopicColor,
  topicColorsInState,
  topicColorDimmedIds,
  stateHasTopicColor,
} from "./topic-color.ts";
import type { TopicColor } from "./topic-color.ts";

export const NODE_RADIUS = 14;
/** Pure outline radius for (w,h,shape): rounded=token, rect=0, pill=min/2. */
export function topicShapeRadius(width: number, height: number, shape: TopicShape | null | undefined): number {
  if (shape === "rect") return 0;
  if (shape === "pill") return Math.min(width, height) / 2;
  return Math.min(NODE_RADIUS, width / 2, height / 2);
}
/** ADR 0110: effective shape = topic's own shape if set, else the active
 *  preset's defaultShape. Single source for screen, PNG and PDF. */
export function effectiveShape(
  topic: Pick<Topic, "shape"> | TopicShape | null | undefined,
  preset: TopicShape | { defaultShape: TopicShape } | null | undefined,
): TopicShape {
  const own = topic && typeof topic === "object" ? topic.shape : topic;
  if (own === "rounded" || own === "rect" || own === "pill") return own;
  const dflt = preset && typeof preset === "object" ? preset.defaultShape : preset;
  return dflt === "rect" || dflt === "pill" ? dflt : "rounded";
}
/** ADR 0146: a preset's default Hình dạng is uniform — the SAME shape and
 *  corner radius at every level (root/branch/leaf). Pure: radius derives
 *  only from the effective shape (topic `s` override wins, else preset
 *  default), never from depth. */
export function presetUniformRadius(
  width: number, height: number,
  topic: Pick<Topic, "shape"> | TopicShape | null | undefined,
  preset: TopicShape | { defaultShape: TopicShape } | null | undefined,
): number {
  return topicShapeRadius(width, height, effectiveShape(topic, preset));
}
/** ADR 0110 section 2: one-time normalisation on first preset change after
 *  the fix: topics stamped with shape === old preset's defaultShape become
 *  null (follow-preset); any other explicit shape is kept. Idempotent; same
 *  state reference when nothing matches. */
export function normalizePresetStampedShapes(state: MapState, oldDefaultShape: TopicShape): MapState {
  if (!oldDefaultShape || !state.nodes.some((n) => n.shape === oldDefaultShape)) return state;
  return { ...state, nodes: state.nodes.map((n) => (n.shape === oldDefaultShape ? { ...n, shape: null } : n)) };
}
/** Extra horizontal inset for pill so text clears the curved ends. */
export function topicShapeInset(shape: TopicShape | null | undefined): number {
  return shape === "pill" ? 14 : 0;
}




export const NODE_W = 200;
export const MIN_LEVEL = 1;
export const MAX_LEVEL = 3;

/** Role from tree structure, not the lesson-depth `level` field (ADR 0061,
 *  amended ADR 0068): root := parent===0 (any root, not only id 1); branch :=
 *  parent is a root. Without `state` the legacy single-root fallback
 *  (parent===1) keeps old 1-arg callers correct. */
export function nodeRole(topic: Topic, state?: MapState): NodeRole {
  if (topic.parent === 0) return "root";
  if (state) {
    const parent = getTopic(state, topic.parent);
    return parent && parent.parent === 0 ? "branch" : "leaf";
  }
  return topic.parent === 1 ? "branch" : "leaf";
}


/** Search matches hidden by the detail cap (ADR 0083): same matching rules
 *  as searchOutline (folded query, only-unfinished) but over topics below
 *  the cap, ignoring collapsed branches like search does. */
export function countHiddenSearchMatches(
  state: MapState,
  maxLevel: number,
  foldedQuery: string,
  onlyUnfinished: boolean,
  textOf: (topic: Topic) => string,
): number {
  if (!foldedQuery) return 0;
  // Same matching places as searchOutlineDetailed (any language text/def +
  // derived textOf), counted over topics below the cap.
  return searchOutlineDetailed(state, Number.MAX_SAFE_INTEGER, foldedQuery, onlyUnfinished, textOf)
    .filter((h) => h.topic.level > maxLevel).length;
}




export function addTopic(
  state: MapState,
  parentId: number,
  lang: string,
  text = "Ý mới",
  /** ADR 0102: preset default shape for topics created in the app only;
   *  imported topics keep their stored shape (never passed here). */
  shape?: TopicShape | null,
): { state: MapState; id: number } {
  const parent = getTopic(state, parentId);
  if (!parent) return { state, id: -1 };
  const id = state.nextId;
  const siblings = childrenOf(state, parentId);
  const topic: Topic = {
    id,
    text: { [lang]: text },
    def: {},
    done: null,
    parent: parentId,
    level: parent.level,
    x: parent.x + NODE_W + 50,
    y: parent.y + (NODE_H + 18) * siblings.length,
    collapsed: false,
    icon: null,
    url: null,
    shape: shape ?? null,
  };
  const withParent = patch(state, parentId, { collapsed: false });
  return {
    state: { ...withParent, nodes: [...withParent.nodes, topic], nextId: id + 1 },
    id,
  };
}

export function addSibling(
  state: MapState,
  id: number,
  lang: string,
  text = "Ý mới",
  shape?: TopicShape | null,
): { state: MapState; id: number } {
  const topic = getTopic(state, id);
  if (!topic || topic.parent === 0) return { state, id: -1 };
  return addTopic(state, topic.parent, lang, text, shape);
}

/** Remove topics and their whole branches. The root (id 1) always stays. */
export function removeTopics(state: MapState, ids: number[]): MapState {
  const gone = new Set(
    ids.filter((id) => id !== 1).flatMap((id) => [id, ...descendantsOf(state, id)]),
  );
  if (!gone.size) return state;
  return {
    ...state,
    nodes: state.nodes.filter((n) => !gone.has(n.id)),
    links: state.links.filter((l) => !gone.has(l.from) && !gone.has(l.to)),
  };
}

/** Re-parent a topic; its level rises to at least the new parent's level. */
export function moveTopic(state: MapState, id: number, newParentId: number): MapState {
  const topic = getTopic(state, id);
  const parent = getTopic(state, newParentId);
  if (!topic || !parent || id === 1) return state;
  if (newParentId === id || descendantsOf(state, id).includes(newParentId)) return state;
  if (topic.parent === newParentId) return state;
  let next = patch(state, id, { parent: newParentId, level: Math.max(topic.level, parent.level) });
  next = patch(next, newParentId, { collapsed: false });
  return next;
}

/**
 * Move a topic within its sibling order: before `beforeId`, or to the end
 * of its sibling group when `beforeId` is null. Same-parent only.
 */
export function reorderTopic(
  state: MapState,
  id: number,
  beforeId: number | null,
): MapState {
  const topic = getTopic(state, id);
  if (!topic || id === 1 || beforeId === id) return state;
  if (beforeId !== null && getTopic(state, beforeId)?.parent !== topic.parent) return state;
  const nodes = state.nodes.filter((n) => n.id !== id);
  const at = beforeId === null ? nodes.length : nodes.findIndex((n) => n.id === beforeId);
  nodes.splice(at < 0 ? nodes.length : at, 0, topic);
  return { ...state, nodes };
}

/** ADR 0048 outline Tab: previous sibling to become the new parent, or null. */
export function outlineIndentParentId(state: MapState, id: number): number | null {
  const topic = getTopic(state, id);
  if (!topic || topic.parent === 0) return null;
  const siblings = childrenOf(state, topic.parent);
  const at = siblings.findIndex((s) => s.id === id);
  return at > 0 ? siblings[at - 1].id : null;
}

/** ADR 0048 outline Shift+Tab: grandparent id, or null for root's children. */
export function outlineOutdentParentId(state: MapState, id: number): number | null {
  const topic = getTopic(state, id);
  if (!topic || topic.parent === 0 || topic.parent === 1) return null;
  return getTopic(state, topic.parent)?.parent ?? null;
}

/** ADR 0048 outline drop: same parent reorders; other parent moves then reorders before target. */
export function applyOutlineDrop(state: MapState, id: number, targetId: number): MapState {
  const topic = getTopic(state, id);
  const target = getTopic(state, targetId);
  if (!topic || !target || id === 1 || id === targetId) return state;
  if (topic.parent === target.parent) return reorderTopic(state, id, targetId);
  const moved = moveTopic(state, id, target.parent);
  if (moved === state) return state;
  return reorderTopic(moved, id, targetId);
}

/**
 * ADR 0056: move a topic one step among its siblings (touch-friendly
 * alternative to dragging the outline grip). Returns the same state
 * when the topic is the root or already at the edge.
 */
export function outlineMoveByStep(state: MapState, id: number, dir: -1 | 1): MapState {
  const topic = getTopic(state, id);
  if (!topic || id === 1) return state;
  const sibs = childrenOf(state, topic.parent);
  const at = sibs.findIndex((c) => c.id === id);
  if (at < 0) return state;
  const swapId = sibs[at + dir]?.id;
  if (swapId === undefined) return state;
  return dir < 0 ? reorderTopic(state, id, swapId) : reorderTopic(state, swapId, id);
}

/** Outline split at caret (ADR 0143): left stays, right becomes next sibling right after. */
export function splitTopicAt(state: MapState, id: number, lang: string, value: string, pos: number): { state: MapState; id: number } {
  const topic = getTopic(state, id);
  if (!topic || topic.parent === 0 || id === 1) return { state, id: -1 };
  const at = Math.max(0, Math.min(pos, value.length));
  const right = value.slice(at).trim();
  const left = value.slice(0, at).trim() || value.trim() || (topic.text[lang] ?? "");
  let next = setText(state, id, lang, left);
  const added = addSibling(next, id, lang, right || "Ý mới");
  if (added.id < 0) return { state, id: -1 };
  next = added.state;
  const sibs = childrenOf(next, topic.parent);
  const idx = sibs.findIndex((c) => c.id === id);
  const after = sibs[idx + 1];
  if (after && after.id !== added.id) next = reorderTopic(next, added.id, after.id);
  return { state: next, id: added.id };
}

/** Outline Backspace at caret 0: merge into previous sibling; null when no-op (first sibling, root, or current has children). */
export function mergeOutlineWithPrevious(state: MapState, id: number, lang: string, value: string): { state: MapState; id: number; text: string; cursor: number } | null {
  const topic = getTopic(state, id);
  if (!topic || id === 1 || topic.parent === 0) return null;
  if (childrenOf(state, id).length) return null;
  const sibs = childrenOf(state, topic.parent);
  const at = sibs.findIndex((c) => c.id === id);
  if (at <= 0) return null;
  const prev = sibs[at - 1];
  const prevText = prev.text[lang] ?? "";
  const cur = value;
  const needsSpace = prevText && cur && !prevText.endsWith(" ") && !cur.startsWith(" ");
  const text = prevText + (needsSpace ? " " : "") + cur;
  let next = setText(state, prev.id, lang, text);
  next = removeTopics(next, [id]);
  return { state: next, id: prev.id, text, cursor: prevText.length + (needsSpace ? 1 : 0) };
}

export function setDoneForTopics(state: MapState, ids: number[], done: boolean, todayISO: string = localTodayISO()): MapState {
  return ids.reduce((st, id) => setDone(st, id, done, todayISO), state);
}

export function setPosition(state: MapState, id: number, x: number, y: number): MapState {
  if (!getTopic(state, id)) return state;
  return patch(state, id, { x: Math.max(0, x), y: Math.max(0, y) });
}

export function setText(state: MapState, id: number, lang: string, value: string): MapState {
  const topic = getTopic(state, id);
  if (!topic) return state;
  return patch(state, id, { text: { ...topic.text, [lang]: value } });
}

/** Append a language to the map's `langs` (no-op if present). Serialize only
 *  writes text/def for langs in this list, so a definition written in a new
 *  language must register it here first or it would be dropped on save. */
export function addLang(state: MapState, lang: string): MapState {
  if (!lang || state.langs.includes(lang)) return state;
  return { ...state, langs: [...state.langs, lang] };
}

export function setDefinition(state: MapState, id: number, lang: string, value: string): MapState {
  const topic = getTopic(state, id);
  if (!topic) return state;
  return patch(state, id, { def: { ...topic.def, [lang]: value } });
}

export function setDone(state: MapState, id: number, done: boolean | null, todayISO: string = localTodayISO()): MapState {
  const t = getTopic(state, id); if (!t) return state;
  const rpt = sanitizeRecurrence(t.rpt); const due = sanitizeDueDate(t.due);
  if (done === true && t.done === false && rpt && due) {
    return patch(state, id, { done: false, due: nextDueDate(due, rpt, todayISO) });
  }
  return patch(state, id, { done });
}
export function setRecurrence(state: MapState, id: number, rpt: Recurrence | null): MapState {
  const t = getTopic(state, id); if (!t) return state;
  if (rpt !== null && !RECURRENCES.includes(rpt)) return state;
  if (rpt !== null && !sanitizeDueDate(t.due)) return state;
  return patch(state, id, { rpt });
}

export function setDue(state: MapState, id: number, due: string | null): MapState {
  const t = getTopic(state, id); if (!t) return state;
  const clean = due === null || due === "" ? null : sanitizeDueDate(due);
  if (due && !clean) return state;
  return patch(state, id, clean ? { due: clean } : { due: null, rpt: null });
}

/**
 * True when two maps differ only in collapsed flags (a view operation).
 * The editing lock (studio session gate) allows only these changes.
 */
export function isCollapsedOnlyChange(a: MapState, b: MapState): boolean {
  if (a === b) return true;
  if (a.nodes.length !== b.nodes.length) return false;
  if (JSON.stringify(a.links) !== JSON.stringify(b.links)) return false;
  if (JSON.stringify(a.langs) !== JSON.stringify(b.langs)) return false;
  if (JSON.stringify(a.title) !== JSON.stringify(b.title)) return false;
  for (let i = 0; i < a.nodes.length; i++) {
    const x = a.nodes[i];
    const y = b.nodes[i];
    if (x.id !== y.id) return false;
    if (
      JSON.stringify(x.text) !== JSON.stringify(y.text) ||
      JSON.stringify(x.def) !== JSON.stringify(y.def) ||
      x.done !== y.done ||
      x.parent !== y.parent ||
      x.level !== y.level ||
      x.x !== y.x ||
      x.y !== y.y ||
      x.icon !== y.icon ||
      (x.url ?? null) !== (y.url ?? null) ||
      (x.due ?? null) !== (y.due ?? null) ||
      (x.rpt ?? null) !== (y.rpt ?? null) ||
      (x.shape ?? null) !== (y.shape ?? null) ||
      JSON.stringify(x.attachments ?? []) !== JSON.stringify(y.attachments ?? []) ||
      normalizeTopicColor(x.color) !== normalizeTopicColor(y.color)
    ) {
      return false;
    }
  }
  return true;
}

/** Dotted 1-based sibling path from the root (e.g. "1.2.1") for SR announcements (PO-O1, ADR 0144). Pure; null if unknown/cycle. */
export function outlinePositionPath(state: MapState, id: number): string | null {
  const segs: string[] = []; const seen = new Set<number>(); let cur: (typeof state.nodes)[number] | null = state.nodes.find((n) => n.id === id) ?? null;
  while (cur && !seen.has(cur.id)) {
    const node = cur;
    seen.add(node.id);
    const sibs = childrenOf(state, node.parent);
    const at = sibs.findIndex((c) => c.id === node.id);
    if (at < 0) return null;
    segs.unshift(String(at + 1));
    if (node.parent === 0) break;
    cur = state.nodes.find((n) => n.id === node.parent) ?? null;
  }
  return segs.length ? segs.join(".") : null;
}
export type OutlineExtraKind = "definition" | "image" | "attachment" | "link";
/** Secondary-content kinds present on a topic (PO-O6). Pure presence check only — a missing blob still counts (ADR 0144). */
export function outlineExtraKinds(topic: Topic): OutlineExtraKind[] {
  const out: OutlineExtraKind[] = [];
  if (Object.values(topic.def ?? {}).some((v) => typeof v === "string" && v.trim())) out.push("definition");
  if (topic.image) out.push("image");
  if (topic.attachments?.length) out.push("attachment");
  if (topic.url) out.push("link");
  return out;
}
export function setCollapsed(state: MapState, id: number, collapsed: boolean): MapState {
  if (!getTopic(state, id)) return state;
  return patch(state, id, { collapsed });
}

/** Jump-to-topic prep (ADR 0084): open every collapsed ancestor of `id` so the
 * jump target is actually visible on the Ban do; the target itself keeps its
 * own collapsed state. Unknown id / no collapsed ancestor = same state. Pure. */
export function expandAncestors(state: MapState, id: number): MapState {
  let next = state;
  const seen = new Set<number>();
  for (let cur = getTopic(next, id); cur && cur.parent !== 0 && !seen.has(cur.id); cur = getTopic(next, cur.parent)) {
    seen.add(cur.id);
    const parent = getTopic(next, cur.parent);
    if (parent?.collapsed) next = setCollapsed(next, parent.id, false);
  }
  return next;
}

/** Set (or clear) a topic's Hình dạng. Unknown shapes are a no-op; root allowed. */
export function setTopicColor(state: MapState, id: number, color: TopicColor | null): MapState {
  if (!getTopic(state, id)) return state;
  if (color !== null && !(TOPIC_COLOR_IDS as readonly string[]).includes(color)) return state;
  return patch(state, id, { color: color === "neutral" ? null : color });
}

/** Apply one Nhãn màu to a Chủ đề and every descendant in a single returned state (one Hoàn tác step). */
export function setTopicColorForBranch(state: MapState, id: number, color: TopicColor | null): MapState {
  if (!getTopic(state, id)) return state;
  if (color !== null && !(TOPIC_COLOR_IDS as readonly string[]).includes(color)) return state;
  const value = color === "neutral" ? null : color;
  let next = state;
  for (const branchId of [id, ...descendantsOf(state, id)]) next = patch(next, branchId, { color: value });
  return next;
}

export function setTopicShape(state: MapState, id: number, shape: TopicShape | null): MapState {
  if (!getTopic(state, id)) return state;
  if (shape !== null && !(TOPIC_SHAPE_IDS as readonly string[]).includes(shape)) return state;
  return patch(state, id, { shape });
}

/** Set (or clear) a topic's Biểu tượng. Root and unknown ids are a no-op. */
export function setTopicIcon(state: MapState, id: number, icon: TopicIconId | null): MapState {
  if (id === 1 || !getTopic(state, id)) return state;
  if (icon !== null && !(TOPIC_ICON_IDS as readonly string[]).includes(icon)) return state;
  return patch(state, id, { icon });
}

export function setTopicUrl(state: MapState, id: number, url: string | null): MapState {
  if (!getTopic(state, id)) return state;
  if (url === null) return patch(state, id, { url: null });
  const normalized = normalizeExternalUrl(url);
  if (!normalized) return state;
  return patch(state, id, { url: normalized });
}

/** Raise a topic's level; descendants follow so none stays below its parent. */
export function setLevel(state: MapState, id: number, level: number): MapState {
  const topic = getTopic(state, id);
  if (!topic) return state;
  const parent = getTopic(state, topic.parent);
  const clamped = Math.min(MAX_LEVEL, Math.max(MIN_LEVEL, level, parent?.level ?? MIN_LEVEL));
  let next = patch(state, id, { level: clamped });
  for (const childId of descendantsOf(state, id)) {
    const child = getTopic(next, childId);
    if (child && child.level < clamped) next = patch(next, childId, { level: clamped });
  }
  return next;
}

export function addCrossLink(state: MapState, from: number, to: number): MapState {
  if (from === to) return state;
  if (!getTopic(state, from) || !getTopic(state, to)) return state;
  if (state.links.some((l) => l.from === from && l.to === to)) return state;
  return { ...state, links: [...state.links, { from, to }] };
}

export interface AutoLayoutOptions extends NodeSizeOptions {
  /** Per-topic override for showing the second-language line (the studio
   *  passes its render rule: hidden in Easy mode, selected-only at Gọn). */
  showSecondFor?: (topic: Topic) => boolean;
  /** Id of the topic being edited inline, if any: its layout slot reserves
   *  the edit-action grid (see NodeSizeOptions.editing). */
  editingId?: number | null;
}

/**
 * Lay topics out left-to-right by branch (PO-CV2, ADR 0022). Collapsed
 * branches take one row. Node sizes are derived purely from text (see
 * nodeSizeFor); each depth column starts 48px after the widest node of
 * the previous column; vertical rhythm comes from each subtree's
 * measured height instead of a fixed stride, and a parent is centred
 * between the centres of its first and last visible children. Only
 * visible topics move — hidden topics keep their stored positions.
 */


// Fit/zoom helpers live in ./fit.ts and are imported directly (barrel cut, no re-export here).
import { normalizeExternalUrl } from "./parse.ts";
// ADR 0097 L4 (slice 4): node-media constants/sanitizers live in
// ./node-media.ts and are imported directly above (no re-export here).
import type { Recurrence } from "./due.ts";
import { RECURRENCES, sanitizeRecurrence, nextDueDate, sanitizeDueDate, localTodayISO } from "./due.ts";

// ADR 0097 L3: due/presentation/outline-search/visibility/library groups
// were cut from this barrel; import them direct from their modules.
import { liveEntries } from "./library.ts";
import type { LibraryEntry, LibraryState } from "./library.ts";

// --- Library: many maps in one place (Thư viện) ---


export function activeEntry(lib: LibraryState): LibraryEntry {
  const live = liveEntries(lib);
  return live.find((e) => e.id === lib.activeId) ?? live[0] ?? lib.entries[0];
}

/** Replace the active entry's saved map (used when persisting edits). */
export function withActiveState(lib: LibraryState, state: MapState, updatedAt: number): LibraryState {
  return {
    ...lib,
    entries: lib.entries.map((e) => (e.id === lib.activeId ? { ...e, state, updatedAt } : e)),
  };
}

export function addLibraryEntry(lib: LibraryState, entry: LibraryEntry): LibraryState {
  return { ...lib, entries: [...lib.entries, entry], activeId: entry.id };
}

export function renameLibraryEntry(lib: LibraryState, id: string, name: string): LibraryState {
  const trimmed = name.trim();
  if (!trimmed || !lib.entries.some((e) => e.id === id)) return lib;
  return {
    ...lib,
    entries: lib.entries.map((e) => (e.id === id ? { ...e, name: trimmed } : e)),
  };
}

export function removeLibraryEntry(lib: LibraryState, id: string): LibraryState {
  // Hard purge (Xóa hẳn, ADR 0053): only for trashed entries, or legacy callers
  // when a live replacement exists. Floor: at least one live entry must remain
  // unless the purged entry itself was trashed.
  const target = lib.entries.find((e) => e.id === id);
  if (!target) return lib;
  if (target.trashedAt == null && liveEntries(lib).length <= 1) return lib;
  const entries = lib.entries.filter((e) => e.id !== id);
  if (!entries.length) return lib;
  const live = entries.filter((e) => e.trashedAt == null);
  const activeId = live.some((e) => e.id === lib.activeId) ? lib.activeId : (live[0] ?? entries[0]).id;
  return { ...lib, entries, activeId };
}


