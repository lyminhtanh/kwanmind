// Topic branch clipboard (ADR 0052): plain-text JSON payload stamped
// {app:"kwanmind",kind:"topic-branch",v:1} carrying TopicInput-shaped
// topics plus done/collapsed and internal cross-link pairs (by source id).
// Images/attachments travel as refs only (ADR 0038/0042): blob lives in
// the device media store, so paste on another device keeps metadata and
// simply shows no image/file — never an error.

import {MAX_LEVEL} from "./mindmap.ts";
import {normalizeExternalUrl} from "./parse.ts";
import {childrenOf, getTopic} from "./tree.ts";
import {sanitizeAttachments, sanitizeNodeImage, type AttachmentRef} from "./node-media.ts";
import { sanitizeDueDate, sanitizeRecurrence } from "./due.ts";
import { TOPIC_SHAPE_IDS } from "./types.ts";
import type { LangMap, MapState, Topic, TopicInput } from "./types.ts";
import { TOPIC_ICON_IDS } from "./topic-icon-paths.ts";

export const TOPIC_CLIPBOARD_APP = "kwanmind";
export const TOPIC_CLIPBOARD_KIND = "topic-branch";
export const TOPIC_CLIPBOARD_V = 1;

export interface ClipboardTopic extends TopicInput {
  done?: boolean | null;
  collapsed?: boolean;
  /** Source topic id (clipboard-internal, for cross-link remap). */
  src?: number;
}

export interface TopicClipboardPayload {
  app: typeof TOPIC_CLIPBOARD_APP;
  kind: typeof TOPIC_CLIPBOARD_KIND;
  v: typeof TOPIC_CLIPBOARD_V;
  topics: ClipboardTopic[];
  /** Cross-links by SOURCE topic id; remapped on paste, external dropped. */
  links: { from: number; to: number }[];
}

function toClipboardTopic(state: MapState, n: Topic): ClipboardTopic {
  const out: ClipboardTopic = { t: { ...n.text }, l: n.level, src: n.id };
  if (Object.keys(n.def).length) out.d = { ...n.def };
  out.done = n.done ?? null;
  out.collapsed = !!n.collapsed;
  if (n.icon) out.i = n.icon;
  if (n.url) out.u = n.url;
  if (n.due) out.due = n.due;
  if (n.due && n.rpt && n.done !== null) out.rpt = n.rpt;
  if (n.shape && n.shape !== "rounded") out.s = n.shape;
  if (n.color && n.color !== "neutral") out.col = n.color;
  if (n.image) out.im = { r: n.image.ref, h: n.image.hash, b: n.image.bytes, w: n.image.w, ht: n.image.h, m: n.image.mime };
  if (n.attachments?.length) out.at = n.attachments.map((a) => ({ i: a.id, r: a.ref, k: a.kind, n: a.name, m: a.mime, b: a.bytes, h: a.hash, ...(a.createdAt ? { c: a.createdAt } : {}) }));
  const kids = childrenOf(state, n.id);
  if (kids.length) out.c = kids.map((c) => toClipboardTopic(state, c));
  return out;
}

/** Forest roots for `ids`: drop any id inside another selected topic's
 *  branch; the root topic (1) copies as its children. Order preserved. */
export function clipboardRoots(state: MapState, ids: number[]): number[] {
  const wanted = [...new Set(ids)].filter((id) => getTopic(state, id));
  const ancestorSelected = (id: number): boolean => {
    let p = getTopic(state, id)?.parent ?? 0;
    while (p) {
      if (wanted.includes(p)) return true;
      p = getTopic(state, p)?.parent ?? 0;
    }
    return false;
  };
  const roots: number[] = [];
  for (const id of wanted) {
    if (ancestorSelected(id)) continue;
    if (id === 1) roots.push(...childrenOf(state, 1).map((c) => c.id));
    else roots.push(id);
  }
  return roots;
}

export function serializeTopicBranch(state: MapState, ids: number[]): string | null {
  const roots = clipboardRoots(state, ids);
  if (!roots.length) return null;
  const included = new Set<number>();
  const collect = (id: number) => { included.add(id); childrenOf(state, id).forEach((c) => collect(c.id)); };
  roots.forEach(collect);
  const links = state.links.filter((l) => included.has(l.from) && included.has(l.to));
  const payload: TopicClipboardPayload = {
    app: TOPIC_CLIPBOARD_APP, kind: TOPIC_CLIPBOARD_KIND, v: TOPIC_CLIPBOARD_V,
    topics: roots.map((id) => toClipboardTopic(state, getTopic(state, id)!)),
    links,
  };
  return JSON.stringify(payload);
}

function cleanLangMap(v: unknown): LangMap {
  if (!v || typeof v !== "object") return {};
  const out: LangMap = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>))
    if (typeof val === "string" && val) out[k] = val;
  return out;
}

function cleanTopic(raw: unknown, depth: number): ClipboardTopic | null {
  if (!raw || typeof raw !== "object" || depth > 32) return null;
  const o = raw as Record<string, unknown>;
  const t = cleanLangMap(o.t);
  if (!Object.keys(t).length) return null;
  const out: ClipboardTopic = { t, l: typeof o.l === "number" && [1, 2, 3].includes(o.l) ? o.l : 1 };
  if (Number.isFinite(o.src)) out.src = o.src as number;
  const d = cleanLangMap(o.d); if (Object.keys(d).length) out.d = d;
  out.done = o.done === true || o.done === false ? o.done : null;
  out.collapsed = o.collapsed === true;
  if (typeof o.i === "string" && (TOPIC_ICON_IDS as readonly string[]).includes(o.i)) out.i = o.i;
  const url = normalizeExternalUrl(o.u); if (url) out.u = url;
  const due = sanitizeDueDate(o.due); if (due) out.due = due;
  const rpt = sanitizeRecurrence(o.rpt); if (due && rpt && out.done !== null) out.rpt = rpt;
  if (typeof o.s === "string" && (TOPIC_SHAPE_IDS as readonly string[]).includes(o.s) && o.s !== "rounded") out.s = o.s;
  if (typeof o.col === "string") out.col = o.col;
  const im = sanitizeNodeImage(o.im); if (im) out.im = { r: im.ref, h: im.hash, b: im.bytes, w: im.w, ht: im.h, m: im.mime };
  if (o.at != null) { const r = sanitizeAttachments(o.at); if (r.ok.length) out.at = r.ok.map((a) => ({ i: a.id, r: a.ref, k: a.kind, n: a.name, m: a.mime, b: a.bytes, h: a.hash, ...(a.createdAt ? { c: a.createdAt } : {}) })); }
  if (Array.isArray(o.c)) { const kids = o.c.map((c) => cleanTopic(c, depth + 1)).filter(Boolean) as ClipboardTopic[]; if (kids.length) out.c = kids; }
  return out;
}

export function parseTopicClipboard(text: unknown): TopicClipboardPayload | null {
  if (typeof text !== "string") return null;
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { return null; }
  const o = raw as Record<string, unknown> | null;
  if (!o || o.app !== TOPIC_CLIPBOARD_APP || o.kind !== TOPIC_CLIPBOARD_KIND || o.v !== TOPIC_CLIPBOARD_V || !Array.isArray(o.topics)) return null;
  const topics = o.topics.map((t) => cleanTopic(t, 0)).filter(Boolean) as ClipboardTopic[];
  if (!topics.length) return null;
  const links = Array.isArray(o.links)
    ? o.links.filter((l): l is { from: number; to: number } => !!l && typeof l === "object" && Number.isFinite((l as { from: unknown }).from) && Number.isFinite((l as { to: unknown }).to))
        .map((l) => ({ from: l.from, to: l.to }))
    : [];
  return { app: TOPIC_CLIPBOARD_APP, kind: TOPIC_CLIPBOARD_KIND, v: TOPIC_CLIPBOARD_V, topics, links };
}

export function hasMediaRefs(p: TopicClipboardPayload): boolean {
  const walk = (t: ClipboardTopic): boolean => !!t.im || !!t.at?.length || (t.c ?? []).some(walk);
  return p.topics.some(walk);
}

/**
 * Paste payload as children of `parentId`: fresh ids preorder, level
 * recomputed from the new parent (relative depth kept, capped 3),
 * attachment ids renewed (refs kept), internal cross-links remapped.
 */
export function pasteTopicBranch(
  state: MapState, payload: TopicClipboardPayload, parentId: number,
  newAttachmentId: () => string, insertAfterId?: number,
): { state: MapState; firstId: number | null } {
  const parent = getTopic(state, parentId);
  if (!parent) return { state, firstId: null };
  const nodes: Topic[] = [];
  const idMap = new Map<number, number>();
  let nextId = state.nextId;
  let firstId: number | null = null;
  const buildAll = (t: ClipboardTopic, par: number, parentLevel: number, rootLevel: number): number => {
    const id = nextId++;
    if (t.src !== undefined) idMap.set(t.src, id);
    if (firstId === null) firstId = id;
    const level = Math.min(MAX_LEVEL, Math.max(parentLevel, parentLevel + ((t.l ?? 1) - rootLevel)));
    let attachments: AttachmentRef[] | null = null;
    if (t.at?.length) { const r = sanitizeAttachments(t.at.map((a) => ({ ...a, i: newAttachmentId() }))); attachments = r.ok.length ? r.ok : null; }
    nodes.push({
      id, text: { ...t.t }, def: { ...(t.d ?? {}) }, done: t.done ?? null, parent: par, level,
      icon: (t.i as Topic["icon"]) ?? null, url: t.u ?? null, due: t.due ?? null, rpt: sanitizeRecurrence(t.rpt),
      shape: (t.s as Topic["shape"]) ?? null, color: (t.col as Topic["color"]) ?? null,
      image: sanitizeNodeImage(t.im), attachments, x: 0, y: 0, collapsed: !!t.collapsed,
    });
    for (const c of t.c ?? []) buildAll(c, id, level, rootLevel);
    return id;
  };
  const baseLevel = insertAfterId !== undefined ? (getTopic(state, insertAfterId)?.level ?? parent.level) : parent.level;
  for (const t of payload.topics) buildAll(t, parentId, baseLevel, t.l ?? 1);
  const links = [...state.links];
  for (const l of payload.links) {
    const from = idMap.get(l.from), to = idMap.get(l.to);
    if (from !== undefined && to !== undefined && !links.some((x) => x.from === from && x.to === to)) links.push({ from, to });
  }
  const merged = insertAfterId !== undefined ? (() => { const idx = state.nodes.findIndex((n) => n.id === insertAfterId); if (idx < 0) return [...state.nodes, ...nodes]; return [...state.nodes.slice(0, idx + 1), ...nodes, ...state.nodes.slice(idx + 1)]; })() : [...state.nodes, ...nodes];
  return { state: { ...state, nodes: merged, links, nextId }, firstId };
}
