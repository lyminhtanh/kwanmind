import {childrenOf, getTopic} from "./tree.ts";
import {type TopicColor} from "./topic-color.ts";
import {addTopic, moveTopic, setDefinition, setDue, setText, setTopicColor, setTopicIcon, setTopicShape, setTopicUrl} from "./mindmap.ts";
import {normalizeExternalUrl} from "./parse.ts";
import type { MapState } from "./types.ts";
import { isValidDueDate } from "./due.ts";
import { TOPIC_ICON_IDS } from "./topic-icon-paths.ts";
import { TOPIC_COLOR_IDS } from "./topic-color.ts";
import { TOPIC_SHAPE_IDS } from "./types.ts";

export const WEBMCP_STORAGE_KEY = "kwanmind.webmcp.v1";
export const WEBMCP_MAX_ITEMS = 20;
export const WEBMCP_MAX_NODES = 300;
export const WEBMCP_MAX_TEXT = 140;
export const WEBMCP_MAX_DEF = 2000;
export const WEBMCP_MAX_DEPTH = 8;

export interface WebmcpContextLike {
  registerTool: (tool: { name: string; description: string; inputSchema?: unknown; execute: (input?: unknown) => unknown }, opts?: { signal?: AbortSignal }) => Promise<unknown> | unknown;
}

/** ADR 0050 §3: feature-detect both `document.modelContext` (current spec/Chrome) and the older `navigator.modelContext` name. No polyfill. */
export function detectModelContext(doc?: Document, nav?: Navigator): WebmcpContextLike | null {
  const d = doc ?? (typeof document !== "undefined" ? document : undefined);
  const n = nav ?? (typeof navigator !== "undefined" ? navigator : undefined);
  const cand = (d as unknown as Record<string, unknown> | undefined)?.modelContext
    ?? (n as unknown as Record<string, unknown> | undefined)?.modelContext;
  if (cand && typeof (cand as WebmcpContextLike).registerTool === "function") return cand as WebmcpContextLike;
  return null;
}

export function readWebmcpEnabled(storage?: Storage): boolean {
  try {
    const s = storage ?? (typeof localStorage !== "undefined" ? localStorage : undefined);
    if (!s) return false;
    const v = JSON.parse(s.getItem(WEBMCP_STORAGE_KEY) ?? "null") as { enabled?: unknown } | null;
    return v?.enabled === true;
  } catch { return false; }
}
export function writeWebmcpEnabled(enabled: boolean, storage?: Storage): void {
  try { (storage ?? localStorage).setItem(WEBMCP_STORAGE_KEY, JSON.stringify({ enabled })); } catch { /* device storage may refuse */ }
}

export interface WebmcpItemError { index: number; error: string }
export type UpsertItem = {
  topicId?: number; parentTopicId?: number;
  text?: Record<string, string>; definition?: Record<string, string>;
  dueDate?: string | null; externalUrl?: string | null;
  shape?: string | null; color?: string | null; icon?: string | null;
};
export type UpsertResult =
  | { ok: true; state: MapState; affectedTopicIds: number[] }
  | { ok: false; errors: WebmcpItemError[] };

function isLangMap(v: unknown): v is Record<string, string> {
  return !!v && typeof v === "object" && !Array.isArray(v) && Object.values(v as object).every((x) => typeof x === "string");
}

/** Validate all items first; on any error nothing is applied (no partial commit, ADR 0050 §4). */
export function applyUpsertTopics(state: MapState, input: unknown): UpsertResult {
  const items = (input as { items?: unknown } | null)?.items;
  if (!Array.isArray(items) || items.length < 1) return { ok: false, errors: [{ index: 0, error: "items must be a non-empty array" }] };
  if (items.length > WEBMCP_MAX_ITEMS) return { ok: false, errors: [{ index: WEBMCP_MAX_ITEMS, error: `items exceeds max ${WEBMCP_MAX_ITEMS} per call` }] };
  const errors: WebmcpItemError[] = [];
  const seen = new Set<number>();
  items.forEach((raw, index) => {
    const err = (m: string) => errors.push({ index, error: m });
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) { err("item must be an object"); return; }
    const it = raw as UpsertItem;
    const isCreate = it.topicId === undefined || it.topicId === null;
    if (!isCreate) {
      if (typeof it.topicId !== "number" || !Number.isInteger(it.topicId)) { err("topicId must be an integer"); return; }
      if (seen.has(it.topicId)) { err(`duplicate topicId ${it.topicId} in same call`); return; }
      seen.add(it.topicId);
      const t = getTopic(state, it.topicId);
      if (!t) { err(`topicId ${it.topicId} does not exist`); return; }
      if (it.icon !== undefined && it.icon !== null && (it.topicId === 1 || !(TOPIC_ICON_IDS as readonly string[]).includes(it.icon))) { err(`invalid icon for topic ${it.topicId}`); return; }
      if (it.dueDate !== undefined && it.dueDate !== null && t.done === null) { err(`dueDate only applies to a Việc (checkbox topic); topic ${it.topicId} is not a Việc — not ticked automatically`); return; }
    } else {
      if (typeof it.parentTopicId !== "number" || !getTopic(state, it.parentTopicId)) { err(`parentTopicId ${String(it.parentTopicId)} does not exist`); return; }
      if (!isLangMap(it.text) || !Object.values(it.text).some((v) => v.trim())) { err("new topic requires text LangMap with at least one non-empty language"); return; }
      if (it.dueDate !== undefined && it.dueDate !== null) { err("dueDate only applies to a Việc; a new topic is not a Việc — not ticked automatically"); return; }
      if (it.icon) { /* new topic is never root id 1 */ }
    }
    if (it.parentTopicId !== undefined && !isCreate && (typeof it.parentTopicId !== "number" || !getTopic(state, it.parentTopicId))) { err(`parentTopicId ${String(it.parentTopicId)} does not exist`); return; }
    if (it.text !== undefined && (!isLangMap(it.text) || Object.values(it.text).some((v) => v.length > WEBMCP_MAX_TEXT))) { err(`text must be a LangMap, each language ≤ ${WEBMCP_MAX_TEXT} chars`); return; }
    if (it.definition !== undefined && (!isLangMap(it.definition) || Object.values(it.definition).some((v) => v.length > WEBMCP_MAX_DEF))) { err(`definition must be a LangMap, each language ≤ ${WEBMCP_MAX_DEF} chars`); return; }
    if (it.dueDate !== undefined && it.dueDate !== null && !isValidDueDate(it.dueDate)) { err(`dueDate "${String(it.dueDate)}" is not a valid YYYY-MM-DD date`); return; }
    if (it.externalUrl !== undefined && it.externalUrl !== null && it.externalUrl !== "" && !normalizeExternalUrl(it.externalUrl)) { err("externalUrl must be http/https only"); return; }
    if (it.shape !== undefined && it.shape !== null && !(TOPIC_SHAPE_IDS as readonly string[]).includes(it.shape)) { err(`shape must be one of ${TOPIC_SHAPE_IDS.join(", ")}`); return; }
    if (it.color !== undefined && it.color !== null && !(TOPIC_COLOR_IDS as readonly string[]).includes(it.color)) { err(`color must be one of ${TOPIC_COLOR_IDS.join(", ")}`); return; }
    if (it.icon !== undefined && it.icon !== null && !(TOPIC_ICON_IDS as readonly string[]).includes(it.icon)) { err("icon must be a preset TOPIC_ICON_IDS id or null"); return; }
  });
  if (errors.length) return { ok: false, errors };
  let next = state;
  const affected: number[] = [];
  for (const raw of items) {
    const it = raw as UpsertItem;
    let id: number;
    if (it.topicId === undefined || it.topicId === null) {
      const lang0 = Object.keys(it.text ?? {})[0] ?? next.langs[0];
      const r = addTopic(next, it.parentTopicId!, lang0, (it.text ?? {})[lang0] ?? "");
      if (r.id < 0) return { ok: false, errors: [{ index: affected.length, error: "failed to create topic" }] };
      next = r.state; id = r.id;
    } else {
      id = it.topicId;
      if (it.parentTopicId !== undefined && getTopic(next, id)?.parent !== it.parentTopicId) next = moveTopic(next, id, it.parentTopicId);
    }
    const newLangs = [...new Set([...Object.keys(it.text ?? {}), ...Object.keys(it.definition ?? {})])].filter((l) => !next.langs.includes(l));
    if (newLangs.length) next = { ...next, langs: [...next.langs, ...newLangs] };
    if (it.text) for (const [l, v] of Object.entries(it.text)) next = setText(next, id, l, v);
    if (it.definition) for (const [l, v] of Object.entries(it.definition)) next = setDefinition(next, id, l, v);
    if (it.dueDate !== undefined) next = setDue(next, id, it.dueDate);
    if (it.externalUrl !== undefined) next = setTopicUrl(next, id, it.externalUrl === "" ? null : it.externalUrl);
    if (it.shape !== undefined) next = setTopicShape(next, id, (it.shape ?? null) as never);
    if (it.color !== undefined) next = setTopicColor(next, id, (it.color ?? null) as TopicColor | null);
    // Root (id 1) icon is a no-op in setTopicIcon; new topics are never id 1. Icon on id 1 was rejected above for existing; guard new too.
    if (it.icon !== undefined && id !== 1) next = setTopicIcon(next, id, (it.icon ?? null) as never);
    affected.push(id);
  }
  return { ok: true, state: next, affectedTopicIds: affected };
}

export interface ContextNode { id: number; text: Record<string, string>; def?: Record<string, string>; parent: number; children: ContextNode[] }

/** Read-only truncated tree (≤ WEBMCP_MAX_NODES once, truncated flag instead of silent cut, ADR 0050 §4). */
export function buildMindmapContext(state: MapState, input?: { rootTopicId?: unknown; maxDepth?: unknown; includeDefinitions?: unknown }) {
  let counter = 0; let truncated = false;
  const maxDepth = typeof input?.maxDepth === "number" && Number.isFinite(input.maxDepth) ? Math.min(WEBMCP_MAX_DEPTH, Math.max(1, Math.floor(input.maxDepth))) : 3;
  const includeDefinitions = input?.includeDefinitions !== false;
  const rootId = typeof input?.rootTopicId === "number" && getTopic(state, input.rootTopicId) ? input.rootTopicId : 1;
  if (!getTopic(state, rootId)) return { ok: false as const, error: `rootTopicId ${String(input?.rootTopicId)} does not exist` };
  const build = (id: number, depth: number): ContextNode | null => {
    if (counter >= WEBMCP_MAX_NODES) { truncated = true; return null; }
    const t = getTopic(state, id); if (!t) return null;
    counter++;
    const node: ContextNode = { id: t.id, text: { ...t.text }, ...(includeDefinitions ? { def: { ...t.def } } : {}), parent: t.parent, children: [] };
    if (depth < maxDepth) for (const c of childrenOf(state, id)) { const cn = build(c.id, depth + 1); if (cn) node.children.push(cn); else truncated = true; }
    else if (childrenOf(state, id).length) truncated = true;
    return node;
  };
  const tree = build(rootId, 1);
  const totalTopics = state.nodes.length;
  return { ok: true as const, tree, truncated, totalTopics, nodeCount: counter };
}

export const WEBMCP_TOOL_SCHEMAS = {
  get_mindmap_context: { type: "object", properties: { rootTopicId: { type: "integer" }, maxDepth: { type: "integer", minimum: 1, maximum: WEBMCP_MAX_DEPTH, default: 3 }, includeDefinitions: { type: "boolean", default: true } } },
  focus_and_view_map: { type: "object", properties: { viewMode: { type: "string", enum: ["map", "outline", "present"] }, shownDepth: { type: "integer", minimum: 1, maximum: 3 }, focusTopicId: { type: "integer" }, fitToScreen: { type: "boolean", default: false } } },
  upsert_topics: { type: "object", required: ["items"], properties: { items: { type: "array", minItems: 1, maxItems: WEBMCP_MAX_ITEMS, items: { type: "object", properties: { topicId: { type: "integer" }, parentTopicId: { type: "integer" }, text: { type: "object", additionalProperties: { type: "string", maxLength: WEBMCP_MAX_TEXT } }, definition: { type: "object", additionalProperties: { type: "string", maxLength: WEBMCP_MAX_DEF } }, dueDate: { type: ["string", "null"] }, externalUrl: { type: "string" }, shape: { type: "string", enum: [...TOPIC_SHAPE_IDS] }, color: { type: "string", enum: [...TOPIC_COLOR_IDS] }, icon: { type: "string" } } } } } },
} as const;
