// ADR 0097 L1 (slice 3): extracted verbatim from ./mindmap.ts (presentation
// steps + branch navigation). Behaviour unchanged; ./mindmap.ts re-exports
// these from here until the L3 barrel removal. Core tree helpers and types
// stay in ./mindmap.ts, as in ./serialize.ts.

import { childrenOf, cloneState, getTopic, rootsOf } from "./tree.ts";
import type { MapState, Topic } from "./types.ts";

/** ADR 0122: a valid shared map auto-enters Present mode exactly once per
 *  page load. Expired/invalid links (no sharedMap, error/expired set) never
 *  enter; after entering/exiting, `entered` stays true so the recipient is
 *  never pulled back — only a reload with `#map=` still in the URL (fresh
 *  ref) enters again. */
export function shouldAutoPresentSharedMap(args: {
  sharedMap: MapState | null;
  entered: boolean;
  sharedError: boolean;
  sharedExpired: boolean;
}): boolean {
  return !!args.sharedMap && !args.entered && !args.sharedError && !args.sharedExpired;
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

export type PresentationStep = { kind: "overview" } | { kind: "topic"; topicId: number };

/** Display counter (QA F, 2026-12-13): the overview pseudo-step is a walk
 *  position, not a presented step, so total counts only real topic steps in
 *  presentation order; current is the topic ordinal at/before `index`
 *  (overview → 1, clamped so the bar never reads 0/total). */
export function presentationStepCounter(
  steps: PresentationStep[],
  index: number,
): { current: number; total: number } {
  const total = steps.filter((s) => s.kind === "topic").length;
  const upto = steps.slice(0, Math.max(0, Math.min(index, steps.length - 1)) + 1);
  const current = upto.filter((s) => s.kind === "topic").length;
  return { current: Math.max(1, current), total: Math.max(total, 1) };
}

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
