export interface FitBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface FitViewport {
  width: number;
  height: number;
}

export interface FitInsets {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Safe insets of the visible stage area (PO-CV1/PO-CS3): 24px sides and
 *  top (from the Header's lower edge), 72px bottom to clear the dock. */
export const FIT_INSETS: FitInsets = { left: 24, top: 24, right: 24, bottom: 72 };

export const FIT_MIN_ZOOM = 0.05;
export const MANUAL_MIN_ZOOM = 0.3;
export const FIT_MAX_ZOOM = 1.5;
export const MANUAL_MAX_ZOOM = 2;

/** Manual zoom floor (ADR 0071): pinch/wheel/dock stop at the legibility floor. */
export function clampManualZoom(z: number): number {
  return Math.max(MANUAL_MIN_ZOOM, Math.min(MANUAL_MAX_ZOOM, z));
}

/**
 * One discrete manual zoom step (+/- buttons, dock + palette) computed from
 * the CURRENT zoom, never by clamping an absolute target to the manual
 * floor. QA C-bottombar #3: the step is a fixed ×1.2 / ÷1.2 ratio at every
 * zoom, so Fit-scale 23% steps to ~28% — the old additive step (60% of
 * current, capped at 0.15) jumped 23% straight to 36% while desktop
 * 30%→36% happened to look like ×1.2. Direction floors (ADR 0071 intent
 * preserved): zooming out stops at the 0.3 legibility floor from the
 * normal range, and only inside overview (< 0.3, reached via Fit) does it
 * step down toward the 0.05 fit floor; zooming in is never clamped UP to
 * 0.3. Continuous wheel/pinch still use clampManualZoom.
 */
export function stepManualZoom(current: number, direction: 1 | -1): number {
  if (direction === 1) return Math.min(MANUAL_MAX_ZOOM, current * 1.2);
  const floor = current < MANUAL_MIN_ZOOM ? FIT_MIN_ZOOM : MANUAL_MIN_ZOOM;
  return Math.max(floor, current / 1.2);
}

/** Overview territory (ADR 0071): fit zoom below the manual floor. */
export function isOverviewZoom(zoom: number): boolean {
  return zoom < MANUAL_MIN_ZOOM;
}


export interface FitView {
  zoom: number;
  scrollLeft: number;
  scrollTop: number;
  /** Centre of the visible (inset) area in stage pixels. */
  centerX: number;
  centerY: number;
}

/** Pure fit-bounds (PO-CV1): zoom frames both axes inside the insets,
 *  clamped to the fit range [FIT_MIN_ZOOM, FIT_MAX_ZOOM] (ADR 0071; manual zoom keeps [0.3, 2.0]),
 *  and the scroll puts the bounds centre on the visible-area centre.
 *  The host only measures the viewport and applies zoom/scroll. */
export function fitView(bounds: FitBounds, viewport: FitViewport, insets: FitInsets = FIT_INSETS): FitView {
  const availW = Math.max(1, viewport.width - insets.left - insets.right);
  const availH = Math.max(1, viewport.height - insets.top - insets.bottom);
  const zw = bounds.width > 0 ? availW / bounds.width : Number.POSITIVE_INFINITY;
  const zh = bounds.height > 0 ? availH / bounds.height : Number.POSITIVE_INFINITY;
  const zoom = Math.min(FIT_MAX_ZOOM, Math.max(FIT_MIN_ZOOM, Math.min(zw, zh)));
  const centerX = insets.left + availW / 2;
  const centerY = insets.top + availH / 2;
  return {
    zoom,
    scrollLeft: (bounds.x + bounds.width / 2) * zoom - centerX,
    scrollTop: (bounds.y + bounds.height / 2) * zoom - centerY,
    centerX,
    centerY,
  };
}

/** Outline-first thresholds (PO-MB3, ADR 0024): at zoom 1.0 a displayed
 *  tree taller than this multiple of the stage height opens in the outline
 *  on a narrow first load instead of the canvas. */
export const OUTLINE_FIRST_HEIGHT_RATIO = 2.2;

/** Outline-first width threshold (PO-MB3): displayed bounds wider than this
 *  multiple of the stage width also open in the outline on narrow first load. */
export const OUTLINE_FIRST_WIDTH_RATIO = 3.0;

/** Pure outline-first decision (PO-MB3): true when the displayed bounds at
 *  zoom 1.0 exceed either named threshold against the stage size. Bounds
 *  exactly at a threshold keep the canvas (the map is not yet "large");
 *  empty bounds or an unmeasured stage never trigger the outline. */
export function shouldOpenOutlineFirst(
  bounds: FitBounds | null,
  stage: FitViewport,
): boolean {
  if (!bounds || stage.width <= 0 || stage.height <= 0) return false;
  return (
    bounds.height > OUTLINE_FIRST_HEIGHT_RATIO * stage.height ||
    bounds.width > OUTLINE_FIRST_WIDTH_RATIO * stage.width
  );
}

/** Tight bounds of sized nodes in world coordinates; null when empty. */
export function boundsOfSized(
  nodes: { x: number; y: number; width: number; height: number }[],
): FitBounds | null {
  if (!nodes.length) return null;
  const minX = Math.min(...nodes.map((n) => n.x));
  const minY = Math.min(...nodes.map((n) => n.y));
  const maxX = Math.max(...nodes.map((n) => n.x + n.width));
  const maxY = Math.max(...nodes.map((n) => n.y + n.height));
  return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}
