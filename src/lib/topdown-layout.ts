// ADR 0097 slice 20: topDownLayoutOne extracted verbatim from ./mindmap.ts.
// ADR 0097 slice 25: the topDownLayout multi-root wrapper (via stackRootLayouts) moved here verbatim.
import { getTopic, childrenOf } from "./tree.ts";
import { AUTO_NODE_GAP_X, AUTO_NODE_GAP_Y, nodeSizeFor, type NodeSize } from "./node-size.ts";
import type { AutoLayoutOptions } from "./mindmap.ts";
import type { MapState, Topic } from "./types.ts";
import { stackRootLayouts } from "./stack-layout.ts";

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
export function topDownLayoutOne(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}, rootId = 1): MapState {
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

export function topDownLayout(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}): MapState {
  return stackRootLayouts(state, maxLevel, opts, "topdown", (s, m, o, id) => topDownLayoutOne(s, m, o, id));
}
