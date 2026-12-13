// ADR 0097 slice 23: stackRootLayouts (multi-root stacking wrapper) extracted
// verbatim from ./mindmap.ts. Behaviour unchanged; ./mindmap.ts imports and
// re-exports it temporarily until the barrel-removal slice. The single-tree
// engines it wraps (auto/topdown/balanced in ./auto-layout.ts,
// ./topdown-layout.ts, ./balanced-layout.ts; radial still in ./mindmap.ts)
// are passed in as LayoutOneFn.

import { childrenOf, getTopic, descendantsOf } from "./tree.ts";
import { nodeSizeFor, type NodeSize } from "./node-size.ts";
import { ROOT_LAYOUT_GAP, type LayoutMode } from "./layout-mode.ts";
import {type AutoLayoutOptions} from "./mindmap.ts";
import {rootsOf} from "./tree.ts";
import type { MapState, Topic } from "./types.ts";

export type LayoutOneFn = (state: MapState, maxLevel: number, opts: AutoLayoutOptions, rootId: number) => MapState;

/** Multi-root stacking (ADR 0068): lay out each root with the single-tree
 *  algorithm in its own frame, then stack the frames in root order with no
 *  overlap. Vertical stacking for auto/balanced/radial, horizontal for
 *  topdown. A single root returns the single-tree result untouched, so
 *  one-root maps lay out byte-identically to before. */
export function stackRootLayouts(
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
      leafPad: opts.leafPad,
      orbDiameter: opts.orbDiameter,
      orbMaxChars: opts.orbMaxChars,
      subtitleWrap2: opts.subtitleWrap2,
      isLeaf: childrenOf(state, n.id).length === 0,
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
