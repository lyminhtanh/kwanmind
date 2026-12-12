// ADR 0097 slice 5: tree-lookup helpers extracted verbatim from ./mindmap.ts
// (getTopic/childrenOf/treeNavTarget/descendantsOf/hiddenDescendantCount/
// topicSubtreeText). Behaviour unchanged; ./mindmap.ts imports and
// re-exports them temporarily until the barrel-removal slice.

import type { MapState, Topic } from "./types.ts";

export function getTopic(state: MapState, id: number): Topic | undefined {
  return state.nodes.find((n) => n.id === id);
}

export function childrenOf(state: MapState, id: number): Topic[] {
  return state.nodes.filter((n) => n.parent === id);
}

/** Every root topic (ADR 0068): nodes with parent === 0, in array order. */
export function rootsOf(state: MapState): Topic[] {
  return state.nodes.filter((n) => n.parent === 0);
}

/** Clone a state so it can be kept on the undo stack. */
export function cloneState(state: MapState): MapState {
  return JSON.parse(JSON.stringify(state)) as MapState;
}

/** Tree keyboard navigation: → first child, ← parent, ↑/↓ prev/next sibling.
 * No wrap; no target (leaf / root / edge) stays on `id`. */
export function treeNavTarget(
  state: MapState,
  id: number,
  key: "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown",
): number {
  const node = getTopic(state, id);
  if (!node) return id;
  if (key === "ArrowRight") return childrenOf(state, id)[0]?.id ?? id;
  if (key === "ArrowLeft") return node.parent > 0 ? node.parent : id;
  const sibs = childrenOf(state, node.parent);
  const i = sibs.findIndex((n) => n.id === id);
  const j = key === "ArrowDown" ? Math.min(i + 1, sibs.length - 1) : Math.max(i - 1, 0);
  return sibs[j]?.id ?? id;
}

export function descendantsOf(state: MapState, id: number): number[] {
  return childrenOf(state, id).flatMap((c) => [c.id, ...descendantsOf(state, c.id)]);
}

/** How many Chủ đề sit under `id` at any depth — shown on the canvas
 * collapse button while the branch is collapsed so a bare "+" does not
 * hide that work exists below (round-4 EU feedback). Pure count of the
 * subtree; 0 for a leaf or unknown id. */
export function hiddenDescendantCount(state: MapState, id: number): number {
  return descendantsOf(state, id).length;
}

/** Subtree text in preorder for read-aloud (ADR 0047): primary lang by
 * default, empty topics skipped. */
export function topicSubtreeText(
  state: MapState,
  rootId: number,
  lang: string = state.langs[0] ?? "",
): { id: number; lang: string; text: string }[] {
  const out: { id: number; lang: string; text: string }[] = [];
  const walk = (id: number) => {
    const node = getTopic(state, id);
    if (!node) return;
    const text = (node.text[lang] ?? "").trim();
    if (text) out.push({ id: node.id, lang, text });
    for (const c of childrenOf(state, id)) walk(c.id);
  };
  walk(rootId);
  return out;
}
