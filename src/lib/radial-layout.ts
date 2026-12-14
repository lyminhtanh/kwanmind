// ADR 0097 slice 22: radialLayoutOne (single-tree radial layout engine)
// extracted verbatim from ./mindmap.ts. Slice 24: the radialLayout
// multi-root wrapper (via stackRootLayouts) moved here verbatim too.
// Behaviour unchanged; ./mindmap.ts re-exports both temporarily until
// the barrel-removal slice.

import { getTopic, childrenOf } from "./tree.ts";
import { AUTO_NODE_GAP_Y, nodeSizeFor, type NodeSize } from "./node-size.ts";
import type { AutoLayoutOptions } from "./mindmap.ts";
import type { MapState, Topic } from "./types.ts";
import { stackRootLayouts } from "./stack-layout.ts";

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
export function radialLayoutOne(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}, rootId = 1): MapState {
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
      editing: opts.editingId === n.id,
      leafPad: opts.leafPad,
      orbDiameter: opts.orbDiameter,
      orbMaxChars: opts.orbMaxChars,
      subtitleWrap2: opts.subtitleWrap2,
      zoom: opts.zoom,
      isLeaf: childrenOf(state, n.id).length === 0,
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
export function radialLayout(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}): MapState {
  return stackRootLayouts(state, maxLevel, opts, "radial", (s, m, o, id) => radialLayoutOne(s, m, o, id));
}
