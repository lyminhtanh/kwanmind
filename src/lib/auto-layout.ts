// ADR 0097 slice 19: autoLayoutOne (single-tree left-to-right layout engine)
// ADR 0097 slice 25: the autoLayout multi-root wrapper (via stackRootLayouts) moved here verbatim.
// extracted verbatim from ./mindmap.ts. Behaviour unchanged; ./mindmap.ts
// imports and re-exports it temporarily until the barrel-removal slice.
// Other layout engines (topdown/balanced/radial) stay in ./mindmap.ts.

import { getTopic, childrenOf } from "./tree.ts";
import { AUTO_NODE_GAP_X, AUTO_NODE_GAP_Y, nodeSizeFor, type NodeSize } from "./node-size.ts";
import type { AutoLayoutOptions } from "./mindmap.ts";
import type { MapState, Topic } from "./types.ts";
import { stackRootLayouts } from "./stack-layout.ts";

export function autoLayoutOne(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}, rootId = 1): MapState {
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

export function autoLayout(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}): MapState {
  return stackRootLayouts(state, maxLevel, opts, "auto", (s, m, o, id) => autoLayoutOne(s, m, o, id));
}
