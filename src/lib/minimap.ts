// ADR 0094: pure minimap model — scaled rects + viewport, no DOM/React.
export interface MinimapRectIn { id: number; x: number; y: number; width: number; height: number; color?: string | null; role?: "in" | "ancestor" | "out" }
export interface MinimapBounds { x: number; y: number; width: number; height: number }
export interface MinimapModel {
  width: number; height: number; scale: number;
  rects: { id: number; x: number; y: number; width: number; height: number; color: string; role: string }[];
  viewport: MinimapBounds;
}
export const MINIMAP_MAX_W = 180;
export const MINIMAP_MAX_H = 120;

export function shouldShowMinimap(a: {
  treeBounds: MinimapBounds | null; stageW: number; stageH: number; viewportWidth: number;
  zoom: number; presenting: boolean; editing: boolean;
}): boolean {
  if (!a.treeBounds || a.stageW <= 0 || a.stageH <= 0) return false;
  if (a.presenting || a.editing) return false;
  if (a.viewportWidth <= 480) return false;
  if (a.zoom < 0.3) return false; // overview zoom: tap-to-jump owns navigation (ADR 0071)
  // Map larger than the view at current zoom on either axis.
  return a.treeBounds.width * a.zoom > a.stageW || a.treeBounds.height * a.zoom > a.stageH;
}

export function minimapModel(
  rectsIn: MinimapRectIn[],
  treeBounds: MinimapBounds,
  viewportMap: MinimapBounds,
  maxW = MINIMAP_MAX_W,
  maxH = MINIMAP_MAX_H,
): MinimapModel {
  const bw = Math.max(1, treeBounds.width);
  const bh = Math.max(1, treeBounds.height);
  const scale = Math.min(maxW / bw, maxH / bh);
  const width = bw * scale;
  const height = bh * scale;
  const px = (x: number) => (x - treeBounds.x) * scale;
  const py = (y: number) => (y - treeBounds.y) * scale;
  return {
    width, height, scale,
    rects: rectsIn.map((r) => ({
      id: r.id, x: px(r.x), y: py(r.y),
      width: Math.max(1, r.width * scale), height: Math.max(1, r.height * scale),
      color: r.color ?? "neutral", role: r.role ?? "in",
    })),
    viewport: {
      x: px(viewportMap.x), y: py(viewportMap.y),
      width: Math.max(2, viewportMap.width * scale), height: Math.max(2, viewportMap.height * scale),
    },
  };
}

/** Minimap pixel point -> map-space point (inverse of minimapModel scaling). */
export function minimapPointToMap(pxPt: number, pyPt: number, treeBounds: MinimapBounds, model: { scale: number }): { x: number; y: number } {
  return { x: treeBounds.x + pxPt / model.scale, y: treeBounds.y + pyPt / model.scale };
}
