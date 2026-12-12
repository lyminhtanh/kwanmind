import {childrenOf, descendantsOf, getTopic} from "./tree.ts";
import {addTopic, moveTopic, removeTopics, setText} from "./mindmap.ts";
import type { LangMap, MapState } from "./types.ts";

/**
 * ADR 0050 §4/§6 slice C (v2): `restructure_branches` pure logic (move/merge/split).
 *
 * Caps (ADR 0050 gives none for restructure, so — as instructed for this slice —
 * the v1 magnitudes are reused and recorded here): at most
 * `WEBMCP_RESTRUCTURE_MAX_OPS` (= v1 `WEBMCP_MAX_ITEMS`, 20) operations per call,
 * and at most `WEBMCP_RESTRUCTURE_MAX_NODES` (= v1 `WEBMCP_MAX_NODES`, 300) nodes
 * touched (moved/merged/split sources + their direct children) per call.
 * Exceeding either → per-operation errors, nothing applied (no partial commit).
 *
 * Every id is validated against the state passed in; a fake id is an error for
 * that operation, never an orphan node. Root (id 1) is never moved/merged/split.
 * The caller (studio) must show a confirm card before committing — this module
 * only builds the next state; it never commits.
 */
export const WEBMCP_RESTRUCTURE_MAX_OPS = 20;
export const WEBMCP_RESTRUCTURE_MAX_NODES = 300;
export const WEBMCP_RESTRUCTURE_MAX_TEXT = 140;

export type RestructureOp =
  | { operation: "move"; topicId: number; parentTopicId: number }
  | { operation: "merge"; targetTopicId: number; sourceTopicIds: number[] }
  | { operation: "split"; topicId: number; groups: { text?: LangMap; childTopicIds: number[] }[] };

export interface RestructureOpError { index: number; error: string }
export type RestructureResult =
  | { ok: true; state: MapState; affectedTopicIds: number[]; removedTopicIds: number[]; createdTopicIds: number[]; summary: string }
  | { ok: false; errors: RestructureOpError[] };

const isInt = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v);
const isLangMap = (v: unknown): v is LangMap =>
  !!v && typeof v === "object" && !Array.isArray(v) && Object.values(v as object).every((x) => typeof x === "string");

function firstText(t: { text: LangMap }): string {
  return Object.values(t.text).find((v) => v.trim()) ?? "";
}

/** Human-readable one-line summary, shown in the confirm card before any commit. */
export function describeRestructure(state: MapState, ops: RestructureOp[]): string {
  const name = (id: number) => {
    const t = getTopic(state, id);
    const txt = t ? firstText(t) : "";
    return txt ? `"${txt}" (#${id})` : `#${id}`;
  };
  return ops.map((op) => {
    if (op.operation === "move") return `Move ${name(op.topicId)} under ${name(op.parentTopicId)}`;
    if (op.operation === "merge") return `Merge ${op.sourceTopicIds.map(name).join(", ")} into ${name(op.targetTopicId)} (sources removed)`;
    return `Split ${name(op.topicId)} into ${op.groups.length} new topic(s)`;
  }).join("\n");
}

/** Validate all operations first; on any error nothing is applied (ADR 0050 §4). */
export function applyRestructureBranches(state: MapState, input: unknown): RestructureResult {
  const raw = (input as { operations?: unknown } | null)?.operations;
  if (!Array.isArray(raw) || raw.length < 1) return { ok: false, errors: [{ index: 0, error: "operations must be a non-empty array" }] };
  if (raw.length > WEBMCP_RESTRUCTURE_MAX_OPS) return { ok: false, errors: [{ index: WEBMCP_RESTRUCTURE_MAX_OPS, error: `operations exceeds max ${WEBMCP_RESTRUCTURE_MAX_OPS} per call` }] };

  const errors: RestructureOpError[] = [];
  const ops: RestructureOp[] = [];
  // Ids already claimed by move/merge-source/split-owner earlier in this call:
  // restructure ops compose on stale ids easily, so an id may appear in only
  // one structural role per call (a merge target may also be moved later? no —
  // keep it simple and safe: one role per id, target counts as a role).
  const claimed = new Map<number, number>(); // id -> op index
  let touched = 0;
  const claim = (index: number, id: number, err: (m: string) => void) => {
    if (claimed.has(id) && claimed.get(id) !== index) { err(`topicId ${id} is already used by operation ${claimed.get(id)} in this call`); return false; }
    claimed.set(id, index); return true;
  };

  raw.forEach((rawOp, index) => {
    const err = (m: string) => errors.push({ index, error: m });
    if (!rawOp || typeof rawOp !== "object" || Array.isArray(rawOp)) { err("operation must be an object"); return; }
    const op = rawOp as Record<string, unknown>;
    if (op.operation === "move") {
      if (!isInt(op.topicId)) { err("move.topicId must be an integer"); return; }
      if (!isInt(op.parentTopicId)) { err("move.parentTopicId must be an integer"); return; }
      const t = getTopic(state, op.topicId);
      if (!t) { err(`topicId ${op.topicId} does not exist`); return; }
      if (op.topicId === 1) { err("the root topic (id 1) cannot be moved"); return; }
      if (!getTopic(state, op.parentTopicId)) { err(`parentTopicId ${op.parentTopicId} does not exist`); return; }
      if (op.parentTopicId === op.topicId || descendantsOf(state, op.topicId).includes(op.parentTopicId)) { err(`cannot move topic ${op.topicId} under itself or its own descendant`); return; }
      if (t.parent === op.parentTopicId) { err(`topic ${op.topicId} is already under parent ${op.parentTopicId}`); return; }
      if (!claim(index, op.topicId, err) || !claim(index, op.parentTopicId, err)) return;
      touched += 1 + descendantsOf(state, op.topicId).length;
      ops.push({ operation: "move", topicId: op.topicId, parentTopicId: op.parentTopicId });
      return;
    }
    if (op.operation === "merge") {
      if (!isInt(op.targetTopicId)) { err("merge.targetTopicId must be an integer"); return; }
      if (!Array.isArray(op.sourceTopicIds) || op.sourceTopicIds.length < 1) { err("merge.sourceTopicIds must be a non-empty array"); return; }
      if (op.sourceTopicIds.some((s) => !isInt(s))) { err("merge.sourceTopicIds must be integers"); return; }
      const sources = op.sourceTopicIds as number[];
      if (new Set(sources).size !== sources.length) { err("merge.sourceTopicIds has duplicates"); return; }
      if (!getTopic(state, op.targetTopicId)) { err(`targetTopicId ${op.targetTopicId} does not exist`); return; }
      for (const s of sources) {
        if (!getTopic(state, s)) { err(`sourceTopicId ${s} does not exist`); return; }
        if (s === 1) { err("the root topic (id 1) cannot be merged away"); return; }
        if (s === op.targetTopicId) { err(`sourceTopicId ${s} is the merge target itself`); return; }
        if (descendantsOf(state, s).includes(op.targetTopicId)) { err(`cannot merge source ${s} into its own descendant ${op.targetTopicId}`); return; }
        for (const other of sources) if (other !== s && descendantsOf(state, s).includes(other)) { err(`merge sources ${s} and ${other} overlap (one is inside the other)`); return; }
      }
      if (!claim(index, op.targetTopicId, err)) return;
      for (const s of sources) if (!claim(index, s, err)) return;
      for (const s of sources) touched += 1 + descendantsOf(state, s).length;
      ops.push({ operation: "merge", targetTopicId: op.targetTopicId, sourceTopicIds: sources });
      return;
    }
    if (op.operation === "split") {
      if (!isInt(op.topicId)) { err("split.topicId must be an integer"); return; }
      const t = getTopic(state, op.topicId);
      if (!t) { err(`topicId ${op.topicId} does not exist`); return; }
      if (op.topicId === 1) { err("the root topic (id 1) cannot be split"); return; }
      if (!Array.isArray(op.groups) || op.groups.length < 1) { err("split.groups must be a non-empty array"); return; }
      const direct = new Set(childrenOf(state, op.topicId).map((c) => c.id));
      const seenChildren = new Set<number>();
      const groups: { text?: LangMap; childTopicIds: number[] }[] = [];
      for (const g of op.groups as unknown[]) {
        if (!g || typeof g !== "object" || Array.isArray(g)) { err("split group must be an object"); return; }
        const grp = g as { text?: unknown; childTopicIds?: unknown };
        if (!Array.isArray(grp.childTopicIds) || grp.childTopicIds.length < 1) { err("split group requires a non-empty childTopicIds array"); return; }
        if (grp.text !== undefined && (!isLangMap(grp.text) || Object.values(grp.text).some((v) => v.length > WEBMCP_RESTRUCTURE_MAX_TEXT))) { err(`split group text must be a LangMap, each language ≤ ${WEBMCP_RESTRUCTURE_MAX_TEXT} chars`); return; }
        for (const c of grp.childTopicIds as unknown[]) {
          if (!isInt(c)) { err("split childTopicIds must be integers"); return; }
          if (!direct.has(c)) { err(`childTopicId ${c} is not a direct child of topic ${op.topicId}`); return; }
          if (seenChildren.has(c)) { err(`childTopicId ${c} appears in more than one split group`); return; }
          seenChildren.add(c);
        }
        groups.push(grp.text ? { text: grp.text, childTopicIds: grp.childTopicIds as number[] } : { childTopicIds: grp.childTopicIds as number[] });
      }
      if (!claim(index, op.topicId, err)) return;
      for (const c of seenChildren) if (!claim(index, c, err)) return;
      touched += 1 + groups.length + [...seenChildren].reduce((n, c) => n + descendantsOf(state, c).length, 0);
      ops.push({ operation: "split", topicId: op.topicId, groups });
      return;
    }
    err(`unknown operation "${String(op.operation)}" (expected move|merge|split)`);
  });
  if (errors.length) return { ok: false, errors };
  if (touched > WEBMCP_RESTRUCTURE_MAX_NODES) return { ok: false, errors: [{ index: WEBMCP_RESTRUCTURE_MAX_OPS, error: `call touches ${touched} topics, exceeding max ${WEBMCP_RESTRUCTURE_MAX_NODES} per call` }] };

  let next = state;
  const affected = new Set<number>();
  const removed: number[] = [];
  const created: number[] = [];
  for (const op of ops) {
    if (op.operation === "move") {
      next = moveTopic(next, op.topicId, op.parentTopicId);
      affected.add(op.topicId); affected.add(op.parentTopicId);
    } else if (op.operation === "merge") {
      // Re-parent each source's direct children to the target, fill any
      // text/def language the target lacks from the first source that has it,
      // remap cross-links from sources to the target, then drop the sources.
      for (const s of op.sourceTopicIds) {
        for (const child of childrenOf(next, s)) { next = moveTopic(next, child.id, op.targetTopicId); affected.add(child.id); }
      }
      const target = getTopic(next, op.targetTopicId);
      if (target) {
        for (const s of op.sourceTopicIds) {
          const src = getTopic(next, s); if (!src) continue;
          for (const [lang, v] of Object.entries(src.text)) if (!target.text[lang]?.trim() && v.trim()) next = setText(next, op.targetTopicId, lang, v);
          for (const [lang, v] of Object.entries(src.def)) if (!target.def?.[lang]?.trim() && v.trim()) { const cur = getTopic(next, op.targetTopicId)!; next = { ...next, nodes: next.nodes.map((n) => (n.id === op.targetTopicId ? { ...n, def: { ...cur.def, [lang]: v } } : n)) }; }
          const curT = getTopic(next, op.targetTopicId); if (curT) { /* refresh snapshot for next source */ Object.assign(target, curT); }
        }
      }
      const remap = new Map(op.sourceTopicIds.map((s) => [s, op.targetTopicId]));
      next = { ...next, links: next.links.map((l) => ({ from: remap.get(l.from) ?? l.from, to: remap.get(l.to) ?? l.to })).filter((l) => l.from !== l.to) };
      next = removeTopics(next, op.sourceTopicIds);
      removed.push(...op.sourceTopicIds);
      affected.add(op.targetTopicId);
    } else {
      // Split: one new sibling per group under the original's parent, holding
      // that group's direct children. Original keeps unlisted children.
      const owner = getTopic(next, op.topicId)!;
      const parentId = owner.parent;
      const lang0 = next.langs[0] ?? "vi";
      for (const g of op.groups) {
        const text0 = g.text?.[lang0] ?? Object.values(g.text ?? {})[0] ?? firstText(owner) ?? "Ý mới";
        const r = addTopic(next, parentId, lang0, text0);
        if (r.id < 0) return { ok: false, errors: [{ index: 0, error: "failed to create split topic" }] };
        next = r.state;
        created.push(r.id); affected.add(r.id);
        if (g.text) for (const [lang, v] of Object.entries(g.text)) next = setText(next, r.id, lang, v);
        for (const c of g.childTopicIds) { next = moveTopic(next, c, r.id); affected.add(c); }
      }
      affected.add(op.topicId);
    }
  }
  return { ok: true, state: next, affectedTopicIds: [...affected], removedTopicIds: removed, createdTopicIds: created, summary: describeRestructure(state, ops) };
}

export const WEBMCP_RESTRUCTURE_SCHEMA = {
  type: "object", required: ["operations"], properties: {
    operations: {
      type: "array", minItems: 1, maxItems: WEBMCP_RESTRUCTURE_MAX_OPS,
      items: {
        type: "object", required: ["operation"], properties: {
          operation: { type: "string", enum: ["move", "merge", "split"] },
          topicId: { type: "integer", description: "move/split: topic to restructure (never root id 1)" },
          parentTopicId: { type: "integer", description: "move: new parent topic" },
          targetTopicId: { type: "integer", description: "merge: surviving topic" },
          sourceTopicIds: { type: "array", items: { type: "integer" }, description: "merge: topics folded into the target; their children move to the target and the sources are removed" },
          groups: { type: "array", items: { type: "object", properties: { text: { type: "object", additionalProperties: { type: "string", maxLength: WEBMCP_RESTRUCTURE_MAX_TEXT } }, childTopicIds: { type: "array", items: { type: "integer" } } } }, description: "split: one new sibling topic per group, holding that group's direct children of topicId" },
        },
      },
    },
  },
} as const;
