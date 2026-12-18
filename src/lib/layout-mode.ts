// ADR 0097 slices 13+15: layout-mode + topicSize + ROOT_LAYOUT_GAP
// extracted verbatim from ./mindmap.ts. Behaviour
// unchanged; ./mindmap.ts imports and re-exports them temporarily until
// the barrel-removal slice. Avoids the topic-color (#305) and library
// (#306) regions being edited in open PRs.

import type { Topic } from "./types.ts";
import { NODE_W } from "./mindmap.ts";
import { editActionsSlotH, editNodeMinW, NODE_H, nodeSizeFor, type NodeSize, type NodeSizeOptions } from "./node-size.ts";
import { NODE_IMAGE_H } from "./node-media.ts";

/** Per-Bản-đồ arrangement (PO-LAY, ADR 0030): "auto" is the existing
 *  left-to-right Bố cục tự động, "topdown" its transpose, "free" the
 *  fixed-size Bố cục tự do. View metadata on this device only — never in
 *  a File bản đồ. */
export type LayoutMode = "auto" | "topdown" | "balanced" | "radial" | "free";

/** Sanitize a stored layout value: absent/unknown → "auto", never throws. */
export function normalizeLayoutMode(value: unknown): LayoutMode {
  return value === "topdown" || value === "balanced" || value === "radial" || value === "free" || value === "auto"
    ? value
    : "auto";
}

/** Size of a node in the arrangement being viewed: derived in Bố cục tự
 *  động (both directions), the fixed NODE_W×NODE_H in Bố cục tự do. */
export function topicSize(
  topic: Topic,
  mode: LayoutMode,
  opts: NodeSizeOptions = {},
): NodeSize {
  if (mode === "free") { if (topic.parent === 0 && opts.orbDiameter && opts.orbMaxChars !== undefined && !opts.editing && !topic.image) { const prim = (opts.primaryLang ? topic.text[opts.primaryLang] : undefined) ?? Object.values(topic.text)[0] ?? ""; if (prim.normalize("NFC").length <= opts.orbMaxChars) return { width: opts.orbDiameter, height: opts.orbDiameter, lines: 1, subLines: 0 }; } const ih = topic.image ? NODE_IMAGE_H : 0; const ew = opts.editing ? Math.max(NODE_W, editNodeMinW(opts.zoom)) : NODE_W; const eh = (opts.editing ? editActionsSlotH(opts.zoom) : 0) + ih; return eh ? { width: ew, height: NODE_H + eh, lines: 1, subLines: 0, ...(ih ? { imageHeight: ih } : {}) } : { width: ew, height: NODE_H, lines: 1, subLines: 0 }; }
  return nodeSizeFor(topic, opts);
}

/** Gap between separate root trees in a multi-root layout (ADR 0068). */
export const ROOT_LAYOUT_GAP = 72;

// ── Chrome plan (ADR 0151 addendum to 0145) ──────────────────────────────
// Pure structural decisions for the studio frame: what hides / pins per
// display mode (Clean = Easy Read off, ADR 0145) × form factor. This is the
// portable half of the face: `globals.css` keeps tokens + geometry and
// consumes `.km-clean-mode` / `[data-mode]` / media queries; the studio
// renders this plan and decides nothing mode-shaped inline. Breakpoints
// mirror globals.css verbatim — change both together.

export type ChromeMode = "clean" | "easy-read";
export type ChromeFormFactor = "phone" | "tablet" | "desktop";
export type ChromeLibraryPlacement = "bottom-sheet" | "floating-panel" | "docked-left" | "default";

export interface ChromePlanInput {
  easyRead: boolean;
  /** Viewport width in px (callers pass the measured vw, SSR default 1280). */
  viewportWidth: number;
  view?: "map" | "outline";
  presentation?: boolean;
  railOpen?: boolean;
  hasCrumbs?: boolean;
  sharedMap?: boolean;
  /** Focus mode: the dock runs in its mini face. */
  mini?: boolean;
  narrow480?: boolean;
  /** wide900 override: the studio's `!narrow` (899px matchMedia state). */
  wide900?: boolean;
  /** Stage width in px, only needed for the breadcrumb exclusion rect. */
  stageWidth?: number;
}

export interface ChromeDockPlan {
  /** One-row narrow dock (ADR 0104/0123): easy ≤480px. */
  narrowDock: boolean;
  /** ≤480px with Easy Read off (ADR 0132 zoom seg row). */
  offNarrow: boolean;
  /** Detail-level trio lives in the zoom popover instead of the dock row. */
  detailInMore: boolean;
  /** Desktop-style zoom seg shown inline (wide900 = vw > 899). */
  wide900: boolean;
  /** Detail trio visible as its own dock column. */
  showDetailCol: boolean;
  showRedoInRow: boolean;
  showRootInRow: boolean;
  /** Trợ lý entry in the dock row (clean, ≤480px, guide wired). */
  showGuideInRow: boolean;
  showDockBreak: boolean;
}

export interface ChromePlan {
  mode: ChromeMode;
  clean: boolean;
  easyRead: boolean;
  formFactor: ChromeFormFactor;
  narrow480: boolean;
  /** ≥721px in Clean mode: header Trợ lý button is forced visible by CSS. */
  guideHeaderVisible: boolean;
  /** Library drawer presentation in Clean mode (CSS: `.km-libdrawer-clean`). */
  libraryPlacement: ChromeLibraryPlacement;
  header: {
    dataMode: ChromeMode;
    /** Extra class on <main> ("" or "km-clean-mode"). */
    mainClass: string;
    /** Extra class on <header> ("" or "km-top-clean"). */
    headerClass: string;
    showViewSeg: boolean;
    showSaveChip: boolean;
    showShareCreatedChip: boolean;
    showShareViewingChip: boolean;
    showCloudAndLock: boolean;
    showCleanRailBtn: boolean;
    showCleanThemeBtn: boolean;
    /** Clean-mode minimap is force-visible above the phone breakpoint. */
    minimapForceVisible: boolean;
  };
  breadcrumb: {
    show: boolean;
    /** Screen-space exclusion rect for edge cards, or null when it cannot collide. */
    exclusionRect: { x: number; y: number; width: number; height: number } | null;
    /** Top-edge cards start below the crumb bar on narrow stages. */
    topEdgeOffset: number;
  };
  dock: ChromeDockPlan;
}

/** Form factor from the breakpoints globals.css uses for the frame. */
export function chromeFormFactor(viewportWidth: number): ChromeFormFactor {
  if (viewportWidth <= 720) return "phone";
  if (viewportWidth <= 1100) return "tablet";
  return "desktop";
}

export function chromePlan(input: ChromePlanInput): ChromePlan {
  const vw = input.viewportWidth;
  const clean = !input.easyRead;
  const formFactor = chromeFormFactor(vw);
  const narrow480 = input.narrow480 ?? vw <= 480;
  const view = input.view ?? "map";
  const showBreadcrumb = !clean && view === "map" && !input.presentation && !!input.hasCrumbs;
  const stageW = input.stageWidth ?? vw;
  const crumbExclusion = stageW <= 560 && !!input.hasCrumbs && showBreadcrumb
    ? { x: 4, y: 4, width: stageW - 140, height: 56 }
    : stageW <= 560 && !!input.hasCrumbs
      ? { x: 4, y: 4, width: stageW - 140, height: 56 }
      : null;
  // The exclusion fed edge cards historically keyed on crumbs alone
  // (W<=560 && crumbs.length), not on breadcrumb visibility — preserve it.
  const narrowDock = narrow480 && input.easyRead;
  const offNarrow = narrow480 && !input.easyRead;
  const detailInMore = (narrowDock || offNarrow) && !clean;
  const mini = !!input.mini;
  return {
    mode: clean ? "clean" : "easy-read",
    clean,
    easyRead: input.easyRead,
    formFactor,
    narrow480,
    guideHeaderVisible: input.easyRead || vw >= 721,
    libraryPlacement: !clean ? "default" : vw <= 720 ? "bottom-sheet" : vw <= 1024 ? "floating-panel" : "docked-left",
    header: {
      dataMode: clean ? "clean" : "easy-read",
      mainClass: clean ? "km-clean-mode" : "",
      headerClass: clean ? "km-top-clean" : "",
      showViewSeg: !clean,
      showSaveChip: !clean,
      showShareCreatedChip: !clean && !input.sharedMap,
      showShareViewingChip: !clean,
      showCloudAndLock: !clean,
      showCleanRailBtn: clean && !input.sharedMap,
      showCleanThemeBtn: clean,
      minimapForceVisible: clean && vw > 720,
    },
    breadcrumb: {
      show: showBreadcrumb,
      exclusionRect: crumbExclusion,
      topEdgeOffset: stageW <= 560 && !!input.hasCrumbs ? 64 : 4,
    },
    dock: {
      narrowDock,
      offNarrow,
      detailInMore,
      wide900: input.wide900 ?? vw > 899,
      showDetailCol: !(mini || detailInMore || clean),
      showRedoInRow: !narrowDock,
      showRootInRow: !narrowDock && !clean,
      showGuideInRow: !input.easyRead && narrow480,
      showDockBreak: !input.easyRead,
    },
  };
}
