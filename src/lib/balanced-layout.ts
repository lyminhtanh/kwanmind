// ADR 0097 slice 21: balancedLayoutOne (single-tree balanced left-right
// ADR 0097 slice 25: the balancedLayout multi-root wrapper (via stackRootLayouts) moved here verbatim.
// layout engine, ADR 0034) extracted verbatim from ./mindmap.ts. Behaviour
// unchanged; ./mindmap.ts imports and re-exports it temporarily until the
// barrel-removal slice. Other layout engines stay in ./mindmap.ts.

import { getTopic, childrenOf } from "./tree.ts";
import { AUTO_NODE_GAP_X, AUTO_NODE_GAP_Y, nodeSizeFor, type NodeSize } from "./node-size.ts";
import type { AutoLayoutOptions } from "./mindmap.ts";
import type { MapState, Topic } from "./types.ts";
import { stackRootLayouts } from "./stack-layout.ts";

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
export function balancedLayoutOne(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}, rootId = 1): MapState {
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

export function balancedLayout(state: MapState, maxLevel: number, opts: AutoLayoutOptions = {}): MapState {
  return stackRootLayouts(state, maxLevel, opts, "balanced", (s, m, o, id) => balancedLayoutOne(s, m, o, id));
}
