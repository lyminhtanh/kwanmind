// ADR 0104 slice 6 (§8): pure edge-card model — which canvas edges the
// selected topic's own connectors exit through, capped at 2 (one per edge).
// No DOM/React: the host measures the viewport and applies pan scrolls.

export interface EdgeRect { x: number; y: number; width: number; height: number }
export type EdgeSide = "left" | "right" | "top" | "bottom";
export type EdgeCardKind = "parent" | "child" | "other";

export interface EdgeTarget { id: number; rect: EdgeRect | null | undefined; kind: EdgeCardKind }
export interface EdgeCard { edge: EdgeSide; kind: EdgeCardKind; targetId: number }

const KIND_PRIORITY: Record<EdgeCardKind, number> = { parent: 0, child: 1, other: 2 };
const EDGE_ORDER: Record<EdgeSide, number> = { left: 0, right: 1, top: 2, bottom: 3 };

/** Rects (world coords) fully outside the viewport rect, per side they exited through. */
export function edgesExitedBy(rect: EdgeRect, viewport: EdgeRect): EdgeSide[] {
  const edges: EdgeSide[] = [];
  if (rect.x + rect.width <= viewport.x) edges.push("left");
  if (rect.x >= viewport.x + viewport.width) edges.push("right");
  if (rect.y + rect.height <= viewport.y) edges.push("top");
  if (rect.y >= viewport.y + viewport.height) edges.push("bottom");
  return edges;
}

export function rectIntersects(a: EdgeRect, b: EdgeRect): boolean {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

/**
 * §8.1/§8.3: candidates come only from the selected topic's parent/root
 * anchor and its children. One card per edge (best priority wins the edge),
 * then the hard cap of 2 by priority: parent/root first, then child.
 */
export function computeEdgeCards(targets: EdgeTarget[], viewport: EdgeRect): EdgeCard[] {
  const bestByEdge = new Map<EdgeSide, EdgeCard>();
  for (const t of targets) {
    if (!t.rect) continue;
    for (const edge of edgesExitedBy(t.rect, viewport)) {
      const cur = bestByEdge.get(edge);
      const card: EdgeCard = { edge, kind: t.kind, targetId: t.id };
      if (!cur || KIND_PRIORITY[card.kind] < KIND_PRIORITY[cur.kind]) bestByEdge.set(edge, card);
    }
  }
  return [...bestByEdge.values()]
    .sort((a, b) => KIND_PRIORITY[a.kind] - KIND_PRIORITY[b.kind] || EDGE_ORDER[a.edge] - EDGE_ORDER[b.edge])
    .slice(0, 2);
}

/** §8.2: one pan step = half the stage viewport along the card's axis (scroll px). */
export function edgePanStep(stageW: number, stageH: number, edge: EdgeSide): number {
  return Math.floor((edge === "left" || edge === "right" ? stageW : stageH) / 2);
}
