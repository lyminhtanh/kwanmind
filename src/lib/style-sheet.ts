// Style sheets (ADR 0069): shipped palettes structured by top-level branch.
// Selecting a sheet stores `sheet:<id>` on this device only (same storage as
// the gallery, ADR 0033/0039) — never in the File bản đồ. Topic colour labels
// stay an independent dot+filter channel; a sheet only drives node fill /
// border / connector paint, so the two never fight.

import type { CanvasStyleColors } from "./canvas-styles.ts";
import { contrastRatio, normalizeHexColor } from "./canvas-styles.ts";

export type StyleSheetMode = "fill" | "outline" | "lines" | "slate" | "solid" | "singleOutline";

export interface BranchColor {
  /** Branch fill (also the connector colour in fill/outline/lines modes). */
  bg: string;
  /** ADR 0118: per-branch tint fill colour (depth 1/2 in spec-exact presets); absent = bg. */
  tint?: string;
  /** Text on `bg`; every shipped pair passes the 7:1 gate (ADR 0042/0069). */
  text: string;
}

export interface StyleSheet {
  id: string;
  nameVi: string;
  nameEn: string;
  mode: StyleSheetMode;
  colors: CanvasStyleColors;
  branchColors: BranchColor[];
  /** ADR 0118: spec-exact presets keep exact bg (no shadeByLevel). Legacy presets shade by level. */
  specExact?: boolean;
}

const WHITE = "#ffffff";

/** Deep variants only: bright SimpleMind-style hues fail 7:1 with white text. */
const BRANCH_PALETTE: BranchColor[] = [
  { bg: "#8c1d18", text: WHITE },
  { bg: "#1e40af", text: WHITE },
  { bg: "#14532d", text: WHITE },
  { bg: "#5b21b6", text: WHITE },
  { bg: "#9a3412", text: WHITE },
  { bg: "#115e59", text: WHITE },
  { bg: "#9d174d", text: WHITE },
  { bg: "#0c4a6e", text: WHITE },
];

export const STYLE_SHEETS: StyleSheet[] = [
  {
    id: "branch-fill",
    nameVi: "Đậm theo nhánh",
    nameEn: "Branch fill",
    mode: "fill",
    colors: { bg: "#17130f", nodeBg: "#241d16", nodeText: "#f5ead9", line: "#8c1d18", root: "#8c1d18", progress: "#8c1d18", hullLine: "#8c1d18", hullFill: "#2b2119" },
    branchColors: BRANCH_PALETTE,
  },
  {
    id: "night-outline",
    nameVi: "Viền đêm",
    nameEn: "Night outline",
    mode: "outline",
    colors: { bg: "#0d1420", nodeBg: "#0d1420", nodeText: "#dcebf8", line: "#5aa2d6", root: "#3d83bd", progress: "#5aa2d6", hullLine: "#5aa2d6", hullFill: "#16304a" },
    branchColors: BRANCH_PALETTE,
  },
  {
    id: "colour-lines",
    nameVi: "Chỉ đường màu",
    nameEn: "Colour lines",
    mode: "lines",
    colors: { bg: "#f6f3ec", nodeBg: "#ffffff", nodeText: "#26303a", line: "#5d7080", root: "#42566a", progress: "#5d7080", hullLine: "#5d7080", hullFill: "#e8e2d4" },
    branchColors: BRANCH_PALETTE,
  },
  {
    id: "slate-steel",
    nameVi: "Thép đá",
    nameEn: "Slate steel",
    mode: "slate",
    colors: { bg: "#ffffff", nodeBg: "#eef1f4", nodeText: "#1f2937", line: "#475569", root: "#334155", progress: "#475569", hullLine: "#475569", hullFill: "#e2e8f0" },
    branchColors: [{ bg: "#334155", text: WHITE }],
  },
];

export const STYLE_SHEET_IDS: readonly string[] = STYLE_SHEETS.map((s) => s.id);

export function styleSheetById(id: string): StyleSheet | null {
  return STYLE_SHEETS.find((s) => s.id === id) ?? null;
}

export function isStyleSheetId(id: unknown): id is string {
  return typeof id === "string" && STYLE_SHEET_IDS.includes(id);
}

/** Darken `hex` toward black by `t` (0..1): descendants inherit their branch
 *  colour dimmed per level. Darkening keeps white text at or above the
 *  level-1 contrast, so the 7:1 gate holds at every depth. */
export function shadeByLevel(hex: string, level: number): string {
  const norm = normalizeHexColor(hex);
  if (!norm) return hex;
  const t = Math.min(0.6, Math.max(0, level - 1) * 0.18);
  if (t === 0) return norm;
  const ch = [1, 3, 5].map((i) => Math.round(parseInt(norm.slice(i, i + 2), 16) * (1 - t)));
  return `#${ch.map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

/** Connector paint for `bg` on `stage`: lightened toward white only as far
 *  as the 3:1 non-text gate needs (dark branch fills on a dark stage would
 *  otherwise vanish); on a light stage the fill colour already passes. */
export function lineColorFor(bg: string, stage: string): string {
  const norm = normalizeHexColor(bg);
  if (!norm) return bg;
  if (contrastRatio(norm, stage) >= 3) return norm;
  const ch = [1, 3, 5].map((i) => parseInt(norm.slice(i, i + 2), 16));
  for (let t = 0.15; t <= 0.75; t += 0.15) {
    const mixed = `#${ch.map((c) => Math.round(c + (255 - c) * t).toString(16).padStart(2, "0")).join("")}`;
    if (contrastRatio(mixed, stage) >= 3) return mixed;
  }
  return "#ffffff";
}

export interface BranchAssignment {
  /** 0-based index into the sheet palette (sequential over top-level branches). */
  branchIndex: number;
  /** ADR 0118 tint colour for this branch (unshaded when tint set). */
  tint?: string;
  /** Depth below the branch head: 1 = top-level branch, +1 per generation. */
  level: number;
  bg: string;
  text: string;
  line: string;
}

interface TopicLike {
  id: number;
  parent: number;
}

/** Assign every non-root topic its top-level branch colour: the n-th branch
 *  takes palette colour n mod length, descendants inherit it dimmed by level.
 *  Roots (parent 0, incl. multi-root forests ADR 0068) keep the palette root
 *  colour and get no assignment. */
export function assignBranchColors(
  nodes: readonly TopicLike[],
  sheet: StyleSheet,
): Map<number, BranchAssignment> {
  if (!sheet.branchColors?.length) return new Map();
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const branchIndexByHead = new Map<number, number>();
  for (const n of nodes) {
    const parent = byId.get(n.parent);
    if (parent && parent.parent === 0) {
      branchIndexByHead.set(n.id, branchIndexByHead.size);
    }
  }
  const out = new Map<number, BranchAssignment>();
  for (const n of nodes) {
    // Ascend while the parent is not itself a root (parent.parent !== 0):
    // the head is the child of a root, level counts generations below it.
    let head: TopicLike | undefined = n;
    let level = 1;
    while (head && head.parent !== 0 && byId.get(head.parent)?.parent !== 0) {
      head = byId.get(head.parent)!;
      level += 1;
    }
    if (!head || !branchIndexByHead.has(head.id)) continue;
    const branchIndex = branchIndexByHead.get(head.id)!;
    const base = sheet.branchColors[branchIndex % sheet.branchColors.length];
    const bg = sheet.mode === "slate" || sheet.mode === "singleOutline" || sheet.specExact ? base.bg : shadeByLevel(base.bg, level);
    out.set(n.id, { branchIndex, level, bg, text: base.text, line: lineColorFor(bg, sheet.colors.bg), tint: base.tint ?? base.bg });
  }
  return out;
}

/** Extended ADR 0042 gate for sheets: branch text on branch fill ≥ 7:1 at
 *  every shipped level, connector colour ≥ 3:1 (non-text) on the stage. */
export function styleSheetPassesContrast(sheet: StyleSheet): boolean {
  const { colors } = sheet;
  if (contrastRatio(colors.nodeText, colors.nodeBg) < 7) return false;
  if (contrastRatio(colors.nodeText, colors.bg) < 7) return false;
  for (const bc of sheet.branchColors) {
    if (sheet.specExact) {
      // ADR 0122: text sits on the tint fill (nodeText), bg is border/line only.
      // ADR 0128 Steamboat (solid specExact, no tint): bg is the fill itself;
      // R7 text gate is >=4.5 (not 7), and fill-vs-canvas is not gated because
      // the #111 border (2.5px) carries the edge against the paper canvas.
      if (bc.tint && contrastRatio(colors.nodeText, bc.tint) < 7) return false;
      if (bc.tint && contrastRatio(bc.bg, colors.bg) < 3) return false;
      if (!bc.tint && contrastRatio(bc.text, bc.bg) < 4.5) return false;
      continue;
    }
    for (let level = 1; level <= 4; level++) {
      const bg = shadeByLevel(bc.bg, level);
      if (contrastRatio(bc.text, bg) < 7) return false;
      if (sheet.mode !== "slate" && sheet.mode !== "singleOutline" && sheet.mode !== "solid" && level === 1 && contrastRatio(lineColorFor(bg, colors.bg), colors.bg) < 3) return false;
    }
  }
  return true;
}
