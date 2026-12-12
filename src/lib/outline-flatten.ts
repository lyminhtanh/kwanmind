// ADR 0097 slice 16: outline flatten extracted verbatim from ./mindmap.ts
// (flattenOutline). Behaviour unchanged; ./mindmap.ts imports and re-exports
// it temporarily until the barrel-removal slice.

import { childrenOf } from "./tree.ts";
import { rootsOf } from "./mindmap.ts";
import type { MapState, Topic } from "./types.ts";

/**
 * Depth-first order for the outline view. With `onlyUnfinished`, a topic
 * stays only when it is an unfinished checkbox topic or has one below it.
 */
export function flattenOutline(
  state: MapState,
  maxLevel: number,
  onlyUnfinished = false,
): Topic[] {
  const walk = (n: Topic): Topic[] => {
    const kids = n.collapsed ? [] : childrenOf(state, n.id).filter((c) => c.level <= maxLevel);
    const below = kids.flatMap(walk);
    const selfUnfinished = n.done !== null && !n.done;
    if (onlyUnfinished && !selfUnfinished && !below.length) return [];
    return [n, ...below];
  };
  return rootsOf(state)
    .filter((r) => r.level <= maxLevel)
    .flatMap(walk);
}
