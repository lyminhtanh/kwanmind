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
/** ADR 0104 slice 5: shrunk always-visible minimap on <=560px (token --minimap-w-mobile). */
export const MINIMAP_MOBILE_MAX_W = 96;
export const MINIMAP_MOBILE_MAX_H = 64;
export function minimapMaxForViewport(viewportWidth: number): { maxW: number; maxH: number } {
  return viewportWidth <= 560
    ? { maxW: MINIMAP_MOBILE_MAX_W, maxH: MINIMAP_MOBILE_MAX_H }
    : { maxW: MINIMAP_MAX_W, maxH: MINIMAP_MAX_H };
}

export function shouldShowMinimap(a: {
  treeBounds: MinimapBounds | null; stageW: number; stageH: number; viewportWidth: number;
  zoom: number; presenting: boolean; editing: boolean; topicCount: number;
  /** Clean desktop (ADR 0147): minimap stays pinned top-right even when the
   *  whole tree fits the stage — the size/zoom gates below hid it at the
   *  default fit zoom, which the A-desktop audit flagged as missing. */
  forceVisible?: boolean;
}): boolean {
  if (!a.treeBounds || a.stageW <= 0 || a.stageH <= 0) return false;
  if (a.presenting || a.editing || a.topicCount < 2) return false;
  if (a.forceVisible) return true;
  // ADR 0104 slice 5 supersedes ADR 0094 <=480px hide: minimap stays visible
  // (shrunk) on mobile; the fit/overview/presentation/editing gates still apply.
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
  // ADR 0104 slice 5: clamp viewport rect inside the minimap box (pan
  // margins can push the raw viewport origin outside the tree bounds).
  const vx1 = Math.min(Math.max(0, px(viewportMap.x)), width);
  const vy1 = Math.min(Math.max(0, py(viewportMap.y)), height);
  const vx2 = Math.min(Math.max(0, px(viewportMap.x + viewportMap.width)), width);
  const vy2 = Math.min(Math.max(0, py(viewportMap.y + viewportMap.height)), height);
  return {
    width, height, scale,
    rects: rectsIn.map((r) => ({
      id: r.id, x: px(r.x), y: py(r.y),
      width: Math.max(1, r.width * scale), height: Math.max(1, r.height * scale),
      color: r.color ?? "neutral", role: r.role ?? "in",
    })),
    viewport: {
      x: vx1, y: vy1,
      width: Math.max(1, vx2 - vx1), height: Math.max(1, vy2 - vy1),
    },
  };
}

/** Minimap pixel point -> map-space point (inverse of minimapModel scaling). */
export function minimapPointToMap(pxPt: number, pyPt: number, treeBounds: MinimapBounds, model: { scale: number }): { x: number; y: number } {
  return { x: treeBounds.x + pxPt / model.scale, y: treeBounds.y + pyPt / model.scale };
}
