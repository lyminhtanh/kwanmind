// ADR 0097 slice 17: shared pure node-patch seam extracted verbatim from
// mindmap.ts (patch) and node-media.ts (patchTopic). Type-only import of
// MapState/Topic keeps this free of any runtime cycle with mindmap.ts.

import type { MapState, Topic } from "./mindmap.ts";

/** Return a new state with `changes` applied to the topic with `id`; unknown ids leave nodes unchanged. */
export function patch(state: MapState, id: number, changes: Partial<Topic>): MapState {
  return {
    ...state,
    nodes: state.nodes.map((n) => (n.id === id ? { ...n, ...changes } : n)),
  };
}
