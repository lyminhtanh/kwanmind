// ADR 0097 L3 (slice 8): visibility helpers extracted verbatim from
// ./mindmap.ts (visibleTopics/countTopicsHiddenByDetailLevel/branchHulls/
// progressOf). Behaviour unchanged; ./mindmap.ts re-exports them
// temporarily until the barrel-removal slice. countHiddenSearchMatches
// stays in ./mindmap.ts (it depends on searchOutlineDetailed there).
import type { LayoutMode } from "./mindmap.ts";
import type { NodeSize } from "./node-size.ts";
import type { MapState, Topic } from "./types.ts";
import { rootsOf } from "./mindmap.ts";

import { boundsOfSized } from "./fit.ts";
import { childrenOf, getTopic } from "./tree.ts";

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
