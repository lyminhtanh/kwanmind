// Pure mind-map logic. No DOM, no React: every function takes a MapState
// and returns a new one, so the same rules run in the UI and in unit tests.
// The file format is the lesson-mindmap JSON shape (ADR 0003).

import { TOPIC_ICON_IDS, type TopicIconId } from "./topic-icon-paths.ts";

export type LangMap = Record<string, string>;
export type { TopicIconId };

export const TOPIC_SHAPE_IDS = ["rounded", "rect", "pill"] as const;
export type TopicShape = (typeof TOPIC_SHAPE_IDS)[number];

/** Nhãn màu Chủ đề (ADR 0042): semantic token in the File ("col"), never hex. */
export const TOPIC_COLOR_IDS = ["mint", "blush", "lavender", "horn", "neutral"] as const;
export type TopicColor = (typeof TOPIC_COLOR_IDS)[number];
export const DEFAULT_TOPIC_COLOR: TopicColor = "neutral";
export function normalizeTopicColor(value: unknown): TopicColor {
  return typeof value === "string" && (TOPIC_COLOR_IDS as readonly string[]).includes(value)
    ? (value as TopicColor)
    : DEFAULT_TOPIC_COLOR;
}
export interface TopicColorCounts { colors: TopicColor[]; counts: Partial<Record<TopicColor, number>> }
export function topicColorsInState(state: MapState): TopicColorCounts {
  const counts: Partial<Record<TopicColor, number>> = {};
  for (const n of state.nodes) { const c = normalizeTopicColor(n.color); counts[c] = (counts[c] ?? 0) + 1; }
  return { colors: TOPIC_COLOR_IDS.filter((c) => counts[c]), counts };
}
/** Soft filter (ADR 0041 #6): ids dimmed for a colour filter — a topic is
 *  kept when it or any descendant matches; others (and their subtrees) dim. */
export function topicColorDimmedIds(state: MapState, filter: TopicColor | null): Set<number> {
  const dimmed = new Set<number>();
  if (!filter) return dimmed;
  const matchesSubtree = (n: Topic): boolean =>
    normalizeTopicColor(n.color) === filter || childrenOf(state, n.id).some(matchesSubtree);
  const walk = (n: Topic, ancestorDimmed: boolean) => {
    const dim = ancestorDimmed || !matchesSubtree(n);
    if (dim) dimmed.add(n.id);
    for (const c of childrenOf(state, n.id)) walk(c, dim);
  };
  for (const n of state.nodes.filter((x) => x.parent === 0)) walk(n, false);
  return dimmed;
}
export function stateHasTopicColor(state: MapState, color: TopicColor): boolean {
  return state.nodes.some((n) => normalizeTopicColor(n.color) === color);
}
export const NODE_RADIUS = 14;
/** Pure outline radius for (w,h,shape): rounded=token, rect=0, pill=min/2. */
export function topicShapeRadius(width: number, height: number, shape: TopicShape | null | undefined): number {
  if (shape === "rect") return 0;
  if (shape === "pill") return Math.min(width, height) / 2;
  return Math.min(NODE_RADIUS, width / 2, height / 2);
}
/** Extra horizontal inset for pill so text clears the curved ends. */
export function topicShapeInset(shape: TopicShape | null | undefined): number {
  return shape === "pill" ? 14 : 0;
}

/** One topic as stored in an imported/exported mind-map file. */
export interface TopicInput {
  t: LangMap;
  d?: LangMap;
  l?: number;
  c?: TopicInput[];
  i?: string;
  u?: string;
  s?: string;
  im?: TopicInputImage;
  at?: TopicInputAttachment[];
  col?: string;
  /** Hạn của Việc (ADR 0045): ngày local YYYY-MM-DD, vắng = không hạn. */
  due?: string;
  /** Lặp của Việc (ADR 0095): vắng = không lặp. Chỉ serialize khi có due + là Việc. */
  rpt?: string;
}

export interface TopicInputAttachment {
  i: string; r: string; k: string; n: string; m: string; b: number; h: string; c?: string;
}

export interface MindmapFile {
  title?: LangMap;
  source?: string;
  langs: string[];
  root: TopicInput;
}

export interface TopicInputImage {
  r: string; h: string; b: number; w: number; ht: number; m: string;
}

export const NODE_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const NODE_IMAGE_MAX_EDGE = 1600;
export const NODE_IMAGE_H = 64;
/** ref must be a bare relative file name: no path separators, no URL. */
export const NODE_IMAGE_REF_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

export function sanitizeNodeImage(raw: unknown): NodeImageRef | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const ref = o.r ?? o.ref, hash = o.h ?? o.hash, bytes = o.b ?? o.bytes;
  const w = o.w, h = o.ht ?? o.h2 ?? o.height;
  const mime = o.m ?? o.mime;
  if (typeof ref !== "string" || !NODE_IMAGE_REF_RE.test(ref)) return null;
  if (typeof hash !== "string" || !/^[a-f0-9]{64}$/.test(hash)) return null;
  if (typeof bytes !== "number" || !(bytes > 0) || bytes > NODE_IMAGE_MAX_BYTES) return null;
  if (typeof w !== "number" || typeof h !== "number" || !(w > 0) || !(h > 0)) return null;
  if (Math.max(w, h) > NODE_IMAGE_MAX_EDGE) return null;
  if (mime !== "image/jpeg" && mime !== "image/webp") return null;
  return { ref, hash, bytes, w: Math.round(w), h: Math.round(h), mime };
}

export interface NodeImageRef {
  /** Tên file tương đối trong media store (không path, không URL). */
  ref: string;
  /** SHA-256 hex của blob đã resize. */
  hash: string;
  /** Kích thước blob sau resize (bytes), ≤ 2 MB. */
  bytes: number;
  w: number;
  h: number;
  mime: "image/jpeg" | "image/webp";
}

export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;
export const ATTACHMENTS_MAX_PER_TOPIC = 10;
export const ATTACHMENT_MIMES = ["image/png", "image/jpeg", "image/webp", "application/pdf"] as const;
export type AttachmentMime = (typeof ATTACHMENT_MIMES)[number];
export type AttachmentKind = "image" | "pdf";
export interface AttachmentRef {
  id: string; ref: string; kind: AttachmentKind; name: string; mime: AttachmentMime;
  bytes: number; hash: string; createdAt?: string;
}
export function sanitizeAttachment(raw: unknown): AttachmentRef | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const id = o.i ?? o.id, ref = o.r ?? o.ref, hash = o.h ?? o.hash, bytes = o.b ?? o.bytes;
  const name = o.n ?? o.name, mime = o.m ?? o.mime, kindRaw = o.k ?? o.kind, createdAt = o.c ?? o.createdAt;
  if (typeof id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id)) return null;
  if (typeof ref !== "string" || !/^att-[A-Za-z0-9][A-Za-z0-9._-]{0,123}$/.test(ref)) return null;
  if (typeof hash !== "string" || !/^[a-f0-9]{64}$/.test(hash)) return null;
  if (typeof bytes !== "number" || !(bytes > 0) || bytes > ATTACHMENT_MAX_BYTES) return null;
  if (typeof name !== "string") return null;
  const cleanName = name.trim().replace(/[\\/]+/g, "-").slice(0, 200);
  if (!cleanName) return null;
  if (!(ATTACHMENT_MIMES as readonly string[]).includes(String(mime))) return null;
  const kind: AttachmentKind = mime === "application/pdf" ? "pdf" : "image";
  if (kindRaw !== undefined && kindRaw !== kind) return null;
  if (createdAt !== undefined && (typeof createdAt !== "string" || createdAt.length > 40)) return null;
  return { id, ref, kind, name: cleanName, mime: mime as AttachmentMime, bytes, hash, ...(typeof createdAt === "string" ? { createdAt } : {}) };
}
export function sanitizeAttachments(raw: unknown): { ok: AttachmentRef[]; skipped: string[] } {
  if (raw === null || raw === undefined) return { ok: [], skipped: [] };
  if (!Array.isArray(raw)) return { ok: [], skipped: [""] };
  const ok: AttachmentRef[] = []; const skipped: string[] = []; const ids = new Set<string>();
  for (const item of raw) {
    const a = sanitizeAttachment(item);
    const label = String(((item as { r?: unknown })?.r) ?? ((item as { ref?: unknown })?.ref) ?? "");
    if (!a || ids.has(a.id) || ok.length >= ATTACHMENTS_MAX_PER_TOPIC) { skipped.push(label); continue; }
    ids.add(a.id); ok.push(a);
  }
  return { ok, skipped };
}

export interface Topic {
  id: number;
  text: LangMap;
  def: LangMap;
  /** Checkbox state: null = no checkbox, false = unfinished, true = done. */
  done: boolean | null;
  parent: number;
  /** Lesson depth 1..3. A topic is never below its parent. */
  level: number;
  /** Biểu tượng preset id (ADR 0010), or null. Never on the root topic. */
  icon: TopicIconId | null;
  /** Liên kết ngoài URL (http/https only), or null. Root may carry one. */
  url?: string | null;
  /** Ảnh đính kèm (ADR 0038): ref tương đối vào media store của thiết bị,
   *  không bao giờ URL ngoài hay base64. null/absent = không ảnh. */
  image?: NodeImageRef | null;
  /** File đính kèm (ADR 0042): metadata only; blob in device media store. */
  attachments?: AttachmentRef[] | null;
  /** Hình dạng (ADR 0034): null/absent = rounded default. Root may carry one. */
  shape?: TopicShape | null;
  /** Nhãn màu (ADR 0042): null/absent = neutral. Root may carry one. */
  color?: TopicColor | null;
  /** Hạn (ADR 0045): local YYYY-MM-DD or null/absent = no due date. Only meaningful on a Việc (done!==null). */
  due?: string | null;
  /** Lặp (ADR 0095): daily/weekly/monthly or null/absent. Chỉ có nghĩa trên Việc có hạn. */
  rpt?: Recurrence | null;
  x: number;
  y: number;
  collapsed: boolean;
}

export interface CrossLink {
  from: number;
  to: number;
}

export interface MapState {
  nodes: Topic[];
  links: CrossLink[];
  langs: string[];
  title: LangMap;
  source: string;
  nextId: number;
}

export const NODE_W = 200;
export const NODE_H = 38;
export const MIN_LEVEL = 1;
export const MAX_LEVEL = 3;

/** Bố cục tự động node sizing (PO-CV, ADR 0022): width from the longest
 *  line of the primary text at 7px/char over a 48px base, clamped to
 *  [200, 320]; depth columns start 48px after the widest node of the
 *  previous column. Bố cục tự do keeps NODE_W/NODE_H exactly. */
export const AUTO_NODE_W_MIN = 200;
export const AUTO_NODE_W_MAX = 320;
/** ADR 0061: root (id 1) may stretch wider in auto-like layouts so its
 *  label is less often truncated; still clamped + ellipsised, never unbounded. */
export const AUTO_NODE_W_MAX_ROOT = 420;
export type NodeRole = "root" | "branch" | "leaf";
/** Every root topic (ADR 0068): nodes with parent === 0, in array order. */
export function rootsOf(state: MapState): Topic[] {
  return state.nodes.filter((n) => n.parent === 0);
}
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
/** Leaf primary font in exports ONLY (ADR 0066): screen leaf is 14px via
 *  --text-node-leaf; export keeps 12px on purpose (print density). */
export const LEAF_FONT_SIZE = 12;
export const NODE_FONT_SIZE = 14;
export const AUTO_NODE_CHAR_W = 7;
/** ADR 0066: screen branch/root are 16px, so their auto-width measure uses
 *  a wider per-char estimate than leaf (14px screen / 12px export). */
export const AUTO_NODE_CHAR_W_BRANCH = 8;
export const AUTO_NODE_BASE_W = 48;
export const AUTO_NODE_GAP_X = 48;
export const AUTO_NODE_GAP_Y = 18;
export const AUTO_NODE_LINE_H = 18;
export const AUTO_NODE_SUB_H = 14;
export const AUTO_NODE_MAX_LINES = 3;

export interface NodeSizeOptions {
  /** True when this topic's parent is a root (ADR 0068 branch sizing for
   *  secondary-root children); callers with state should pass it. */
  parentIsRoot?: boolean;
  primaryLang?: string;
  secondLang?: string | null;
  showSecond?: boolean;
}

export interface NodeSize {
  width: number;
  height: number;
  /** Strip height reserved for a node image (ADR 0038); 0/absent = none. */
  imageHeight?: number;
  lines: number;
  subLines: number;
}

/** Greedy word wrap into at most `maxLines` lines of `charsPerLine`
 *  characters; a word longer than a line is hard-split, and overflow past
 *  the cap ends the last line with an ellipsis. Pure heuristic (7px/char
 *  at the control font size), locked by unit tests. */
export function wrapLines(text: string, charsPerLine: number, maxLines: number): string[] {
  const per = Math.max(1, Math.floor(charsPerLine));
  const cap = Math.max(1, Math.floor(maxLines));
  const out: string[] = [];
  for (const para of text.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) {
      out.push("");
      continue;
    }
    let line = "";
    const flush = () => {
      if (line) {
        out.push(line);
        line = "";
      }
    };
    for (const word of words) {
      if (word.length > per) {
        flush();
        let rest = word;
        while (rest.length > per) {
          out.push(rest.slice(0, per));
          rest = rest.slice(per);
        }
        line = rest;
      } else if (!line) {
        line = word;
      } else if (line.length + 1 + word.length <= per) {
        line += ` ${word}`;
      } else {
        out.push(line);
        line = word;
      }
    }
    flush();
  }
  if (!out.length) return [""];
  if (out.length <= cap) return out;
  const cut = out.slice(0, cap);
  const last = cut[cap - 1];
  cut[cap - 1] =
    last.length >= per ? `${last.slice(0, Math.max(1, per - 1)).trimEnd()}…` : `${last}…`;
  return cut;
}

/** Pure derived size of one node in Bố cục tự động (PO-CV2): width from
 *  the longest line of the primary-language text, height from the lines
 *  that width produces (primary capped at 3, then ellipsis) plus one
 *  second-language line while that line is shown. */
export function nodeSizeFor(topic: Topic, opts: NodeSizeOptions = {}): NodeSize {
  const primary =
    (opts.primaryLang ? topic.text[opts.primaryLang] : undefined) ??
    Object.values(topic.text)[0] ??
    "";
  const longest = primary.split("\n").reduce((m, l) => Math.max(m, l.length), 0);
  const isRootSizing = topic.parent === 0;
  const isBranchSizing = opts.parentIsRoot ?? topic.parent === 1;
  const charW =
    isRootSizing || isBranchSizing ? AUTO_NODE_CHAR_W_BRANCH : AUTO_NODE_CHAR_W;
  const width = Math.min(
    isRootSizing ? AUTO_NODE_W_MAX_ROOT : AUTO_NODE_W_MAX,
    Math.max(AUTO_NODE_W_MIN, AUTO_NODE_BASE_W + longest * charW),
  );
  const charsPerLine = Math.max(1, Math.floor((width - AUTO_NODE_BASE_W) / charW));
  const lines = wrapLines(primary, charsPerLine, AUTO_NODE_MAX_LINES).length;
  const subLines =
    opts.showSecond && opts.secondLang && topic.text[opts.secondLang] ? 1 : 0;
  const imageHeight = topic.image ? NODE_IMAGE_H : 0;
  const height = Math.max(
    NODE_H,
    15 + lines * AUTO_NODE_LINE_H + subLines * AUTO_NODE_SUB_H,
  ) + imageHeight;
  return imageHeight ? { width, height, lines, subLines, imageHeight } : { width, height, lines, subLines };
}

/** Per-Bản-đồ arrangement (PO-LAY, ADR 0030): "auto" is the existing
 *  left-to-right Bố cục tự động, "topdown" its transpose, "free" the
 *  fixed-size Bố cục tự do. View metadata on this device only — never in
 *  a File bản đồ. */
export type LayoutMode = "auto" | "topdown" | "balanced" | "radial" | "free";

/** Sanitize a stored layout value: absent/unknown → "auto", never throws. */
export function normalizeLayoutMode(value: unknown): LayoutMode {
  return value === "topdown" || value === "balanced" || value === "radial" || value === "free" || value === "auto"
    ? value
    : "auto";
}

/** Size of a node in the arrangement being viewed: derived in Bố cục tự
 *  động (both directions), the fixed NODE_W×NODE_H in Bố cục tự do. */
export function topicSize(
  topic: Topic,
  mode: LayoutMode,
  opts: NodeSizeOptions = {},
): NodeSize {
  if (mode === "free") { const ih = topic.image ? NODE_IMAGE_H : 0; return ih ? { width: NODE_W, height: NODE_H + ih, lines: 1, subLines: 0, imageHeight: ih } : { width: NODE_W, height: NODE_H, lines: 1, subLines: 0 }; }
  return nodeSizeFor(topic, opts);
}

export interface FitBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FitViewport {
  width: number;
  height: number;
}

export interface FitInsets {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Safe insets of the visible stage area (PO-CV1/PO-CS3): 24px sides and
 *  top (from the Header's lower edge), 72px bottom to clear the dock. */
export const FIT_INSETS: FitInsets = { left: 24, top: 24, right: 24, bottom: 72 };

export const FIT_MIN_ZOOM = 0.05;
export const MANUAL_MIN_ZOOM = 0.3;
export const FIT_MAX_ZOOM = 1.5;
export const MANUAL_MAX_ZOOM = 2;

/** Manual zoom floor (ADR 0071): pinch/wheel/dock stop at the legibility floor. */
export function clampManualZoom(z: number): number {
  return Math.max(MANUAL_MIN_ZOOM, Math.min(MANUAL_MAX_ZOOM, z));
}

/**
 * One discrete manual zoom step (+/- buttons, dock + palette) computed from
 * the CURRENT zoom, never by clamping an absolute target to the manual
 * floor. Step size = min(0.15, max(0.03, 60% of current)): at the normal
 * range (>= 0.3) this is the historic fixed 0.15 step; down in overview
 * (< 0.3, reached via Fit) it shrinks proportionally, so zooming in from
 * 0.05 lands at 0.08 instead of snapping straight to the 0.3 floor.
 * Direction floors (ADR 0071 intent preserved): zooming out stops at the
 * 0.3 legibility floor from the normal range, and only inside overview
 * does it step down toward the 0.05 fit floor; zooming in is never
 * clamped UP to 0.3. Continuous wheel/pinch still use clampManualZoom.
 */
export function stepManualZoom(current: number, direction: 1 | -1): number {
  const step = Math.min(0.15, Math.max(0.03, current * 0.6));
  if (direction === 1) return Math.min(MANUAL_MAX_ZOOM, current + step);
  const floor = current < MANUAL_MIN_ZOOM ? FIT_MIN_ZOOM : MANUAL_MIN_ZOOM;
  return Math.max(floor, current - step);
}

/** Overview territory (ADR 0071): fit zoom below the manual floor. */
export function isOverviewZoom(zoom: number): boolean {
  return zoom < MANUAL_MIN_ZOOM;
}

/** Presentation start (ADR 0071): step of the selected topic when present in
 *  the frozen step list, otherwise the overview step (0). */
export function presentationStartIndex(steps: PresentationStep[], selectedId: number | null): number {
  if (selectedId === null) return 0;
  const idx = steps.findIndex((st) => st.kind === "topic" && st.topicId === selectedId);
  return idx >= 0 ? idx : 0;
}

/** Branch-scope resolution (ADR 0087 section 1, Mot Nhanh): focused branch
 *  root when branch focus is active, else top-level ancestor of the selected
 *  topic (child of a Ban do root on its path); null when neither exists. */
export function resolvePresentationBranchRoot(
  state: MapState,
  selectedId: number | null,
  focusedBranchId: number | null,
): number | null {
  if (focusedBranchId !== null && getTopic(state, focusedBranchId)) return focusedBranchId;
  if (selectedId === null) return null;
  let cur = getTopic(state, selectedId);
  if (!cur || cur.parent === 0) return null;
  while (cur.parent !== 0) {
    const parent = getTopic(state, cur.parent);
    if (!parent || parent.parent === 0) return cur.id;
    cur = parent;
  }
  return null;
}

function presentationBranchLineId(state: MapState, topicId: number): number | null {
  let node = getTopic(state, topicId);
  if (!node || node.parent === 0) return null;
  while (node.parent !== 0) {
    const parent = getTopic(state, node.parent);
    if (!parent || parent.parent === 0) break;
    node = parent;
  }
  return node.parent !== 0 ? node.id : null;
}

/** Next-branch target (ADR 0087 section 3): first topic step of the next
 *  sibling branch on the scope branch line; steps.length at last sibling. */
export function presentationNextBranchIndex(
  state: MapState,
  steps: PresentationStep[],
  currentIndex: number,
  scopeRootId?: number | null,
): number {
  const stepIdxOf = (id: number) => steps.findIndex((st) => st.kind === "topic" && st.topicId === id);
  let lineId: number | null = null;
  if (scopeRootId != null && getTopic(state, scopeRootId)) {
    lineId = scopeRootId;
  } else {
    const cur = steps[Math.max(0, Math.min(currentIndex, steps.length - 1))];
    if (cur?.kind === "topic") lineId = presentationBranchLineId(state, cur.topicId);
    else {
      const first = steps.slice(1).find((st) => st.kind === "topic");
      if (first?.kind === "topic") lineId = presentationBranchLineId(state, first.topicId);
    }
  }
  if (lineId === null) return steps.length;
  const line = getTopic(state, lineId);
  if (!line) return steps.length;
  const siblings = childrenOf(state, line.parent);
  const at = siblings.findIndex((n) => n.id === lineId);
  const next = siblings[at + 1];
  if (!next) return steps.length;
  const idx = stepIdxOf(next.id);
  return idx >= 0 ? idx : steps.length;
}

/** Nearest-position resume (ADR 0087 section 4): remembered step if still
 *  present, else nearest surviving ancestor step in scope, else selected
 *  topic, else scope root, else overview. */
export function presentationResumeIndex(
  state: MapState,
  steps: PresentationStep[],
  rememberedTopicId: number | null,
  selectedId: number | null,
  scopeRootId?: number | null,
): number {
  const stepIdxOf = (id: number) => steps.findIndex((st) => st.kind === "topic" && st.topicId === id);
  const inScope = (id: number) => {
    if (scopeRootId == null) return true;
    let cur: Topic | undefined = getTopic(state, id);
    while (cur) {
      if (cur.id === scopeRootId) return true;
      if (cur.parent === 0) return false;
      cur = getTopic(state, cur.parent);
    }
    return false;
  };
  if (rememberedTopicId !== null) {
    const hit = stepIdxOf(rememberedTopicId);
    if (hit >= 0) return hit;
    let cur = getTopic(state, rememberedTopicId);
    while (cur && cur.parent !== 0) {
      const anc = stepIdxOf(cur.parent);
      if (anc >= 0 && inScope(cur.parent)) return anc;
      cur = getTopic(state, cur.parent);
    }
  }
  const sel = presentationStartIndex(steps, selectedId);
  if (sel > 0) return sel;
  if (scopeRootId != null) {
    const rootIdx = stepIdxOf(scopeRootId);
    if (rootIdx >= 0) return rootIdx;
  }
  return 0;
}

export interface FitView {
  zoom: number;
  scrollLeft: number;
  scrollTop: number;
  /** Centre of the visible (inset) area in stage pixels. */
  centerX: number;
  centerY: number;
}

/** Pure fit-bounds (PO-CV1): zoom frames both axes inside the insets,
 *  clamped to the fit range [FIT_MIN_ZOOM, FIT_MAX_ZOOM] (ADR 0071; manual zoom keeps [0.3, 2.0]),
 *  and the scroll puts the bounds centre on the visible-area centre.
 *  The host only measures the viewport and applies zoom/scroll. */
export function fitView(bounds: FitBounds, viewport: FitViewport, insets: FitInsets = FIT_INSETS): FitView {
  const availW = Math.max(1, viewport.width - insets.left - insets.right);
  const availH = Math.max(1, viewport.height - insets.top - insets.bottom);
  const zw = bounds.width > 0 ? availW / bounds.width : Number.POSITIVE_INFINITY;
  const zh = bounds.height > 0 ? availH / bounds.height : Number.POSITIVE_INFINITY;
  const zoom = Math.min(FIT_MAX_ZOOM, Math.max(FIT_MIN_ZOOM, Math.min(zw, zh)));
  const centerX = insets.left + availW / 2;
  const centerY = insets.top + availH / 2;
  return {
    zoom,
    scrollLeft: (bounds.x + bounds.width / 2) * zoom - centerX,
    scrollTop: (bounds.y + bounds.height / 2) * zoom - centerY,
    centerX,
    centerY,
  };
}

/** Outline-first thresholds (PO-MB3, ADR 0024): at zoom 1.0 a displayed
 *  tree taller than this multiple of the stage height opens in the outline
 *  on a narrow first load instead of the canvas. */
export const OUTLINE_FIRST_HEIGHT_RATIO = 2.2;

/** Outline-first width threshold (PO-MB3): displayed bounds wider than this
 *  multiple of the stage width also open in the outline on narrow first load. */
export const OUTLINE_FIRST_WIDTH_RATIO = 3.0;

/** Pure outline-first decision (PO-MB3): true when the displayed bounds at
 *  zoom 1.0 exceed either named threshold against the stage size. Bounds
 *  exactly at a threshold keep the canvas (the map is not yet "large");
 *  empty bounds or an unmeasured stage never trigger the outline. */
export function shouldOpenOutlineFirst(
  bounds: FitBounds | null,
  stage: FitViewport,
): boolean {
  if (!bounds || stage.width <= 0 || stage.height <= 0) return false;
  return (
    bounds.height > OUTLINE_FIRST_HEIGHT_RATIO * stage.height ||
    bounds.width > OUTLINE_FIRST_WIDTH_RATIO * stage.width
  );
}

/** Tight bounds of sized nodes in world coordinates; null when empty. */
export function boundsOfSized(
  nodes: { x: number; y: number; width: number; height: number }[],
): FitBounds | null {
  if (!nodes.length) return null;
  const minX = Math.min(...nodes.map((n) => n.x));
  const minY = Math.min(...nodes.map((n) => n.y));
  const maxX = Math.max(...nodes.map((n) => n.x + n.width));
  const maxY = Math.max(...nodes.map((n) => n.y + n.height));
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function getTopic(state: MapState, id: number): Topic | undefined {
  return state.nodes.find((n) => n.id === id);
}

export function childrenOf(state: MapState, id: number): Topic[] {
  return state.nodes.filter((n) => n.parent === id);
}

/** Tree keyboard navigation: → first child, ← parent, ↑/↓ prev/next sibling.
 * No wrap; no target (leaf / root / edge) stays on `id`. */
export function treeNavTarget(
  state: MapState,
  id: number,
  key: "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown",
): number {
  const node = getTopic(state, id);
  if (!node) return id;
  if (key === "ArrowRight") return childrenOf(state, id)[0]?.id ?? id;
  if (key === "ArrowLeft") return node.parent > 0 ? node.parent : id;
  const sibs = childrenOf(state, node.parent);
  const i = sibs.findIndex((n) => n.id === id);
  const j = key === "ArrowDown" ? Math.min(i + 1, sibs.length - 1) : Math.max(i - 1, 0);
  return sibs[j]?.id ?? id;
}

export function descendantsOf(state: MapState, id: number): number[] {
  return childrenOf(state, id).flatMap((c) => [c.id, ...descendantsOf(state, c.id)]);
}

/** Subtree text in preorder for read-aloud (ADR 0047): primary lang by
 * default, empty topics skipped. */
export function topicSubtreeText(
  state: MapState,
  rootId: number,
  lang: string = state.langs[0] ?? "",
): { id: number; lang: string; text: string }[] {
  const out: { id: number; lang: string; text: string }[] = [];
  const walk = (id: number) => {
    const node = getTopic(state, id);
    if (!node) return;
    const text = (node.text[lang] ?? "").trim();
    if (text) out.push({ id: node.id, lang, text });
    for (const c of childrenOf(state, id)) walk(c.id);
  };
  walk(rootId);
  return out;
}

function patch(state: MapState, id: number, changes: Partial<Topic>): MapState {
  return {
    ...state,
    nodes: state.nodes.map((n) => (n.id === id ? { ...n, ...changes } : n)),
  };
}

/** Topics the canvas may show: at or above the detail level, with no collapsed ancestor. */
export function visibleTopics(state: MapState, maxLevel: number): Topic[] {
  const hidden = (n: Topic): boolean => {
    if (n.level > maxLevel) return true;
    let p = getTopic(state, n.parent);
    while (p) {
      if (p.collapsed || p.level > maxLevel) return true;
      p = getTopic(state, p.parent);
    }
    return false;
  };
  return state.nodes.filter((n) => !hidden(n));
}

/** Topics hidden solely because their Mức exceeds the Chi tiết tối đa cap
 *  (ADR 0083): counted regardless of collapsed ancestors, so the outline can
 *  say how many topics are merely not shown — never deletes anything. */
export function countTopicsHiddenByDetailLevel(state: MapState, maxLevel: number): number {
  return state.nodes.filter((n) => n.level > maxLevel).length;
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

/** Padding (world px) around a branch hull (ADR 0036): inside the
 *  stage/export padding, so hulls never clip. */
export const HULL_PADDING = 12;

export interface BranchHull {
  /** Id of the level-1 branch topic (direct child of the root). */
  branchId: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Derived branch hulls (PO-HULL, ADR 0036): for each level-1 Nhánh
 *  (direct child of Chủ đề gốc id 1) with ≥2 currently visible nodes
 *  (branch + visible descendants only), the padded bounds of its
 *  visible topics. Pure function of state + maxLevel + mode + sizes;
 *  only "auto"/"topdown" — never "free"/"balanced"/"radial" (ADR 0036
 *  scope; balanced/radial share `visibleTopics` but get no hull by
 *  default and need their own decision). Collapsed/leaf branches and
 *  branches hidden by detail level get none; no nested hulls below
 *  level 1. Never stored in the File bản đồ. */
export function branchHulls(
  state: MapState,
  maxLevel: number,
  mode: LayoutMode,
  sizeOf: (n: Topic) => NodeSize,
): BranchHull[] {
  if (mode !== "auto" && mode !== "topdown") return [];
  if (!rootsOf(state).length) return [];
  const visible = visibleTopics(state, maxLevel);
  const visibleIds = new Set(visible.map((n) => n.id));
  const branchOf = (n: Topic): Topic | null => {
    let cur: Topic | undefined = n;
    while (cur && cur.level > 1) cur = getTopic(state, cur.parent);
    const parent = cur ? getTopic(state, cur.parent) : undefined;
    return cur && parent && parent.parent === 0 && cur.level === 1 ? cur : null;
  };
  const groups = new Map<number, Topic[]>();
  for (const n of visible) {
    if (n.parent === 0) continue;
    const b = branchOf(n);
    if (!b || !visibleIds.has(b.id)) continue;
    const arr = groups.get(b.id) ?? [];
    arr.push(n);
    groups.set(b.id, arr);
  }
  const hulls: BranchHull[] = [];
  for (const [branchId, nodes] of groups) {
    if (nodes.length < 2) continue;
    const b = boundsOfSized(
      nodes.map((n) => {
        const s = sizeOf(n);
        return { x: n.x, y: n.y, width: s.width, height: s.height };
      }),
    );
    if (!b) continue;
    hulls.push({
      branchId,
      x: b.x - HULL_PADDING,
      y: b.y - HULL_PADDING,
      width: b.width + HULL_PADDING * 2,
      height: b.height + HULL_PADDING * 2,
    });
  }
  hulls.sort((a, b2) => a.branchId - b2.branchId);
  return hulls;
}

/** Done share of a topic's visible checkbox children; null when fewer than two. */
export function progressOf(state: MapState, id: number, maxLevel: number): number | null {
  const kids = childrenOf(state, id).filter((c) => c.done !== null && c.level <= maxLevel);
  if (kids.length < 2) return null;
  return kids.filter((c) => c.done).length / kids.length;
}

/**
 * Depth-first order for the outline view. With `onlyUnfinished`, a topic
 * stays only when it is an unfinished checkbox topic or has one below it.
 */
export function flattenOutline(
  state: MapState,
  maxLevel: number,
  onlyUnfinished = false,
): Topic[] {
  const walk = (n: Topic): Topic[] => {
    const kids = n.collapsed ? [] : childrenOf(state, n.id).filter((c) => c.level <= maxLevel);
    const below = kids.flatMap(walk);
    const selfUnfinished = n.done !== null && !n.done;
    if (onlyUnfinished && !selfUnfinished && !below.length) return [];
    return [n, ...below];
  };
  return rootsOf(state)
    .filter((r) => r.level <= maxLevel)
    .flatMap(walk);
}

export type PresentationStep = { kind: "overview" } | { kind: "topic"; topicId: number };

/**
 * Presentation steps (PO-SL2, ADR 0028): an overview pseudo-step followed
 * by every topic at or below the entry detail level in preorder, exactly
 * like `flattenOutline` order but including descendants of collapsed
 * branches. `collapsedAtEntry` is part of the frozen entry snapshot; the
 * step list itself never skips collapsed topics.
 */
export function buildPresentationSteps(
  state: MapState,
  maxLevel: number,
  collapsedAtEntry: ReadonlySet<number> | readonly number[] = [],
  scopeRootId?: number | null,
): PresentationStep[] {
  void collapsedAtEntry;
  const walk = (n: Topic): number[] => [
    n.id,
    ...childrenOf(state, n.id)
      .filter((c) => c.level <= maxLevel)
      .flatMap(walk),
  ];
  let ids: number[];
  if (scopeRootId != null) {
    const root = getTopic(state, scopeRootId);
    ids = root && root.level <= maxLevel ? walk(root) : [];
  } else {
    ids = rootsOf(state)
      .filter((r) => r.level <= maxLevel)
      .flatMap(walk);
  }
  return [{ kind: "overview" }, ...ids.map((topicId): PresentationStep => ({ kind: "topic", topicId }))];
}

/**
 * The visible state at a presentation step, computed from the entry
 * snapshot: ancestors of every topic step up to `index` are virtually
 * expanded on a clone, so going backwards re-collapses later branches by
 * prefix. The snapshot itself is never mutated.
 */
export function presentationVirtualState(
  state: MapState,
  steps: PresentationStep[],
  index: number,
  scopeRootId?: number | null,
): MapState {
  const expanded = new Set<number>();
  const last = Math.max(0, Math.min(index, steps.length - 1));
  for (let i = 1; i <= last; i += 1) {
    const step = steps[i];
    if (step.kind !== "topic") continue;
    let parentId = getTopic(state, step.topicId)?.parent ?? 0;
    while (parentId !== 0) {
      expanded.add(parentId);
      if (scopeRootId != null && parentId === scopeRootId) break;
      parentId = getTopic(state, parentId)?.parent ?? 0;
    }
  }
  const clone = cloneState(state);
  if (expanded.size > 0) {
    clone.nodes = clone.nodes.map((n) => (expanded.has(n.id) ? { ...n, collapsed: false } : n));
  }
  if (scopeRootId != null && getTopic(clone, scopeRootId)) {
    const keep = new Set<number>([scopeRootId]);
    const stack = [scopeRootId];
    while (stack.length) {
      const id = stack.pop() as number;
      for (const n of clone.nodes) {
        if (n.parent === id && !keep.has(n.id)) { keep.add(n.id); stack.push(n.id); }
      }
    }
    clone.nodes = clone.nodes.filter((n) => keep.has(n.id)).map((n) => (n.id === scopeRootId ? { ...n, parent: 0 } : n));
  }
  return clone;
}

/** Fold a string for outline search: đ→d, strip accents (NFD), lowercase. */
export function foldForSearch(value: string): string {
  return foldWithMap(value).folded;
}

function foldWithMap(value: string): { folded: string; starts: number[]; ends: number[] } {
  let folded = "";
  const starts: number[] = [];
  const ends: number[] = [];
  let i = 0;
  for (const cp of value) {
    const base = cp
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    for (const ch of base.toLowerCase()) {
      folded += ch;
      starts.push(i);
      ends.push(i + cp.length);
    }
    i += cp.length;
  }
  return { folded, starts, ends };
}

/**
 * Intervals [start, end) in the original string covered by every occurrence
 * of the folded query in the folded text, merged when overlapping.
 */
export function highlightIntervals(text: string, foldedQuery: string): [number, number][] {
  if (!foldedQuery) return [];
  const { folded, starts, ends } = foldWithMap(text);
  const raw: [number, number][] = [];
  let from = 0;
  for (;;) {
    const at = folded.indexOf(foldedQuery, from);
    if (at < 0) break;
    raw.push([starts[at], ends[at + foldedQuery.length - 1]]);
    from = at + 1;
  }
  const merged: [number, number][] = [];
  for (const iv of raw) {
    const last = merged[merged.length - 1];
    if (last && iv[0] <= last[1]) last[1] = Math.max(last[1], iv[1]);
    else merged.push([...iv]);
  }
  return merged;
}

/** One place a topic matched an outline search: its name (`text`) or its
 *  Định nghĩa (`def`), in one language. `lang` is null only for a legacy
 *  `textOf` candidate that is not stored in either map. */
export interface OutlineSearchMatch {
  field: "text" | "def";
  lang: string | null;
  text: string;
}

export interface OutlineSearchHit {
  topic: Topic;
  matches: OutlineSearchMatch[];
}

/**
 * Outline search over topics at or above maxLevel, ignoring collapsed
 * branches. Preorder, no result cap. `query` must already be folded+trimmed.
 * Multi-language (EU vòng 2 luồng 22 điểm 5): a topic matches when the query
 * appears in ANY language of its `text` or `def` — not only the current
 * language — and every matching place is reported in `matches` so the UI can
 * say where it matched. An optional `textOf` adds its (derived) string as an
 * extra text candidate for callers that display a computed name.
 */
export function searchOutlineDetailed(
  state: MapState,
  maxLevel: number,
  foldedQuery: string,
  onlyUnfinished: boolean,
  textOf?: (topic: Topic) => string,
): OutlineSearchHit[] {
  if (!rootsOf(state).length || !foldedQuery) return [];
  const matchesOf = (n: Topic): OutlineSearchMatch[] => {
    const out: OutlineSearchMatch[] = [];
    const seen = new Set<string>();
    const push = (field: OutlineSearchMatch["field"], lang: string | null, text: string) => {
      if (!text || !foldForSearch(text).includes(foldedQuery)) return;
      const key = `${field} ${lang ?? ""} ${text}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ field, lang, text });
    };
    const langs = [...state.langs, ...Object.keys(n.text).filter((l) => !state.langs.includes(l)), ...Object.keys(n.def).filter((l) => !state.langs.includes(l) && !(n.text[l]))];
    for (const lang of langs) {
      if (n.text[lang]) push("text", lang, n.text[lang]);
      if (n.def[lang]) push("def", lang, n.def[lang]);
    }
    if (textOf) {
      const derived = textOf(n);
      if (derived && !out.some((m) => m.text === derived)) push("text", null, derived);
    }
    return out;
  };
  const walk = (n: Topic): OutlineSearchHit[] => {
    const matches = matchesOf(n);
    const self =
      matches.length > 0 &&
      (!onlyUnfinished || (n.done !== null && !n.done));
    const below = childrenOf(state, n.id)
      .filter((c) => c.level <= maxLevel)
      .flatMap(walk);
    return [...(self ? [{ topic: n, matches }] : []), ...below];
  };
  return rootsOf(state)
    .filter((r) => r.level <= maxLevel)
    .flatMap(walk);
}

/**
 * Outline search over topics at or above maxLevel, ignoring collapsed
 * branches. Preorder, no result cap. `query` must already be folded+trimmed.
 * Multi-language: matches any language in `text`/`def` (see
 * searchOutlineDetailed for the matching places).
 */
export function searchOutline(
  state: MapState,
  maxLevel: number,
  foldedQuery: string,
  onlyUnfinished: boolean,
  textOf: (topic: Topic) => string,
): Topic[] {
  return searchOutlineDetailed(state, maxLevel, foldedQuery, onlyUnfinished, textOf).map((h) => h.topic);
}

/** Occurrences a find-and-replace would really change, per PO-FR7/FR10. */
export interface FindReplaceStats {
  occurrences: number;
  topics: number;
  /** Topics with matches left unchanged: excluded ids, or a result that
   *  trims to empty (a topic name may never be empty). */
  skipped: number;
}

export interface FindReplaceResult extends FindReplaceStats {
  state: MapState;
}

/** Non-overlapping match intervals of `needle` in `text`, left to right.
 *  Folded mode searches the folded text and maps each span back onto the
 *  original; exact mode searches the original verbatim. Never a regex. */
function findReplaceIntervals(text: string, needle: string, exactMatch: boolean): [number, number][] {
  if (!needle) return [];
  const intervals: [number, number][] = [];
  if (exactMatch) {
    let from = 0;
    for (;;) {
      const at = text.indexOf(needle, from);
      if (at < 0) break;
      intervals.push([at, at + needle.length]);
      from = at + needle.length;
    }
    return intervals;
  }
  const { folded, starts, ends } = foldWithMap(text);
  let from = 0;
  for (;;) {
    const at = folded.indexOf(needle, from);
    if (at < 0) break;
    intervals.push([starts[at], ends[at + needle.length - 1]]);
    from = at + needle.length;
  }
  return intervals;
}

interface FindReplacePlan {
  stats: FindReplaceStats;
  nextTextById: Map<number, string>;
}

/** One scan shared by count and apply so the preview always equals the
 *  real change (PO-FR10): every topic in `state.nodes` (root included,
 *  any level, collapsed or not) in the single language `lang`. Topics
 *  without that language key never participate. */
function planFindReplace(
  state: MapState,
  lang: string,
  query: string,
  replacement: string,
  exactMatch: boolean,
  excludeIds: Iterable<number>,
): FindReplacePlan {
  const stats: FindReplaceStats = { occurrences: 0, topics: 0, skipped: 0 };
  const nextTextById = new Map<number, string>();
  const needle = exactMatch ? query.trim() : foldForSearch(query.trim());
  if (!needle) return { stats, nextTextById };
  const excluded = new Set(excludeIds);
  for (const topic of state.nodes) {
    const text = topic.text[lang];
    if (typeof text !== "string") continue;
    const intervals = findReplaceIntervals(text, needle, exactMatch);
    if (!intervals.length) continue;
    if (excluded.has(topic.id)) {
      stats.skipped += 1;
      continue;
    }
    let replaced = "";
    let pos = 0;
    for (const [a, b] of intervals) {
      replaced += text.slice(pos, a) + replacement;
      pos = b;
    }
    replaced += text.slice(pos);
    const trimmed = replaced.trim();
    if (!trimmed) {
      stats.skipped += 1;
      continue;
    }
    if (trimmed === text) continue;
    stats.occurrences += intervals.length;
    stats.topics += 1;
    nextTextById.set(topic.id, trimmed);
  }
  return { stats, nextTextById };
}

/** Preview a find-and-replace (PO-FR6/FR10): the exact statistics
 *  `applyFindReplace` with the same inputs would report. */
export function countFindReplace(
  state: MapState,
  lang: string,
  query: string,
  replacement: string,
  exactMatch: boolean,
  excludeIds: Iterable<number> = [],
): FindReplaceStats {
  return planFindReplace(state, lang, query, replacement, exactMatch, excludeIds).stats;
}

export interface FindMatchTopic {
  id: number;
  text: string;
  intervals: [number, number][];
}

/** Topics (preorder) a find-and-replace with `replacement` would change,
 *  with their match intervals, for next/prev navigation and highlighting.
 *  Same participation rules as `planFindReplace`: excluded ids and matches
 *  whose result would trim to empty (or change nothing) are left out. */
export function listFindMatches(
  state: MapState,
  lang: string,
  query: string,
  replacement: string,
  exactMatch: boolean,
  excludeIds: Iterable<number> = [],
): FindMatchTopic[] {
  const needle = exactMatch ? query.trim() : foldForSearch(query.trim());
  if (!needle) return [];
  const excluded = new Set(excludeIds);
  const out: FindMatchTopic[] = [];
  const walk = (topic: Topic): void => {
    const text = topic.text[lang];
    if (typeof text === "string" && !excluded.has(topic.id)) {
      const intervals = findReplaceIntervals(text, needle, exactMatch);
      if (intervals.length) {
        let replaced = "";
        let pos = 0;
        for (const [a, b] of intervals) { replaced += text.slice(pos, a) + replacement; pos = b; }
        replaced += text.slice(pos);
        const trimmed = replaced.trim();
        if (trimmed && trimmed !== text) out.push({ id: topic.id, text, intervals });
      }
    }
    for (const child of childrenOf(state, topic.id)) walk(child);
  };
  for (const root of rootsOf(state)) walk(root);
  return out;
}

/** Replace every non-overlapping match in the single language `lang`
 *  (PO-FR1..FR4). The trimmed query is matched as plain text — folded
 *  (đ→d, accents stripped, case-insensitive) by default, verbatim when
 *  `exactMatch`. The replacement is inserted verbatim and the result
 *  trimmed at both ends; a topic whose result would trim to empty is
 *  skipped unchanged, as is any id in `excludeIds`. With nothing to
 *  change the input state is returned by reference. */
export function applyFindReplace(
  state: MapState,
  lang: string,
  query: string,
  replacement: string,
  exactMatch: boolean,
  excludeIds: Iterable<number> = [],
): FindReplaceResult {
  const { stats, nextTextById } = planFindReplace(state, lang, query, replacement, exactMatch, excludeIds);
  if (!nextTextById.size) return { ...stats, state };
  return {
    ...stats,
    state: {
      ...state,
      nodes: state.nodes.map((n) => {
        const next = nextTextById.get(n.id);
        return next === undefined ? n : { ...n, text: { ...n.text, [lang]: next } };
      }),
    },
  };
}

export function addTopic(
  state: MapState,
  parentId: number,
  lang: string,
  text = "Ý mới",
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
    shape: null,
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
): { state: MapState; id: number } {
  const topic = getTopic(state, id);
  if (!topic || topic.parent === 0) return { state, id: -1 };
  return addTopic(state, topic.parent, lang, text);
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

export function setPosition(state: MapState, id: number, x: number, y: number): MapState {
  if (!getTopic(state, id)) return state;
  return patch(state, id, { x: Math.max(0, x), y: Math.max(0, y) });
}

export function setText(state: MapState, id: number, lang: string, value: string): MapState {
  const topic = getTopic(state, id);
  if (!topic) return state;
  return patch(state, id, { text: { ...topic.text, [lang]: value } });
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
export type Recurrence = "daily" | "weekly" | "monthly";
export const RECURRENCES: readonly Recurrence[] = ["daily", "weekly", "monthly"];
export function sanitizeRecurrence(v: unknown): Recurrence | null {
  return typeof v === "string" && (RECURRENCES as readonly string[]).includes(v) ? v as Recurrence : null;
}
/** ADR 0095: next due from current due if on/early, else today+period; monthly clamps to month-end. */
export function nextDueDate(due: string, rpt: Recurrence, todayISO: string): string {
  const base = due < todayISO ? todayISO : due;
  if (rpt === "daily") return addDueDays(base, 1);
  if (rpt === "weekly") return addDueDays(base, 7);
  const [y,m,d] = base.split("-").map(Number);
  const nm = m === 12 ? 1 : m + 1, ny = m === 12 ? y + 1 : y;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  const pad=(n:number)=>String(n).padStart(2,"0");
  return `${ny}-${pad(nm)}-${pad(Math.min(d,last))}`;
}
export function setRecurrence(state: MapState, id: number, rpt: Recurrence | null): MapState {
  const t = getTopic(state, id); if (!t) return state;
  if (rpt !== null && !RECURRENCES.includes(rpt)) return state;
  if (rpt !== null && !sanitizeDueDate(t.due)) return state;
  return patch(state, id, { rpt });
}

/** Hạn validity (ADR 0045): YYYY-MM-DD and a real calendar day. */
export function isValidDueDate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y,m,d] = v.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m-1, d));
  return dt.getUTCFullYear()===y && dt.getUTCMonth()===m-1 && dt.getUTCDate()===d;
}
export function sanitizeDueDate(v: unknown): string | null { return isValidDueDate(v) ? v : null; }
/** ADR 0052 quick-pick arithmetic on local YYYY-MM-DD days (UTC noon-free math). */
export function addDueDays(iso: string, days: number): string {
  const [y,m,d]=iso.split("-").map(Number); const dt=new Date(Date.UTC(y,m-1,d+days));
  const pad=(n:number)=>String(n).padStart(2,"0");
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth()+1)}-${pad(dt.getUTCDate())}`;
}
/** Nearest Saturday from today inclusive; Sunday -> next Saturday (+6). */
export function nextSaturdayISO(iso: string): string {
  const [y,m,d]=iso.split("-").map(Number); const dow=new Date(Date.UTC(y,m-1,d)).getUTCDay();
  return addDueDays(iso, dow===0 ? 6 : 6-dow);
}
export function dueQuickPicks(todayISO: string): {key:"today"|"tomorrow"|"plus7"|"weekend"; value:string}[] {
  const weekend = nextSaturdayISO(todayISO);
  const picks: {key:"today"|"tomorrow"|"plus7"|"weekend"; value:string}[] = [{key:"today",value:todayISO},{key:"tomorrow",value:addDueDays(todayISO,1)},{key:"plus7",value:addDueDays(todayISO,7)}];
  if (weekend !== todayISO) picks.push({key:"weekend",value:weekend});
  return picks;
}
export function localTodayISO(now: Date = new Date()): string {
  const pad=(n:number)=>String(n).padStart(2,"0");
  return `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
}
export function dueDayDiff(due: string, today: string): number {
  const p=(x:string)=>{const [y,m,d]=x.split("-").map(Number); return Date.UTC(y,m-1,d);};
  return Math.round((p(due)-p(today))/86400000);
}
export type DueStatus = "none" | "done" | "overdue" | "today" | "upcoming";
export function dueStatus(topic: Pick<Topic,"done"|"due">, today: string = localTodayISO()): DueStatus {
  const due = sanitizeDueDate(topic.due); if (!due) return "none";
  if (topic.done === true) return "done";
  if (topic.done !== false) return "none"; // hạn chỉ gắn với Việc (checkbox)
  const diff = dueDayDiff(due, today);
  return diff < 0 ? "overdue" : diff === 0 ? "today" : "upcoming";
}
export function setDue(state: MapState, id: number, due: string | null): MapState {
  const t = getTopic(state, id); if (!t) return state;
  const clean = due === null || due === "" ? null : sanitizeDueDate(due);
  if (due && !clean) return state;
  return patch(state, id, clean ? { due: clean } : { due: null, rpt: null });
}
export function compareDue(a: Topic, b: Topic, today: string = localTodayISO()): number {
  const rank=(t:Topic)=>{const s=dueStatus(t,today); return s==="overdue"?0:s==="today"?1:s==="upcoming"?2:3;};
  const r=rank(a)-rank(b); if(r) return r;
  return (sanitizeDueDate(a.due) ?? "9999-12-31").localeCompare(sanitizeDueDate(b.due) ?? "9999-12-31");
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
export function setTopicImage(state: MapState, id: number, image: NodeImageRef | null): MapState {
  if (!getTopic(state, id)) return state;
  const clean = image ? sanitizeNodeImage({ r: image.ref, h: image.hash, b: image.bytes, w: image.w, ht: image.h, m: image.mime }) : null;
  if (image && !clean) return state;
  return patch(state, id, { image: clean });
}

export function mediaBytesOf(state: MapState): number {
  return state.nodes.reduce((sum, n) => sum + (n.image?.bytes ?? 0) + (n.attachments ?? []).reduce((a, x) => a + x.bytes, 0), 0);
}
export function addAttachment(state: MapState, id: number, raw: unknown): MapState {
  const topic = getTopic(state, id); if (!topic) return state;
  const clean = sanitizeAttachment(raw); if (!clean) return state;
  const cur = topic.attachments ?? [];
  if (cur.length >= ATTACHMENTS_MAX_PER_TOPIC || cur.some((a) => a.id === clean.id)) return state;
  return patch(state, id, { attachments: [...cur, clean] });
}
export function removeAttachment(state: MapState, id: number, attachmentId: string): MapState {
  const topic = getTopic(state, id); if (!topic?.attachments?.length) return state;
  const next = topic.attachments.filter((a) => a.id !== attachmentId);
  if (next.length === topic.attachments.length) return state;
  return patch(state, id, { attachments: next.length ? next : null });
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

/**
 * Validate a Liên kết ngoài value: http/https only, trimmed, max 2048 chars.
 * Returns the trimmed original string, or null when invalid.
 */
export function normalizeExternalUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (!v || v.length > 2048) return null;
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:" ? v : null;
  } catch {
    return null;
  }
}

/** Set (or clear) a topic's Liên kết ngoài. Invalid values are a no-op. */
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
/** Gap between separate root trees in a multi-root layout (ADR 0068). */
export const ROOT_LAYOUT_GAP = 72;

type LayoutOneFn = (state: MapState, maxLevel: number, opts: AutoLayoutOptions, rootId: number) => MapState;

/** Multi-root stacking (ADR 0068): lay out each root with the single-tree
 *  algorithm in its own frame, then stack the frames in root order with no
 *  overlap. Vertical stacking for auto/balanced/radial, horizontal for
 *  topdown. A single root returns the single-tree result untouched, so
 *  one-root maps lay out byte-identically to before. */
function stackRootLayouts(
  state: MapState,
  maxLevel: number,
  opts: AutoLayoutOptions,
  mode: LayoutMode,
  one: LayoutOneFn,
): MapState {
  const roots = rootsOf(state);
  if (roots.length === 0) return state;
  if (roots.length === 1) return one(state, maxLevel, opts, roots[0].id);
  const horizontal = mode === "topdown";
  const primaryLang = opts.primaryLang ?? state.langs[0];
  const secondLang =
    opts.secondLang === undefined ? (state.langs.find((c) => c !== primaryLang) ?? null) : opts.secondLang;
  const sizeOf = (n: Topic): NodeSize => {
    const parent = getTopic(state, n.parent);
    return nodeSizeFor(n, {
      primaryLang,
      secondLang,
      parentIsRoot: !!parent && parent.parent === 0,
      showSecond:
        secondLang !== null &&
        (opts.showSecondFor ? opts.showSecondFor(n) : (opts.showSecond ?? maxLevel > 1)),
    });
  };
  const positioned = new Map<number, { x: number; y: number }>();
  let cursor = 24;
  for (const root of roots) {
    const laid = one(state, maxLevel, opts, root.id);
    const ids = [root.id, ...descendantsOf(state, root.id)];
    let min = Number.POSITIVE_INFINITY;
    let max = Number.NEGATIVE_INFINITY;
    for (const id of ids) {
      const n = getTopic(laid, id);
      if (!n) continue;
      const s = sizeOf(n);
      if (horizontal) {
        min = Math.min(min, n.x);
        max = Math.max(max, n.x + s.width);
      } else {
        min = Math.min(min, n.y);
        max = Math.max(max, n.y + s.height);
      }
    }
    if (!Number.isFinite(min)) continue;
    const shift = cursor - min;
    for (const id of ids) {
      const n = getTopic(laid, id);
      if (!n) continue;
      positioned.set(id, horizontal ? { x: n.x + shift, y: n.y } : { x: n.x, y: n.y + shift });
    }
    cursor += max - min + ROOT_LAYOUT_GAP;
  }
  return {
    ...state,
    nodes: state.nodes.map((n) => {
      const p = positioned.get(n.id);
      return p ? { ...n, x: p.x, y: p.y } : n;
    }),
  };
}

function autoLayoutOne(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}, rootId = 1): MapState {
  const root = getTopic(state, rootId);
  if (!root) return state;
  const primaryLang = opts.primaryLang ?? state.langs[0];
  const secondLang =
    opts.secondLang === undefined
      ? (state.langs.find((c) => c !== primaryLang) ?? null)
      : opts.secondLang;
  const sizeOf = (n: Topic): NodeSize =>
    nodeSizeFor(n, {
      primaryLang,
      secondLang,
      parentIsRoot: getTopic(state, n.parent)?.parent === 0,
      showSecond:
        secondLang !== null &&
        (opts.showSecondFor ? opts.showSecondFor(n) : (opts.showSecond ?? maxLevel > 1)),
    });
  const kidsOf = (n: Topic): Topic[] =>
    n.collapsed ? [] : childrenOf(state, n.id).filter((c) => c.level <= maxLevel);

  // Column widths from the widest visible node at each depth.
  const sizes = new Map<number, NodeSize>();
  const colW: number[] = [];
  const collect = (n: Topic, depth: number) => {
    const s = sizeOf(n);
    sizes.set(n.id, s);
    colW[depth] = Math.max(colW[depth] ?? 0, s.width);
    kidsOf(n).forEach((c) => collect(c, depth + 1));
  };
  collect(root, 0);
  const colX: number[] = [];
  for (let d = 0; d < colW.length; d++) {
    colX[d] = d === 0 ? 24 : colX[d - 1] + colW[d - 1] + AUTO_NODE_GAP_X;
  }

  // Vertical pass in a local frame whose origin is the subtree extent's
  // top; returns the extent height so sibling subtrees stack by their
  // measured heights. A parent taller than the gap between its extreme
  // children extends the extent above the first child — handled by the
  // final shift.
  const pos = new Map<number, { x: number; y: number }>();
  const layoutY = (n: Topic, depth: number): { ids: number[]; height: number } => {
    const size = sizes.get(n.id) ?? nodeSizeFor(n);
    const kids = kidsOf(n);
    if (!kids.length) {
      pos.set(n.id, { x: colX[depth], y: 0 });
      return { ids: [n.id], height: size.height };
    }
    const ids: number[] = [n.id];
    let cursor = 0;
    for (const kid of kids) {
      const r = layoutY(kid, depth + 1);
      for (const id of r.ids) {
        const p = pos.get(id);
        if (p) p.y += cursor;
        ids.push(id);
      }
      cursor += r.height + AUTO_NODE_GAP_Y;
    }
    const first = pos.get(kids[0].id);
    const last = pos.get(kids[kids.length - 1].id);
    const firstSize = sizes.get(kids[0].id);
    const lastSize = sizes.get(kids[kids.length - 1].id);
    let parentY = 0;
    if (first && last && firstSize && lastSize) {
      const firstCenter = first.y + firstSize.height / 2;
      const lastCenter = last.y + lastSize.height / 2;
      parentY = (firstCenter + lastCenter) / 2 - size.height / 2;
    }
    pos.set(n.id, { x: colX[depth], y: parentY });
    const extentTop = Math.min(0, parentY);
    const extentBottom = Math.max(cursor - AUTO_NODE_GAP_Y, parentY + size.height);
    if (extentTop !== 0) {
      for (const id of ids) {
        const p = pos.get(id);
        if (p) p.y -= extentTop;
      }
    }
    return { ids, height: extentBottom - extentTop };
  };
  layoutY(root, 0);
  for (const p of pos.values()) p.y += 24;

  return {
    ...state,
    nodes: state.nodes.map((n) => {
      const p = pos.get(n.id);
      return p ? { ...n, ...p } : n;
    }),
  };
}

/**
 * Lay topics out top-to-bottom (PO-LAY3, ADR 0030): the transpose of
 * autoLayout sharing its pure sizing and visibility rule. Each structural
 * depth is a row: row 0 at y=24, each later row 48px (AUTO_NODE_GAP_X)
 * after the tallest node of the row above. Horizontally, sibling subtrees
 * stack left-to-right by measured subtree width (AUTO_NODE_GAP_Y = 18px
 * apart; subtree width = node width for a leaf, otherwise the children's
 * total plus gaps, at least the node's own width) and a parent is centred
 * between its first and last visible children — a parent wider than the
 * child cluster shifts the cluster right so nothing overflows the left
 * edge. The whole tree is normalised so its min corner is (24, 24). Only
 * visible topics move — hidden topics keep their stored positions.
 */
function topDownLayoutOne(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}, rootId = 1): MapState {
  const root = getTopic(state, rootId);
  if (!root) return state;
  const primaryLang = opts.primaryLang ?? state.langs[0];
  const secondLang =
    opts.secondLang === undefined
      ? (state.langs.find((c) => c !== primaryLang) ?? null)
      : opts.secondLang;
  const sizeOf = (n: Topic): NodeSize =>
    nodeSizeFor(n, {
      primaryLang,
      secondLang,
      parentIsRoot: getTopic(state, n.parent)?.parent === 0,
      showSecond:
        secondLang !== null &&
        (opts.showSecondFor ? opts.showSecondFor(n) : (opts.showSecond ?? maxLevel > 1)),
    });
  const kidsOf = (n: Topic): Topic[] =>
    n.collapsed ? [] : childrenOf(state, n.id).filter((c) => c.level <= maxLevel);

  // Row heights from the tallest visible node at each structural depth.
  const sizes = new Map<number, NodeSize>();
  const rowH: number[] = [];
  const collect = (n: Topic, depth: number) => {
    const s = sizeOf(n);
    sizes.set(n.id, s);
    rowH[depth] = Math.max(rowH[depth] ?? 0, s.height);
    kidsOf(n).forEach((c) => collect(c, depth + 1));
  };
  collect(root, 0);
  const rowY: number[] = [];
  for (let d = 0; d < rowH.length; d++) {
    rowY[d] = d === 0 ? 0 : rowY[d - 1] + rowH[d - 1] + AUTO_NODE_GAP_X;
  }

  // Horizontal pass in a local frame whose origin is the subtree extent's
  // left edge; returns the extent width so sibling subtrees stack by their
  // measured widths. A parent wider than its child cluster extends the
  // extent left of the first child — handled by the final shift.
  const pos = new Map<number, { x: number; y: number }>();
  const layoutX = (n: Topic, depth: number): { ids: number[]; width: number } => {
    const size = sizes.get(n.id) ?? nodeSizeFor(n);
    const kids = kidsOf(n);
    if (!kids.length) {
      pos.set(n.id, { x: 0, y: rowY[depth] });
      return { ids: [n.id], width: size.width };
    }
    const ids: number[] = [n.id];
    let cursor = 0;
    for (const kid of kids) {
      const r = layoutX(kid, depth + 1);
      for (const id of r.ids) {
        const p = pos.get(id);
        if (p) p.x += cursor;
        ids.push(id);
      }
      cursor += r.width + AUTO_NODE_GAP_Y;
    }
    const first = pos.get(kids[0].id);
    const last = pos.get(kids[kids.length - 1].id);
    const firstSize = sizes.get(kids[0].id);
    const lastSize = sizes.get(kids[kids.length - 1].id);
    let parentX = 0;
    if (first && last && firstSize && lastSize) {
      const firstCenter = first.x + firstSize.width / 2;
      const lastCenter = last.x + lastSize.width / 2;
      parentX = (firstCenter + lastCenter) / 2 - size.width / 2;
    }
    pos.set(n.id, { x: parentX, y: rowY[depth] });
    const extentLeft = Math.min(0, parentX);
    const extentRight = Math.max(cursor - AUTO_NODE_GAP_Y, parentX + size.width);
    if (extentLeft !== 0) {
      for (const id of ids) {
        const p = pos.get(id);
        if (p) p.x -= extentLeft;
      }
    }
    return { ids, width: extentRight - extentLeft };
  };
  layoutX(root, 0);
  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  for (const p of pos.values()) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
  }
  for (const p of pos.values()) {
    p.x += 24 - minX;
    p.y += 24 - minY;
  }

  return {
    ...state,
    nodes: state.nodes.map((n) => {
      const p = pos.get(n.id);
      return p ? { ...n, ...p } : n;
    }),
  };
}

/**
 * Lay topics out balanced left-right (ADR 0034): the root's children are
 * split at a continuous prefix cut k minimising |left subtree height −
 * right subtree height| (heights measured exactly as in autoLayout's
 * vertical pass), so reading order is preserved — no greedy per-sibling
 * assignment. The left prefix grows leftwards from the root, the right
 * suffix rightwards; deeper levels keep growing away from the root on
 * their side. Sizing/visibility match autoLayout; a parent is centred
 * between its first and last visible child's centres; the whole tree is
 * normalised so its min corner is (24, 24). Only visible topics move.
 */
function balancedLayoutOne(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}, rootId = 1): MapState {
  const root = getTopic(state, rootId);
  if (!root) return state;
  const primaryLang = opts.primaryLang ?? state.langs[0];
  const secondLang =
    opts.secondLang === undefined
      ? (state.langs.find((c) => c !== primaryLang) ?? null)
      : opts.secondLang;
  const sizeOf = (n: Topic): NodeSize =>
    nodeSizeFor(n, {
      primaryLang,
      secondLang,
      parentIsRoot: getTopic(state, n.parent)?.parent === 0,
      showSecond:
        secondLang !== null &&
        (opts.showSecondFor ? opts.showSecondFor(n) : (opts.showSecond ?? maxLevel > 1)),
    });
  const kidsOf = (n: Topic): Topic[] =>
    n.collapsed ? [] : childrenOf(state, n.id).filter((c) => c.level <= maxLevel);

  const sizes = new Map<number, NodeSize>();
  const colW: number[] = [];
  const collect = (n: Topic, depth: number) => {
    const s = sizeOf(n);
    sizes.set(n.id, s);
    colW[depth] = Math.max(colW[depth] ?? 0, s.width);
    kidsOf(n).forEach((c) => collect(c, depth + 1));
  };
  collect(root, 0);
  // Column left edges for a rightward subtree of depth d (0 = the subtree's
  // own first column), 48px after the widest node of the previous column.
  const colX: number[] = [];
  for (let d = 0; d < colW.length; d++) {
    colX[d] = d === 0 ? 0 : colX[d - 1] + (colW[d - 1] ?? 0) + AUTO_NODE_GAP_X;
  }
  // Local column origin for a subtree rooted at depth 1.
  const localColX = (d: number) => (colX[d] ?? 0) - (colX[1] ?? 0);

  const pos = new Map<number, { x: number; y: number }>();
  // Rightward layout of one subtree in a local frame; returns ids, the
  // measured subtree height, and the extent width.
  const layoutSubtree = (n: Topic, depth: number): { ids: number[]; height: number; width: number } => {
    const size = sizes.get(n.id) ?? nodeSizeFor(n);
    const kids = kidsOf(n);
    if (!kids.length) {
      pos.set(n.id, { x: localColX(depth), y: 0 });
      return { ids: [n.id], height: size.height, width: localColX(depth) + size.width };
    }
    const ids: number[] = [n.id];
    let cursor = 0;
    let width = localColX(depth) + size.width;
    for (const kid of kids) {
      const r = layoutSubtree(kid, depth + 1);
      for (const id of r.ids) {
        const p = pos.get(id);
        if (p) p.y += cursor;
        ids.push(id);
      }
      width = Math.max(width, r.width);
      cursor += r.height + AUTO_NODE_GAP_Y;
    }
    const first = pos.get(kids[0].id);
    const last = pos.get(kids[kids.length - 1].id);
    const firstSize = sizes.get(kids[0].id);
    const lastSize = sizes.get(kids[kids.length - 1].id);
    let parentY = 0;
    if (first && last && firstSize && lastSize) {
      const firstCenter = first.y + firstSize.height / 2;
      const lastCenter = last.y + lastSize.height / 2;
      parentY = (firstCenter + lastCenter) / 2 - size.height / 2;
    }
    pos.set(n.id, { x: localColX(depth), y: parentY });
    const extentTop = Math.min(0, parentY);
    const extentBottom = Math.max(cursor - AUTO_NODE_GAP_Y, parentY + size.height);
    if (extentTop !== 0) {
      for (const id of ids) {
        const p = pos.get(id);
        if (p) p.y -= extentTop;
      }
    }
    return { ids, height: extentBottom - extentTop, width };
  };

  const rootKids = kidsOf(root);
  const rootSize = sizes.get(root.id) ?? nodeSizeFor(root);
  if (!rootKids.length) {
    pos.set(root.id, { x: 0, y: 0 });
  } else {
    // Measure each root-child subtree height in a scratch pass, then pick
    // the prefix cut minimising the height imbalance (groups include the
    // 18px gaps between stacked siblings; an empty group counts 0).
    const measured = rootKids.map((kid) => {
      const save = new Map<number, { x: number; y: number }>();
      for (const [id, p] of pos) save.set(id, { ...p });
      const r = layoutSubtree(kid, 1);
      // Roll back scratch positions; the real pass below re-lays out.
      pos.clear();
      for (const [id, p] of save) pos.set(id, p);
      return r.height;
    });
    const groupHeight = (hs: number[]) =>
      hs.length ? hs.reduce((a, b) => a + b, 0) + AUTO_NODE_GAP_Y * (hs.length - 1) : 0;
    let cut = 0;
    let best = Number.POSITIVE_INFINITY;
    for (let k = 0; k <= rootKids.length; k++) {
      const diff = Math.abs(groupHeight(measured.slice(0, k)) - groupHeight(measured.slice(k)));
      if (diff < best) {
        best = diff;
        cut = k;
      }
    }
    const leftKids = rootKids.slice(0, cut);
    const rightKids = rootKids.slice(cut);
    // Lay out each side in its own local frame (y stacked from 0), then
    // place: right subtrees at their measured x, left subtrees mirrored.
    const placeSide = (kids: Topic[], side: 1 | -1) => {
      let cursor = 0;
      for (const kid of kids) {
        const r = layoutSubtree(kid, 1);
        for (const id of r.ids) {
          const p = pos.get(id);
          if (!p) continue;
          const s = sizes.get(id) ?? nodeSizeFor(getTopic(state, id) ?? kid);
          const localX = p.x;
          const finalX = side > 0 ? localX : -(localX + s.width);
          pos.set(id, { x: finalX, y: p.y + cursor });
        }
        cursor += r.height + AUTO_NODE_GAP_Y;
      }
      return cursor > 0 ? cursor - AUTO_NODE_GAP_Y : 0;
    };
    placeSide(leftKids, -1);
    placeSide(rightKids, 1);
    // Root x: right group starts after root + gap; left group ends before
    // root - gap. In the local frame the root sits at x=0 (width rootSize),
    // right children keep local x shifted by rootSize.width + gap, left
    // children already end at -(rootSize.width + gap) after shifting.
    for (const id of [...pos.keys()]) {
      const p = pos.get(id);
      if (!p) continue;
      p.x += p.x < 0 ? -(rootSize.width + AUTO_NODE_GAP_X) : rootSize.width + AUTO_NODE_GAP_X;
      // Left-side x was -(localX + w): after the shift above its right edge
      // lands at -(rootSize.width + gap) + 0... correct by construction:
      // final right edge = p.x + w computed before shift = -(rootW+gap).
    }
    const firstKid = rootKids[0];
    const lastKid = rootKids[rootKids.length - 1];
    const first = pos.get(firstKid.id);
    const last = pos.get(lastKid.id);
    const firstSize = sizes.get(firstKid.id);
    const lastSize = sizes.get(lastKid.id);
    let rootY = 0;
    if (first && last && firstSize && lastSize) {
      rootY = (first.y + firstSize.height / 2 + (last.y + lastSize.height / 2)) / 2 - rootSize.height / 2;
    }
    pos.set(root.id, { x: 0, y: rootY });
  }

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  for (const p of pos.values()) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
  }
  for (const p of pos.values()) {
    p.x += 24 - minX;
    p.y += 24 - minY;
  }
  return {
    ...state,
    nodes: state.nodes.map((n) => {
      const p = pos.get(n.id);
      return p ? { ...n, ...p } : n;
    }),
  };
}

/** Ring gap for radial layout (ADR 0035): 18px (AUTO_NODE_GAP_Y) between rings. */
export const RADIAL_RING_GAP = AUTO_NODE_GAP_Y;

/**
 * Lay topics out radially (PO radial, ADR 0035): root at centre, each
 * structural ring at radius r(d) = r(d-1) + ring diameter + 18px, where
 * ring diameter = max over visible nodes at depth d of max(width, height)
 * from nodeSizeFor. Each branch's arc is proportional to its visible-leaf
 * count (a collapsed branch counts as one leaf); deeper levels split the
 * parent's arc by the same proportion, preserving sibling order, arcs
 * contiguous. Arcs start at −90° (top) and sweep clockwise; a node sits
 * at its arc's mid-angle, box always horizontal (never rotated).
 * Visibility/sizing match autoLayout; hidden topics keep stored positions.
 * Normalised so the min corner is (24, 24). Known v1 limit: no cross-arc
 * collision pass — deep kits may overlap text (ADR 0035).
 */
function radialLayoutOne(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}, rootId = 1): MapState {
  const root = getTopic(state, rootId);
  if (!root) return state;
  const primaryLang = opts.primaryLang ?? state.langs[0];
  const secondLang =
    opts.secondLang === undefined
      ? (state.langs.find((c) => c !== primaryLang) ?? null)
      : opts.secondLang;
  const sizeOf = (n: Topic): NodeSize =>
    nodeSizeFor(n, {
      primaryLang,
      secondLang,
      parentIsRoot: getTopic(state, n.parent)?.parent === 0,
      showSecond:
        secondLang !== null &&
        (opts.showSecondFor ? opts.showSecondFor(n) : (opts.showSecond ?? maxLevel > 1)),
    });
  const kidsOf = (n: Topic): Topic[] =>
    n.collapsed ? [] : childrenOf(state, n.id).filter((c) => c.level <= maxLevel);

  const sizes = new Map<number, NodeSize>();
  const ringDiam: number[] = [];
  const collect = (n: Topic, depth: number) => {
    const s = sizeOf(n);
    sizes.set(n.id, s);
    ringDiam[depth] = Math.max(ringDiam[depth] ?? 0, s.width, s.height);
    kidsOf(n).forEach((c) => collect(c, depth + 1));
  };
  collect(root, 0);
  const radius: number[] = [0];
  for (let d = 1; d < ringDiam.length; d++) {
    radius[d] = radius[d - 1] + ringDiam[d] + RADIAL_RING_GAP;
  }

  const leafWeight = (n: Topic): number => {
    const kids = kidsOf(n);
    if (!kids.length) return 1;
    return kids.reduce((sum, c) => sum + leafWeight(c), 0);
  };

  const pos = new Map<number, { x: number; y: number }>();
  const rootSize = sizes.get(root.id) ?? nodeSizeFor(root);
  pos.set(root.id, { x: -rootSize.width / 2, y: -rootSize.height / 2 });

  const place = (n: Topic, depth: number, start: number, sweep: number) => {
    for (const kid of kidsOf(n)) {
      const kids = kidsOf(n);
      const total = kids.reduce((s, c) => s + leafWeight(c), 0) || 1;
      const w = leafWeight(kid);
      const kidSweep = (sweep * w) / total;
      const mid = start + kidSweep / 2;
      const kidSize = sizes.get(kid.id) ?? nodeSizeFor(kid);
      const r = radius[depth + 1] ?? 0;
      const cx = Math.cos(mid) * r;
      const cy = Math.sin(mid) * r;
      pos.set(kid.id, { x: cx - kidSize.width / 2, y: cy - kidSize.height / 2 });
      place(kid, depth + 1, start, kidSweep);
      start += kidSweep;
    }
  };
  place(root, 0, -Math.PI / 2, Math.PI * 2);

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  for (const p of pos.values()) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
  }
  for (const p of pos.values()) {
    p.x += 24 - minX;
    p.y += 24 - minY;
  }
  return {
    ...state,
    nodes: state.nodes.map((n) => {
      const p = pos.get(n.id);
      return p ? { ...n, ...p } : n;
    }),
  };
}

/** Multi-root layout (ADR 0068): each root laid out separately, stacked
 *  without overlap; a single root is identical to the pre-forest result. */
export function autoLayout(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}): MapState {
  return stackRootLayouts(state, maxLevel, opts, "auto", (s, m, o, id) => autoLayoutOne(s, m, o, id));
}
export function topDownLayout(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}): MapState {
  return stackRootLayouts(state, maxLevel, opts, "topdown", (s, m, o, id) => topDownLayoutOne(s, m, o, id));
}
export function balancedLayout(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}): MapState {
  return stackRootLayouts(state, maxLevel, opts, "balanced", (s, m, o, id) => balancedLayoutOne(s, m, o, id));
}
export function radialLayout(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}): MapState {
  return stackRootLayouts(state, maxLevel, opts, "radial", (s, m, o, id) => radialLayoutOne(s, m, o, id));
}

/**
 * Validate and load a mind-map file. Every problem is listed so the caller
 * can show the full list at once.
 *
 * Rules: `langs` is a non-empty array of codes; `root` is a topic; topic
 * text `t` exists for every lang; definitions `d` exist for every lang
 * below level 3; level `l` is 1, 2 or 3 and never below the parent's.
 */
export interface SkippedIcon {
  path: string;
  id: string;
  root: boolean;
}

export interface SkippedShape {
  path: string;
  id: string;
}
export type SkippedTopicColor = SkippedShape;

export interface SkippedExternalLink {
  path: string;
  url: string;
}

export interface SkippedImage { path: string; ref: string }

/**
 * AI chatbots usually wrap JSON in a ```json markdown fence, often with a
 * sentence before/after it. Extract the first fenced block when one exists
 * (dropping prose outside it); otherwise return the text trimmed.
 * shortcut: only the first fence is used — upgrade if an AI ever emits the
 * map JSON in a later block after an example block.
 */
export function extractJsonText(raw: string): string {
  const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/);
  const open = lines.findIndex((l) => /^\s*```\s*[^\s`]*\s*$/.test(l));
  if (open === -1) return raw.trim();
  const close = lines.findIndex((l, i) => i > open && /^\s*```\s*$/.test(l));
  const body = close === -1 ? lines.slice(open + 1) : lines.slice(open + 1, close);
  return body.join("\n").trim();
}

/** All fenced bodies (AI may emit an example block before the real map). */
function fencedBodies(raw: string): string[] {
  const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/);
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*```\s*[^\s`]*\s*$/.test(lines[i])) continue;
    const body: string[] = [];
    let j = i + 1;
    for (; j < lines.length; j++) {
      if (/^\s*```\s*$/.test(lines[j])) break;
      body.push(lines[j]);
    }
    out.push(body.join("\n").trim());
    i = j;
  }
  return out;
}

/** First balanced {...} span outside fences (prose-wrapped unfenced JSON). */
function balancedObjectSpan(raw: string): string | null {
  const start = raw.indexOf("{");
  if (start === -1) return null;
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < raw.length; i++) {
    const ch = raw[i];
    if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return raw.slice(start, i + 1);
  }
  return null;
}

function stripTrailingCommas(s: string): string {
  let out = "", inStr = false, esc = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inStr) { out += ch; if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') { inStr = true; out += ch; continue; }
    if (ch === "," ) { let k = i + 1; while (k < s.length && /\s/.test(s[k])) k++; if (s[k] === "}" || s[k] === "]") continue; }
    out += ch;
  }
  return out;
}

type AnyNode = Record<string, unknown>;
function asLangMap(v: unknown, primary: string): LangMap | undefined {
  if (typeof v === "string" && v.trim()) return { [primary]: v };
  if (v && typeof v === "object" && !Array.isArray(v)) {
    const o: LangMap = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) if (typeof val === "string" && val) o[k] = val;
    return Object.keys(o).length ? o : undefined;
  }
  return undefined;
}
function collectLangs(node: unknown, acc: Set<string>): void {
  if (!node || typeof node !== "object") return;
  const n = node as AnyNode;
  for (const f of ["t", "d"]) { const v = n[f]; if (v && typeof v === "object") for (const k of Object.keys(v)) acc.add(k); }
  const kids = n.c ?? n.children;
  if (Array.isArray(kids)) for (const c of kids) collectLangs(c, acc);
}
/** Lenient shape for pasted AI output only: wrapper unwrap, string t/d/title,
 *  `children` alias, missing langs inferred. Strict file imports keep the
 *  MindmapFile contract via parseMindmapDetailed (still throws on {} etc.). */
function normalizePastedMindmap(input: unknown): unknown {
  let obj: unknown = input;
  for (let depth = 0; depth < 3 && obj && typeof obj === "object" && !Array.isArray(obj) && !("root" in obj) && !("t" in obj); depth++) {
    const o = obj as AnyNode;
    const wrapped = o.mindmap ?? o.map ?? o.data ?? o.file;
    if (!wrapped || typeof wrapped !== "object") break;
    obj = wrapped;
  }
  if (Array.isArray(obj) && obj.length === 1) obj = obj[0];
  if (!obj || typeof obj !== "object" || !("root" in obj)) return obj;
  const rec = obj as AnyNode;
  const acc = new Set<string>();
  if (rec.title && typeof rec.title === "object") for (const k of Object.keys(rec.title)) acc.add(k);
  collectLangs(rec.root, acc);
  const ordered = ["vi", "en", ...[...acc].filter((l) => l !== "vi" && l !== "en").sort()];
  const langs: string[] = Array.isArray(rec.langs) && rec.langs.length ? rec.langs.filter((l: unknown) => typeof l === "string" && !!l) as string[] : ordered.filter((l) => acc.has(l));
  const primary = langs[0] ?? "vi";
  if (!langs.length) langs.push(primary);
  const normNode = (inputNode: unknown): unknown => {
    if (!inputNode || typeof inputNode !== "object") return inputNode;
    const n = inputNode as AnyNode;
    const t = asLangMap(n.t ?? n.text ?? n.title ?? n.name, primary) ?? {};
    const d = asLangMap(n.d ?? n.def ?? n.definition ?? n.description, primary);
    const fill = (m: LangMap) => { const src = m[primary] ?? Object.values(m)[0]; if (!src) return m; const o = { ...m }; for (const l of langs) if (!o[l]) o[l] = src; return o; };
    const kidsRaw = n.c ?? n.children ?? n.childs ?? [];
    const out: AnyNode = { ...n, t: fill(t), l: typeof n.l === "number" ? n.l : n.level, c: Array.isArray(kidsRaw) ? kidsRaw.map(normNode) : [] };
    if (d) out.d = fill(d); else delete out.d;
    return out;
  };
  const title = asLangMap(rec.title, primary);
  return { ...rec, langs, ...(title ? { title } : {}), root: normNode(rec.root) };
}

export const INVALID_MAP_JSON_MESSAGE =
  "Nội dung dán không phải JSON bản đồ hợp lệ — hãy dán nguyên khối JSON {...} của AI (bỏ lời giải thích quanh nó), rồi thử lại. / Pasted content is not a valid map JSON — paste the AI's raw {...} JSON block without surrounding explanation, then try again.";

export function parseMindmapTextDetailed(raw: string): ReturnType<typeof parseMindmapDetailed> {
  const clean = raw.replace(/^\uFEFF/, "");
  const candidates = [...fencedBodies(clean)];
  const span = balancedObjectSpan(clean);
  if (span) candidates.push(span);
  candidates.push(extractJsonText(clean));
  let lastErr: unknown = null;
  for (const cand of candidates) {
    if (!cand.trim()) continue;
    // Strip fences left inside span candidates / trailing commas AI emits.
    let parsed: unknown;
    try { parsed = JSON.parse(stripTrailingCommas(cand)); } catch (e) { lastErr = e; continue; }
    try { return parseMindmapDetailed(normalizePastedMindmap(parsed)); }
    catch (e) { lastErr = e; }
  }
  throw new Error(lastErr && lastErr instanceof Error && /thiếu|vấn đề/.test(lastErr.message)
    ? `${INVALID_MAP_JSON_MESSAGE}\n${lastErr.message}`
    : INVALID_MAP_JSON_MESSAGE);
}

export function parseMindmap(input: unknown): MapState {
  return parseMindmapDetailed(input).state;
}

export function parseMindmapDetailed(input: unknown): {
  state: MapState;
  skippedIcons: SkippedIcon[];
  skippedExternalLinks: SkippedExternalLink[];
  skippedShapes: SkippedShape[];
  skippedTopicColors: SkippedTopicColor[];
  skippedImages: SkippedImage[];
  skippedAttachments: { path: string; ref: string }[];
  skippedDueDates: { path: string; value: string }[];
  skippedRecurrences: { path: string; value: string }[];
} {
  const errors: string[] = [];
  const file = (input ?? {}) as Partial<MindmapFile>;
  const langs = Array.isArray(file.langs) && file.langs.length ? file.langs : null;
  if (!langs) errors.push("thiếu langs (mảng mã ngôn ngữ)");
  if (!file.root || typeof file.root !== "object") errors.push("thiếu root");
  if (errors.length) throw new Error(`Có ${errors.length} vấn đề cần sửa:\n${errors.join("\n")}`);

  const checkedLangs = langs as string[];
  const check = (n: TopicInput, parentLevel: number, path: string) => {
    const level = n.l ?? 1;
    if (![1, 2, 3].includes(level)) errors.push(`${path}: mức l phải là 1, 2 hoặc 3`);
    if (level < parentLevel) errors.push(`${path}: mức ${level} thấp hơn mức cha (${parentLevel})`);
    const fields: [keyof TopicInput, boolean][] = [
      ["t", true],
      // d is a Định nghĩa: welcome, not a hard requirement (serialize counts
      // it as missingDefinitions, never an error) — absent/partial d imports.
      ["d", false],
    ];
    for (const [field, required] of fields) {
      const value = n[field] as LangMap | undefined;
      if (value == null) {
        if (required) errors.push(`${path}: thiếu '${field}'`);
        continue;
      }
      const missing = checkedLangs.filter((c) => !value[c]);
      if (missing.length) errors.push(`${path}: '${field}' thiếu ngôn ngữ ${missing.join(", ")}`);
    }
    (n.c ?? []).forEach((child) =>
      check(child, level, [...path.split("/").slice(0, -1), child.t?.[checkedLangs[0]]?.slice(0, 24) ?? "?"].join("/")),
    );
  };
  const rootInput = file.root as TopicInput;
  check(rootInput, 1, rootInput.t?.[checkedLangs[0]]?.slice(0, 24) ?? "root");
  if (errors.length) {
    throw new Error(
      `Có ${errors.length} vấn đề cần sửa:\n${errors.slice(0, 8).join("\n")}${errors.length > 8 ? "\n..." : ""}`,
    );
  }

  const nodes: Topic[] = [];
  const skippedIcons: SkippedIcon[] = [];
  const skippedExternalLinks: SkippedExternalLink[] = [];
  const skippedShapes: SkippedShape[] = [];
  const skippedTopicColors: SkippedTopicColor[] = [];
  const skippedImages: SkippedImage[] = [];
  const skippedAttachments: { path: string; ref: string }[] = [];
  const skippedDueDates: { path: string; value: string }[] = [];
  const skippedRecurrences: { path: string; value: string }[] = [];
  let nextId = 1;
  const build = (n: TopicInput, parent: number, parentLevel: number, path: string) => {
    const level = Math.max(n.l ?? 1, parentLevel);
    const id = nextId++;
    let icon: TopicIconId | null = null;
    const rawIcon: unknown = (n as TopicInput).i;
    if (rawIcon !== null && rawIcon !== undefined) {
      const iconId = String(rawIcon);
      if (parent === 0) {
        skippedIcons.push({ path, id: iconId, root: true });
      } else if ((TOPIC_ICON_IDS as readonly string[]).includes(iconId)) {
        icon = iconId as TopicIconId;
      } else {
        skippedIcons.push({ path, id: iconId, root: false });
      }
    }
    let shape: TopicShape | null = null;
    const rawShape: unknown = (n as TopicInput).s;
    if (rawShape !== null && rawShape !== undefined) {
      if (typeof rawShape === "string" && (TOPIC_SHAPE_IDS as readonly string[]).includes(rawShape)) shape = rawShape as TopicShape;
      else skippedShapes.push({ path, id: String(rawShape) });
    }
    let color: TopicColor | null = null;
    const rawColor: unknown = (n as TopicInput).col;
    if (rawColor !== null && rawColor !== undefined) {
      if (typeof rawColor === "string" && (TOPIC_COLOR_IDS as readonly string[]).includes(rawColor)) color = rawColor === "neutral" ? null : (rawColor as TopicColor);
      else skippedTopicColors.push({ path, id: String(rawColor) });
    }
    let due: string | null = null;
    const rawDue: unknown = (n as TopicInput).due;
    if (rawDue !== null && rawDue !== undefined) {
      due = sanitizeDueDate(rawDue);
      if (!due) skippedDueDates.push({ path, value: String(rawDue) });
    }
    let rpt: Recurrence | null = null;
    const rawRpt: unknown = (n as TopicInput).rpt;
    if (rawRpt !== null && rawRpt !== undefined) {
      rpt = sanitizeRecurrence(rawRpt);
      if (!rpt) skippedRecurrences.push({ path, value: String(rawRpt) });
    }
    let url: string | null = null;
    const rawUrl: unknown = (n as TopicInput).u;
    if (rawUrl !== null && rawUrl !== undefined) {
      const normalized = normalizeExternalUrl(rawUrl);
      if (normalized) url = normalized;
      else skippedExternalLinks.push({ path, url: String(rawUrl) });
    }
    let image: NodeImageRef | null = null;
    if ((n as TopicInput).im !== null && (n as TopicInput).im !== undefined) {
      image = sanitizeNodeImage((n as TopicInput).im);
      if (!image) skippedImages.push({ path, ref: String(((n as TopicInput).im as { r?: unknown })?.r ?? "") });
    }
    let attachments: AttachmentRef[] | null = null;
    if ((n as TopicInput).at !== null && (n as TopicInput).at !== undefined) {
      const r = sanitizeAttachments((n as TopicInput).at);
      attachments = r.ok.length ? r.ok : null;
      for (const ref of r.skipped) skippedAttachments.push({ path, ref });
    }
    nodes.push({
      id,
      text: { ...n.t },
      def: { ...(n.d ?? {}) },
      done: null,
      parent,
      level,
      x: 0,
      y: 0,
      collapsed: false,
      icon,
      url,
      due,
      rpt,
      shape,
      color,
      image,
      attachments,
    });
    (n.c ?? []).forEach((c) =>
      build(c, id, level, `${path}/${c.t?.[checkedLangs[0]]?.slice(0, 24) ?? "?"}`),
    );
  };
  build(rootInput, 0, 1, rootInput.t?.[checkedLangs[0]]?.slice(0, 24) ?? "root");
  const state: MapState = {
    nodes,
    links: [],
    langs: checkedLangs,
    title: file.title ?? {},
    source: file.source ?? "",
    nextId,
  };
  return { state: autoLayout(state, MAX_LEVEL), skippedIcons, skippedExternalLinks, skippedShapes, skippedTopicColors, skippedImages, skippedAttachments, skippedDueDates, skippedRecurrences };
}

/** Write a state back to the file format, filling gaps with the primary lang. */
export function serializeMindmap(
  state: MapState,
  primaryLang: string,
): { file: MindmapFile; filledTranslations: number; missingDefinitions: number } {
  let filledTranslations = 0;
  let missingDefinitions = 0;
  const build = (n: Topic, parentLevel: number): TopicInput => {
    const level = Math.max(n.level, parentLevel);
    const text: LangMap = {};
    const def: LangMap = {};
    for (const lang of state.langs) {
      if (n.text[lang]) text[lang] = n.text[lang];
      else {
        text[lang] = n.text[primaryLang] ?? Object.values(n.text)[0] ?? "";
        filledTranslations += 1;
      }
      if (n.def[lang]) def[lang] = n.def[lang];
    }
    if (!Object.keys(def).length && level <= 2) missingDefinitions += 1;
    const out: TopicInput = { t: text, l: level };
    if (Object.keys(def).length) out.d = def;
    if (n.id !== 1 && n.icon) out.i = n.icon;
    if (n.url) out.u = n.url;
    const cleanDue = sanitizeDueDate(n.due); if (cleanDue && n.done !== null) out.due = cleanDue;
    const cleanRpt = sanitizeRecurrence(n.rpt); if (cleanDue && cleanRpt && n.done !== null) out.rpt = cleanRpt;
    if (n.shape && n.shape !== "rounded") out.s = n.shape;
    if (n.color && n.color !== "neutral") out.col = n.color;
    if (n.image) out.im = { r: n.image.ref, h: n.image.hash, b: n.image.bytes, w: n.image.w, ht: n.image.h, m: n.image.mime };
    if (n.attachments?.length) out.at = n.attachments.map((a) => ({ i: a.id, r: a.ref, k: a.kind, n: a.name, m: a.mime, b: a.bytes, h: a.hash, ...(a.createdAt ? { c: a.createdAt } : {}) }));
    const kids = childrenOf(state, n.id);
    if (kids.length) out.c = kids.map((c) => build(c, level));
    return out;
  };
  const root = getTopic(state, 1);
  if (!root) throw new Error("Bản đồ thiếu chủ đề gốc.");
  return {
    file: { title: state.title, source: state.source, langs: state.langs, root: build(root, 1) },
    filledTranslations,
    missingDefinitions,
  };
}

/** Clone a state so it can be kept on the undo stack. */
export function cloneState(state: MapState): MapState {
  return JSON.parse(JSON.stringify(state)) as MapState;
}

// --- Library: many maps in one place (Thư viện) ---

export interface LibraryFolder {
  id: string;
  name: string;
  seq: number;
}

export const MAX_LIBRARY_FOLDERS = 50;

export interface LibraryEntry {
  id: string;
  name: string;
  updatedAt: number;
  state: MapState;
  /** Folder id, or null for the root group ("Chưa vào thư mục"). */
  folderId: string | null;
  /** Per-device editing lock (PO-LK); never written into the File bản đồ. */
  locked?: boolean;
  /** Per-device arrangement choice (PO-LAY); never written into the File bản đồ. */
  layout?: LayoutMode;
  /** Soft-delete timestamp (ADR 0053): set = in Thùng rác, hidden from normal lists. */
  trashedAt?: number;
}

export const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

/** Maps with at most this much retention left (ADR 0053 expiring-soon, EU v5 flow 10): 7 days. */
export const TRASH_EXPIRING_SOON_MS = 7 * 24 * 60 * 60 * 1000;

export function liveEntries(lib: LibraryState): LibraryEntry[] {
  return lib.entries.filter((e) => e.trashedAt == null);
}

export function trashedEntries(lib: LibraryState): LibraryEntry[] {
  return lib.entries.filter((e) => e.trashedAt != null);
}

/** Set one entry's arrangement choice (view metadata; no map change). */
export function setLibraryEntryLayout(lib: LibraryState, id: string, layout: LayoutMode): LibraryState {
  if (!lib.entries.some((e) => e.id === id)) return lib;
  return {
    ...lib,
    entries: lib.entries.map((e) => (e.id === id ? { ...e, layout } : e)),
  };
}

export interface LibraryState {
  entries: LibraryEntry[];
  activeId: string;
  folders: LibraryFolder[];
}

/** A blank map: one root topic, ready to grow. */
export function blankState(lang: string): MapState {
  return {
    nodes: [
      {
        id: 1,
        text: { [lang]: "Ý mới" },
        def: {},
        done: null,
        parent: 0,
        level: 1,
        x: 24,
        y: 24,
        collapsed: false,
        icon: null,
        shape: null,
      },
    ],
    links: [],
    langs: [lang],
    title: {},
    source: "",
    nextId: 2,
  };
}

/** Display name of a map: its title, else its root text, else the fallback. */
export function mapTitle(state: MapState, fallback = "Chưa đặt tên"): string {
  for (const lang of state.langs) {
    const title = state.title[lang]?.trim();
    if (title) return title;
  }
  const root = getTopic(state, 1);
  return (root ? Object.values(root.text)[0]?.trim() : "") || fallback;
}

export function libraryFromMap(id: string, updatedAt: number, state: MapState): LibraryState {
  return {
    entries: [{ id, name: mapTitle(state), updatedAt, state, folderId: null }],
    activeId: id,
    folders: [],
  };
}

export function sampleLibrary(id: string, updatedAt: number): LibraryState {
  return libraryFromMap(id, updatedAt, sampleState());
}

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

/** Soft-delete (ADR 0053): move to Thùng rác, keep id/folder/cloud link/history. */
export function trashLibraryEntry(lib: LibraryState, id: string, now: number): LibraryState {
  const target = lib.entries.find((e) => e.id === id);
  if (!target || target.trashedAt != null) return lib;
  const entries = lib.entries.map((e) => (e.id === id ? { ...e, trashedAt: now } : e));
  const live = entries.filter((e) => e.trashedAt == null);
  const activeId = live.some((e) => e.id === lib.activeId) ? lib.activeId : (live[0]?.id ?? lib.activeId);
  return { ...lib, entries, activeId };
}

/** Restore from Thùng rác (ADR 0053): same id; folder kept if it still exists. */
export function restoreLibraryEntry(lib: LibraryState, id: string): LibraryState {
  const target = lib.entries.find((e) => e.id === id);
  if (target?.trashedAt == null) return lib;
  const folderIds = new Set(lib.folders.map((f) => f.id));
  return {
    ...lib,
    entries: lib.entries.map((e) =>
      e.id === id ? { ...e, trashedAt: undefined, folderId: e.folderId && folderIds.has(e.folderId) ? e.folderId : null } : e,
    ),
  };
}

/** Trashed entries expiring within TRASH_EXPIRING_SOON_MS of `now` (soonest first). */
export function expiringTrashEntries(lib: LibraryState, now: number): LibraryEntry[] {
  return lib.entries
    .filter((e) => e.trashedAt != null && e.trashedAt + TRASH_RETENTION_MS - now <= TRASH_EXPIRING_SOON_MS)
    .sort((a, b) => (a.trashedAt ?? 0) - (b.trashedAt ?? 0));
}

/** Restore every expiring-soon trashed entry in ONE LibraryState pass (one persisted commit),
 * reusing restoreLibraryEntry's per-entry rule (folder kept if it exists, else root; id/name/history/cloud kept). */
export function restoreExpiringTrash(lib: LibraryState, now: number): { lib: LibraryState; restoredIds: string[] } {
  const restoredIds = expiringTrashEntries(lib, now).map((e) => e.id);
  if (!restoredIds.length) return { lib, restoredIds };
  const folderIds = new Set(lib.folders.map((f) => f.id));
  const restored = new Set(restoredIds);
  return {
    lib: {
      ...lib,
      entries: lib.entries.map((e) =>
        restored.has(e.id) ? { ...e, trashedAt: undefined, folderId: e.folderId && folderIds.has(e.folderId) ? e.folderId : null } : e,
      ),
    },
    restoredIds,
  };
}

/** Empty the whole Trash now (ADR 0082 #4): hard-purge every trashed entry. */
export function purgeAllTrash(lib: LibraryState): { lib: LibraryState; purgedIds: string[] } {
  const purgedIds = lib.entries.filter((e) => e.trashedAt != null).map((e) => e.id);
  if (!purgedIds.length) return { lib, purgedIds };
  const entries = lib.entries.filter((e) => e.trashedAt == null);
  if (!entries.length) return { lib, purgedIds: [] };
  const activeId = entries.some((e) => e.id === lib.activeId) ? lib.activeId : entries[0].id;
  return { lib: { ...lib, entries, activeId }, purgedIds };
}

/** Purge every trashed entry older than the retention window (ADR 0053). */
export function purgeExpiredTrash(lib: LibraryState, now: number): { lib: LibraryState; purgedIds: string[] } {
  const purgedIds = lib.entries.filter((e) => e.trashedAt != null && now - e.trashedAt >= TRASH_RETENTION_MS).map((e) => e.id);
  if (!purgedIds.length) return { lib, purgedIds };
  const entries = lib.entries.filter((e) => !purgedIds.includes(e.id));
  const live = entries.filter((e) => e.trashedAt == null);
  const activeId = live.some((e) => e.id === lib.activeId) ? lib.activeId : (live[0] ?? entries[0])?.id ?? lib.activeId;
  return { lib: { ...lib, entries, activeId }, purgedIds };
}

function cleanFolderName(name: string): string {
  return name.trim().slice(0, 60);
}

export function createLibraryFolder(lib: LibraryState, id: string, name: string): LibraryState {
  if (lib.folders.length >= MAX_LIBRARY_FOLDERS || lib.folders.some((f) => f.id === id)) return lib;
  const seq = lib.folders.reduce((m, f) => Math.max(m, f.seq), -1) + 1;
  return {
    ...lib,
    folders: [...lib.folders, { id, name: cleanFolderName(name), seq }],
  };
}

export function renameLibraryFolder(lib: LibraryState, id: string, name: string): LibraryState {
  const trimmed = cleanFolderName(name);
  if (!trimmed || !lib.folders.some((f) => f.id === id)) return lib;
  return {
    ...lib,
    folders: lib.folders.map((f) => (f.id === id ? { ...f, name: trimmed } : f)),
  };
}

/** Deleting a folder returns its maps to the root; it never deletes a map. */
export function removeLibraryFolder(lib: LibraryState, id: string): LibraryState {
  if (!lib.folders.some((f) => f.id === id)) return lib;
  return {
    ...lib,
    folders: lib.folders.filter((f) => f.id !== id),
    entries: lib.entries.map((e) => (e.folderId === id ? { ...e, folderId: null } : e)),
  };
}

export function moveLibraryEntry(
  lib: LibraryState,
  entryId: string,
  folderId: string | null,
): LibraryState {
  if (!lib.entries.some((e) => e.id === entryId)) return lib;
  if (folderId !== null && !lib.folders.some((f) => f.id === folderId)) return lib;
  return {
    ...lib,
    entries: lib.entries.map((e) => (e.id === entryId ? { ...e, folderId } : e)),
  };
}

export function setActiveLibraryEntry(lib: LibraryState, id: string): LibraryState {
  const target = lib.entries.find((e) => e.id === id);
  if (!target || target.trashedAt != null || lib.activeId === id) return lib;
  return { ...lib, activeId: id };
}

export const SAMPLE_FILE: MindmapFile = {
  title: { en: "Next Token Prediction", vi: "Dự đoán token kế tiếp" },
  source: "demo",
  langs: ["en", "vi"],
  root: {
    t: { en: "Next Token Prediction", vi: "Dự đoán token kế tiếp" },
    d: {
      en: "A language model reads text and predicts which token most likely comes next.",
      vi: "Mô hình ngôn ngữ đọc văn bản và dự đoán token nào có khả năng xuất hiện tiếp theo nhất.",
    },
    l: 1,
    c: [
      {
        t: { en: "Tokens", vi: "Token" },
        d: {
          en: "The small pieces of text the model reads, such as words or word parts.",
          vi: "Các mẩu văn bản nhỏ mà mô hình đọc, như từ hoặc một phần của từ.",
        },
        l: 1,
        c: [
          {
            t: { en: "Tokenizer", vi: "Bộ tách token (Tokenizer)" },
            d: { en: "The tool that splits raw text into tokens.", vi: "Công cụ chia văn bản thô thành các token." },
            l: 2,
          },
          {
            t: { en: "Vocabulary", vi: "Từ vựng (Vocabulary)" },
            d: { en: "The fixed list of tokens a model knows.", vi: "Danh sách token cố định mà mô hình biết." },
            l: 2,
            c: [{ t: { en: "Often tens of thousands of entries", vi: "Thường có hàng chục nghìn mục" }, l: 3 }],
          },
        ],
      },
      {
        t: { en: "Probabilities", vi: "Xác suất" },
        d: {
          en: "The model scores every token in the vocabulary as the possible next one.",
          vi: "Mô hình chấm điểm mọi token trong từ vựng như ứng viên kế tiếp.",
        },
        l: 1,
        c: [
          {
            t: { en: "Logits", vi: "Logit (Logits)" },
            d: {
              en: "Raw scores the model outputs before they become probabilities.",
              vi: "Điểm thô mô hình xuất ra trước khi thành xác suất.",
            },
            l: 2,
          },
          {
            t: { en: "Softmax", vi: "Softmax" },
            d: {
              en: "A function that turns logits into probabilities.",
              vi: "Hàm biến logit thành xác suất.",
            },
            l: 2,
            c: [{ t: { en: "Outputs sum to 1", vi: "Tổng đầu ra bằng 1" }, l: 3 }],
          },
        ],
      },
      {
        t: { en: "Sampling", vi: "Lấy mẫu (Sampling)" },
        d: {
          en: "Choosing one token from the probabilities.",
          vi: "Chọn một token từ các xác suất.",
        },
        l: 1,
        c: [
          {
            t: { en: "Greedy decoding", vi: "Giải mã tham lam (Greedy)" },
            d: { en: "Always pick the most likely token.", vi: "Luôn chọn token có khả năng cao nhất." },
            l: 2,
          },
          {
            t: { en: "Temperature", vi: "Nhiệt độ (Temperature)" },
            d: { en: "A setting that makes choices more or less random.", vi: "Thiết lập làm lựa chọn ngẫu nhiên hơn hoặc ít hơn." },
            l: 2,
            c: [{ t: { en: "Higher means more random", vi: "Càng cao càng ngẫu nhiên" }, l: 3 }],
          },
        ],
      },
      {
        t: { en: "Training", vi: "Huấn luyện (Training)" },
        d: {
          en: "Adjusting the model so its predictions match real text.",
          vi: "Điều chỉnh mô hình để dự đoán khớp với văn bản thật.",
        },
        l: 1,
        c: [
          {
            t: { en: "Loss function", vi: "Hàm mất mát (Loss)" },
            d: {
              en: "A number measuring how wrong the prediction was.",
              vi: "Con số đo mức sai của dự đoán.",
            },
            l: 2,
          },
        ],
      },
    ],
  },
};

export function sampleState(): MapState {
  return parseMindmap(SAMPLE_FILE);
}
