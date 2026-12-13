// Built-in stylesheets (ADR 0102, count amended by ADR 0107 to 16): shipped presets lock all five
// axes (canvas tone, palette, default topic shape, line/border paint, map
// style). Theme (app chrome) and stylesheet (canvas) are independent (§4).
// Legacy gallery/sheet/custom data is read ONLY here for one-time migration.

import type { BranchStyle } from "./branch-geometry.ts";
import type { CanvasStyleColors } from "./canvas-styles.ts";
import { normalizeHexColor } from "./canvas-styles.ts";
import { STYLE_GALLERY } from "./style-gallery.ts";
import { STYLE_SHEETS } from "./style-sheet.ts";
import type { TopicShape } from "./types.ts";
import { buildThemeInitScript, normalizeThemeMode, resolveEffectiveTheme, type ThemeMode } from "./theme.ts";
import { effectiveShape } from "./mindmap.ts";

export type PresetTone = "light" | "dark";
/** solid = single colour throughout; fill/outline/lines = per-branch paint;
 *  singleOutline = one border colour only. */
export type PresetMode = "solid" | "fill" | "outline" | "lines" | "singleOutline";

export interface BranchColor { bg: string; text: string; /** ADR 0118 tint fill for spec-exact presets. */ tint?: string }

export interface BuiltinStylesheet {
  id: string;
  nameVi: string;
  nameEn: string;
  tone: PresetTone;
  colors: CanvasStyleColors;
  defaultShape: TopicShape;
  mode: PresetMode;
  branchColors: BranchColor[];
  /** ADR 0108 §4 locked branch stroke; absent on the ten original presets,
   *  which keep the pre-0108 behaviour (2px, no jitter) via
   *  DEFAULT_BRANCH_STYLE in branch-geometry.ts. */
  branchStyle?: BranchStyle;
  /** ADR 0114: solid oval root paint (bg+text). Absent = legacy root paint. */
  rootSolid?: { bg: string; text: string; border?: string; borderWidth?: number; shadow?: string };
}

const W = "#ffffff";
const BRANCH: BranchColor[] = [
  { bg: "#8c1d18", text: W }, { bg: "#1e40af", text: W }, { bg: "#14532d", text: W },
  { bg: "#5b21b6", text: W }, { bg: "#9a3412", text: W }, { bg: "#115e59", text: W },
  { bg: "#9d174d", text: W }, { bg: "#0c4a6e", text: W },
];
const GREEN_BRANCH: BranchColor[] = [
  { bg: "#14532d", text: W }, { bg: "#166534", text: W }, { bg: "#065f46", text: W },
  { bg: "#3f6212", text: W }, { bg: "#134e4a", text: W }, { bg: "#1a3a2a", text: W },
];
const PURPLE_BRANCH: BranchColor[] = [
  { bg: "#5b21b6", text: W }, { bg: "#6d28d9", text: W }, { bg: "#581c87", text: W },
  { bg: "#4c1d95", text: W }, { bg: "#6b21a8", text: W },
];
const EMBER_BRANCH: BranchColor[] = [
  { bg: "#9a3412", text: W }, { bg: "#7c2d12", text: W }, { bg: "#8c1d18", text: W },
  { bg: "#9d174d", text: W }, { bg: "#713f0a", text: W },
];
// ADR 0107 designer presets: branch colours are the designer hues darkened
// (uniform RGB scale, white text) only as far as the 7:1 gate at level 1
// requires — see ADR 0107 for the before/after table. Meadow/Lantern/Toy/
// Headquarters ship as outline (branch colour = border on nodeBg fill),
// matching the designer preview image: tinted level-1 nodes with saturated
// borders — the brief's colour pairs are accent/tint, and a per-branch tint
// fill is not representable (single nodeBg). Steamboat stays fill (solid
// branch nodes in the image); Royal stays lines. Dark text can never
// pass at level 4 (shadeByLevel darkens ×0.46; even pure black on the
// level-4 shade of pure white is 4.56:1), so white text + darkened bg is
// the minimal-change route the gate allows.
// ADR 0122 (spec-exact Meadow): bg = border/line colour, tint = spec fill.
// Three border hexes are the PO-S8 contrast replacements vs canvas #F1F5E6
// (all >=3:1): #5E9E5A->#558e51 (3.52), #E58F65->#b77251 (3.42),
// #D9A82E->#ae8625 (3.04). Blue #4A90B8 already >=3:1, kept. Text on tint is
// the preset nodeText #26352E (>=7:1 on every tint), never white on bg.
const MEADOW_BRANCH: BranchColor[] = [
  { bg: "#558e51", text: "#26352e", tint: "#ddebd3" },
  { bg: "#4a90b8", text: "#26352e", tint: "#d6e9f2" },
  { bg: "#b77251", text: "#26352e", tint: "#f9e0d2" },
  { bg: "#ae8625", text: "#26352e", tint: "#f7ebc4" },
];
// ADR 0125 spec-exact Lantern: bg=border, tint=spec fill, text=nodeText. Border/fill pairs all pass >=5.6:1 vs canvas; no PO-S8 replacement there.
const LANTERN_BRANCH: BranchColor[] = [
  { bg: "#f5a04a", text: "#f6ebd6", tint: "#3b2616" },
  { bg: "#4fb6ae", text: "#f6ebd6", tint: "#12383a" },
  { bg: "#e86f8b", text: "#f6ebd6", tint: "#4a1f2e" },
  { bg: "#8e86e6", text: "#f6ebd6", tint: "#2a2650" },
];
// ADR 0124 (spec-exact Toy): bg = border colour, tint = spec fill, text =
// preset nodeText. PO-S8 replacements vs canvas #A9D4F5 (all >=3:1, measured):
// #E8392E->#d13329 (3.18), #38B24A->#277d34 (3.30); blue #2F6FD6 (3.07) and
// purple #7B4FC7 (3.55) already pass, kept. Selection #FF5A1F->#b23f16 (3.71).
const TOY_BRANCH: BranchColor[] = [
  { bg: "#d13329", text: "#1b2a5e", tint: "#ffd9d4" },
  { bg: "#2f6fd6", text: "#1b2a5e", tint: "#d3e4fb" },
  { bg: "#277d34", text: "#1b2a5e", tint: "#d2f0d8" },
  { bg: "#7b4fc7", text: "#1b2a5e", tint: "#e6dcf7" },
];
// ADR 0127 spec-exact HQ: bg=border, tint=spec fill, text=nodeText. Leaf border
// spec #4A4690 fails R7 vs canvas (2.15) -> lightened x1.28 to #5e59b8 (3.01).
const HQ_BRANCH: BranchColor[] = [
  { bg: "#ffc83d", text: "#f0ecff", tint: "#3a3010" },
  { bg: "#5c9dff", text: "#f0ecff", tint: "#14284f" },
  { bg: "#f0503a", text: "#f0ecff", tint: "#4a1c16" },
  { bg: "#a56be8", text: "#f0ecff", tint: "#2c1a4f" },
  { bg: "#5cc15a", text: "#f0ecff", tint: "#16381a" },
];
// ADR 0126 spec-exact Royal: bg=border, tint=spec fill, text=preset nodeText. Only R7 fail: leaf border (below).
const ROYAL_BRANCH: BranchColor[] = [
  { bg: "#f28ab2", text: "#fff7e0", tint: "#3d2150" },
  { bg: "#7cc8f2", text: "#fff7e0", tint: "#153a5c" },
  { bg: "#4fc9a0", text: "#fff7e0", tint: "#123d3a" },
  { bg: "#a98bff", text: "#fff7e0", tint: "#2b2260" },
];
// ADR 0128 spec-exact Steamboat: spec fill/text pairs verbatim (yellow keeps
// black text). Red/white 5.02 and brown/white 6.18 pass R7 text >=4.5.
const STEAMBOAT_BRANCH: BranchColor[] = [
  { bg: "#d7261e", text: W }, { bg: "#f2b705", text: "#111111" }, { bg: "#2a4b7c", text: W }, { bg: "#6e5f4a", text: W },
];
/** 10 original presets: seeded asym jitter + subtree width (colours unchanged). */
const ORIGINAL_ASYM: BranchStyle = { wMin: 1.8, wBase: 2, wMax: 2.7, jitter: true };

export const BUILTIN_STYLESHEETS: BuiltinStylesheet[] = [
  { id: "bright-white", nameVi: "Trắng sáng", nameEn: "Bright white", tone: "light", defaultShape: "rounded", mode: "solid", branchColors: [], branchStyle: ORIGINAL_ASYM,
    colors: { bg: "#ffffff", nodeBg: "#ffffff", nodeText: "#111827", line: "#475569", root: "#1f2937", progress: "#475569", hullLine: "#475569", hullFill: "#e5e7eb" } },
  { id: "warm-paper", nameVi: "Giấy ấm", nameEn: "Warm paper", tone: "light", defaultShape: "rounded", mode: "solid", branchColors: [], branchStyle: ORIGINAL_ASYM,
    colors: { bg: "#fff6e8", nodeBg: "#fffdf8", nodeText: "#3d2708", line: "#9a5a12", root: "#8a4d0f", progress: "#9a5a12", hullLine: "#9a5a12", hullFill: "#fbeed3" } },
  { id: "sky-blue", nameVi: "Bầu trời", nameEn: "Sky blue", tone: "light", defaultShape: "pill", mode: "solid", branchColors: [], branchStyle: ORIGINAL_ASYM,
    colors: { bg: "#e8f2f8", nodeBg: "#ffffff", nodeText: "#0f2c44", line: "#1f6391", root: "#1a5276", progress: "#1f6391", hullLine: "#1f6391", hullFill: "#d3e7f2" } },
  { id: "forest", nameVi: "Rừng", nameEn: "Forest", tone: "light", defaultShape: "rect", mode: "fill", branchColors: GREEN_BRANCH, branchStyle: ORIGINAL_ASYM,
    colors: { bg: "#eef5ee", nodeBg: "#ffffff", nodeText: "#1d3a24", line: "#2e6b3e", root: "#1d3a24", progress: "#2e6b3e", hullLine: "#2e6b3e", hullFill: "#dcefe0" } },
  { id: "lavender", nameVi: "Oải hương", nameEn: "Lavender", tone: "light", defaultShape: "rounded", mode: "lines", branchColors: PURPLE_BRANCH, branchStyle: ORIGINAL_ASYM,
    colors: { bg: "#f2eef8", nodeBg: "#ffffff", nodeText: "#2a1a44", line: "#5f439e", root: "#55358a", progress: "#5f439e", hullLine: "#5f439e", hullFill: "#e4dcf3" } },
  { id: "night", nameVi: "Đêm", nameEn: "Night", tone: "dark", defaultShape: "rounded", mode: "solid", branchColors: [], branchStyle: ORIGINAL_ASYM,
    colors: { bg: "#10151c", nodeBg: "#1b2430", nodeText: "#e3edf5", line: "#7fd4b8", root: "#58c4a2", progress: "#58c4a2", hullLine: "#58c4a2", hullFill: "#16302a" } },
  { id: "graphite", nameVi: "Than chì", nameEn: "Graphite", tone: "dark", defaultShape: "rect", mode: "outline", branchColors: BRANCH, branchStyle: ORIGINAL_ASYM,
    colors: { bg: "#14161a", nodeBg: "#22262d", nodeText: "#e2e7ee", line: "#8fa3b8", root: "#6d8299", progress: "#8fa3b8", hullLine: "#8fa3b8", hullFill: "#2e353f" } },
  { id: "deep-teal", nameVi: "Ngọc đậm", nameEn: "Deep teal", tone: "dark", defaultShape: "pill", mode: "solid", branchColors: [], branchStyle: ORIGINAL_ASYM,
    colors: { bg: "#07211f", nodeBg: "#0f3330", nodeText: "#d2f0ea", line: "#3fbfae", root: "#2a9c8c", progress: "#3fbfae", hullLine: "#3fbfae", hullFill: "#123f3a" } },
  { id: "ember", nameVi: "Than lửa", nameEn: "Ember", tone: "dark", defaultShape: "rounded", mode: "lines", branchColors: EMBER_BRANCH, branchStyle: ORIGINAL_ASYM,
    colors: { bg: "#1c0f0a", nodeBg: "#2e1a12", nodeText: "#fbe3d3", line: "#e07a3f", root: "#c55e26", progress: "#e07a3f", hullLine: "#e07a3f", hullFill: "#42261a" } },
  { id: "high-contrast", nameVi: "Tương phản cao", nameEn: "High contrast", tone: "dark", defaultShape: "rect", mode: "singleOutline", branchColors: [], branchStyle: ORIGINAL_ASYM,
    colors: { bg: "#000000", nodeBg: "#000000", nodeText: "#ffffff", line: "#ffffff", root: "#ffffff", progress: "#ffffff", hullLine: "#ffffff", hullFill: "#333333" } },
  // ADR 0107: six designer presets appended; the original ten are unchanged.
  // Field mapping: CanvasStyleColors has no root-fill/root-text, sub-text or
  // selected-colour field, and TopicShape is only rounded|rect|pill — the
  // designer root fill is carried by `root` (the root border/line colour,
  // as in every preset above), sub/selected text use nodeText, and corner
  // radii map to the nearest shape token (see ADR 0107 limitations).
  { id: "meadow-wind", nameVi: "Gió đồng", nameEn: "Meadow wind", tone: "light", defaultShape: "rounded", mode: "outline", branchColors: MEADOW_BRANCH, branchStyle: { wMin: 1.5, wBase: 1.5, wMax: 3.4, jitter: true, labelOnLine: "all", labelMinDepth: 1, taper: true, asym: true, leafPad8: true, subtitleWrap2: true, specExact: true, fillByDepth: { 1: "tint", 2: "tint", 3: "none" }, leafFill: "none", borderWidthByDepth: { 0: 0, 1: 2, 2: 1.5, 3: 1.5 }, radiiByDepth: { 0: [18, 18, 6, 6], 1: [13, 13, 5, 5], 2: [13, 13, 5, 5] }, edgeWidthByDepth: { 2: 2.5, 3: 1.5, 4: 1.5, 5: 1.5, 6: 1.5 }, shelfByDepth: { 1: { thickness: 2, minWidth: 60, pad: 0, horizontal: true }, 2: { thickness: 2.5, minWidth: 8, pad: 8, horizontal: true }, 3: { thickness: 1.5, minWidth: 8, pad: 8, horizontal: true }, 4: { thickness: 1.5, minWidth: 8, pad: 8, horizontal: true }, 5: { thickness: 1.5, minWidth: 8, pad: 8, horizontal: true }, 6: { thickness: 1.5, minWidth: 8, pad: 8, horizontal: true } }, selectionUnderline: true }, rootSolid: { bg: "#2f6b5e", text: "#fffdf2" },
    colors: { bg: "#f1f5e6", nodeBg: "#ffffff", nodeText: "#26352e", line: "#809279", root: "#2f6b5e", progress: "#809279", hullLine: "#2f6b5e", hullFill: "#ddebd3", subColor: "#5b6b61", selectionColor: "#e4572e" } },
  { id: "lantern-night", nameVi: "Đèn lồng đêm", nameEn: "Lantern night", tone: "dark", defaultShape: "rounded", mode: "outline", branchColors: LANTERN_BRANCH, branchStyle: { wMin: 1.5, wBase: 1.5, wMax: 1.5, jitter: true, family: "lantern", dashLeaf: true, asym: true, leafPad8: true, subtitleWrap2: true, specExact: true, fixedLine: true, swagSag: [12, 30], beadDiameter: 6, beadDepths: [1, 2], dashPattern: [3, 3], dashDepthsFrom: 3, rootCaps: { color: "#f8ba7b", width: 20, height: 6, radius: 2 }, leafBorderColor: "#6e6178", fillByDepth: { 1: "tint", 2: "tint" }, leafFill: "nodeBg", leafBorderWidth: 1, borderWidthByDepth: { 0: 0, 1: 1.5, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 }, radiiByDepth: { 0: [14, 14, 14, 14], 1: [10, 10, 10, 10], 2: [10, 10, 10, 10], 3: [8, 8, 8, 8], 4: [8, 8, 8, 8], 5: [8, 8, 8, 8], 6: [8, 8, 8, 8] }, edgeWidthByDepth: { 1: 1.5, 2: 1.5, 3: 1.5, 4: 1.5, 5: 1.5, 6: 1.5 } },
    rootSolid: { bg: "#c8392f", text: "#fff3dc", shadow: "0 0 10px rgba(200,57,47,0.25)" },
    colors: { bg: "#1c1626", nodeBg: "#2a2236", nodeText: "#f6ebd6", line: "#7c6a88", root: "#c8392f", progress: "#7c6a88", hullLine: "#c8392f", hullFill: "#3b2616", subColor: "#bdae98", selectionColor: "#fff6e0", selectionRing: { width: 2, glow: true } } },
  { id: "toy-room", nameVi: "Phòng đồ chơi", nameEn: "Toy room", tone: "light", defaultShape: "pill", mode: "outline", branchColors: TOY_BRANCH, branchStyle: { wMin: 3, wBase: 3, wMax: 4.5, jitter: true, family: "toy", jointColor: "#ffd21f", jointStroke: "#1b2a5e", jointRadiusPrimary: 5, jointRadiusDeep: 4, kneeShare: 0.55, fixedLine: true, leafPad8: true, subtitleWrap2: true, specExact: true, fillByDepth: { 1: "tint", 2: "tint" }, leafFill: "nodeBg", leafBorderWidth: 2, borderWidthByDepth: { 0: 3, 1: 3, 2: 2.5, 3: 2, 4: 2, 5: 2, 6: 2 }, radiiByDepth: { 0: [18, 18, 18, 18] }, edgeWidthByDepth: { 1: 4, 2: 3.5, 3: 3, 4: 3, 5: 3, 6: 3 }, shadowByDepth: { 0: "0 4px 0 #1b2a5e", 1: "0 3px 0 #1b2a5e" }, paddingByDepth: { 1: [10, 18], 2: [10, 18] }, leafPadding: [8, 14] },
    rootSolid: { bg: "#ffd21f", text: "#1b2a5e", border: "#1b2a5e", borderWidth: 3, shadow: "0 4px 0 #1b2a5e" },
    colors: { bg: "#a9d4f5", nodeBg: "#ffffff", nodeText: "#1b2a5e", line: "#1b2a5e", root: "#1b2a5e", progress: "#1b2a5e", hullLine: "#1b2a5e", hullFill: "#d3e4fb", subColor: "#4a5a8a", selectionColor: "#b23f16" } },
  { id: "headquarters", nameVi: "Trụ sở", nameEn: "Headquarters", tone: "dark", defaultShape: "pill", mode: "outline", branchColors: HQ_BRANCH, branchStyle: { wMin: 1.5, wBase: 1.5, wMax: 1.5, jitter: true, family: "headquarters", neutralRootLine: true, orbRoot: true, orbDiameter: 44, orbMaxChars: 12, starDiameter: 5, starColor: "#ede7ff", leafPad8: true, subtitleWrap2: true, specExact: true, fixedLine: false, fillByDepth: { 1: "tint", 2: "tint" }, leafFill: "nodeBg", leafBorderColor: "#5e59b8", leafBorderWidth: 1, borderWidthByDepth: { 0: 0, 1: 1.5, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 }, radiiByDepth: { 0: [999, 999, 999, 999], 1: [999, 999, 999, 999], 2: [999, 999, 999, 999], 3: [999, 999, 999, 999], 4: [999, 999, 999, 999], 5: [999, 999, 999, 999], 6: [999, 999, 999, 999] }, edgeWidthByDepth: { 1: 1.5, 2: 1.5, 3: 1.5, 4: 1.5, 5: 1.5, 6: 1.5 }, glowByDepth: { 1: "branch" } },
    rootSolid: { bg: "#ede7ff", text: "#16143a", shadow: "0 0 12px rgba(165,107,232,0.3)" },
    colors: { bg: "#16143a", nodeBg: "#221f52", nodeText: "#f0ecff", line: "#6f6bb0", root: "#ede7ff", progress: "#6f6bb0", hullLine: "#ffc83d", hullFill: "#3a3010", subColor: "#b4aee0", selectionColor: "#ffffff", selectionRing: { width: 2, glow: true, glowColor: "#a56be8" } } },
  { id: "royal-twilight", nameVi: "Hoàng hôn hoàng gia", nameEn: "Royal twilight", tone: "dark", defaultShape: "rounded", mode: "lines", branchColors: ROYAL_BRANCH, branchStyle: { wMin: 1.2, wBase: 1.2, wMax: 1.2, jitter: true, family: "royal", goldLine: true, fixedLine: true, royalRootTop: true, leafPad8: true, subtitleWrap2: true, specExact: true, curlRadius: 8, diamondSize: 7, diamondColor: "#f2c14e", leafBorderColor: "#5c6bb1", fillByDepth: { 1: "tint", 2: "tint" }, leafFill: "nodeBg", leafBorderWidth: 1, borderWidthByDepth: { 0: 0, 1: 1.5, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 }, radiiByDepth: { 0: [22, 22, 4, 4], 1: [13, 13, 3, 3], 2: [11, 11, 3, 3], 3: [9, 9, 2, 2], 4: [9, 9, 2, 2], 5: [9, 9, 2, 2], 6: [9, 9, 2, 2] }, edgeWidthByDepth: { 1: 1.2, 2: 1.2, 3: 1.2, 4: 1.2, 5: 1.2, 6: 1.2 } },
    rootSolid: { bg: "#f2c14e", text: "#121c4a" },
    colors: { bg: "#121c4a", nodeBg: "#1f2c6b", nodeText: "#fff7e0", line: "#c9a94b", root: "#f2c14e", progress: "#c9a94b", hullLine: "#c9a94b", hullFill: "#3d2150", subColor: "#b8c0e6", selectionColor: "#ffffff", selectionRing: { width: 2, glow: true, glowColor: "#f2c14e" } } },
  { id: "steamboat-ink", nameVi: "Mực tàu", nameEn: "Steamboat ink", tone: "light", defaultShape: "rect", mode: "fill", branchColors: STEAMBOAT_BRANCH, branchStyle: { wMin: 2.5, wBase: 2.5, wMax: 2.5, jitter: true, labelOnLine: "leaf", labelMinDepth: 1, wobble: true, level1Tilt: true, geometricTilt: true, subTitle90: true, hardShadow: true, leafPad8: true, subtitleWrap2: true, specExact: true, fillByDepth: { 1: "solid", 2: "solid" }, leafFill: "none", borderWidthByDepth: { 0: 2.5, 1: 2.5, 2: 2 }, leafBorderWidth: 0, radiiByDepth: { 0: [3, 3, 3, 3], 1: [3, 3, 3, 3], 2: [3, 3, 3, 3] }, edgeWidthByDepth: { 1: 2.5, 2: 2.2, 3: 2, 4: 2, 5: 2, 6: 2 }, shadowByDepth: { 0: "3px 3px 0 #111111", 1: "3px 3px 0 #111111", 2: "2px 2px 0 #111111" }, fixedLine: true, shelfByDepth: { 1: { thickness: 2, minWidth: 8, pad: 16, horizontal: true }, 2: { thickness: 2, minWidth: 8, pad: 16, horizontal: true }, 3: { thickness: 2, minWidth: 8, pad: 16, horizontal: true }, 4: { thickness: 2, minWidth: 8, pad: 16, horizontal: true }, 5: { thickness: 2, minWidth: 8, pad: 16, horizontal: true }, 6: { thickness: 2, minWidth: 8, pad: 16, horizontal: true } } },
    rootSolid: { bg: "#111111", text: "#f4efe1", border: "#111111", borderWidth: 2.5, shadow: "3px 3px 0 #111111" },
    colors: { bg: "#f4efe1", nodeBg: "#f4efe1", nodeText: "#111111", line: "#111111", root: "#111111", progress: "#111111", hullLine: "#111111", hullFill: "#ffffff", subColor: "#4a4a4a", selectionColor: "#ffffff", selectionRing: { width: 2, doubleRing: true, outerColor: "#111111" } } },
];

export const BUILTIN_STYLESHEET_IDS: readonly string[] = BUILTIN_STYLESHEETS.map((s) => s.id);
/** ADR 0121: single source of preset tone — derived from each preset's `tone`. */
export const PRESET_TONE_IDS: Record<PresetTone, readonly string[]> = {
  light: BUILTIN_STYLESHEETS.filter((s) => s.tone === "light").map((s) => s.id),
  dark: BUILTIN_STYLESHEETS.filter((s) => s.tone === "dark").map((s) => s.id),
};
/** Pre-paint init script; tone lists generated from PRESET_TONE_IDS (never hand-listed). */
export const THEME_INIT_SCRIPT: string = buildThemeInitScript(PRESET_TONE_IDS.dark, PRESET_TONE_IDS.light);
export const DEFAULT_PRESET_ID = "bright-white";
export const FIRST_RUN_DARK_PRESET_ID = "night";

/**
 * First-run default preset (no stylesheet choice stored yet): pick a preset
 * whose canvas tone matches the effective theme — a stored explicit
 * light/dark wins, otherwise the OS preference (Theme defaults to System).
 * Returns null when a stylesheet choice is already stored, so returning
 * users keep their independent Theme × Stylesheet combination (ADR 0102 §4)
 * and an OS colour flip never rewrites a saved preset. Pure: callers pass
 * the OS preference in (client mount only, never during SSR render).
 */
export function firstRunPresetId(args: {
  prefersDark: boolean;
  hasStoredStylesheet: boolean;
  storedTheme?: unknown;
}): string | null {
  if (args.hasStoredStylesheet) return null;
  const stored: ThemeMode | null =
    args.storedTheme === null || args.storedTheme === undefined ? null : normalizeThemeMode(args.storedTheme);
  const effective = resolveEffectiveTheme(stored, args.prefersDark);
  return effective === "dark" ? FIRST_RUN_DARK_PRESET_ID : DEFAULT_PRESET_ID;
}

export interface PresetPreviewNode { bg: string; text: string; border: string; labelOnLine?: boolean }
export interface PresetPreview {
  bg: string;
  shape: TopicShape;
  root: PresetPreviewNode;
  branches: PresetPreviewNode[];
}

/**
 * Mini-map preview model for one preset (ADR 0102 §4/§6.1: the preview must
 * paint the preset's own canvas truthfully so nobody is surprised.
 * Pure and data-derived only: canvas bg, root/branch node paint per the
 * preset's mode (fill = branch colour fill, outline/lines = branch-colour
 * border on nodeBg, solid/singleOutline = nodeBg with the preset line),
 * and the preset's default topic shape. Always 3 branch nodes so every
 * preset — solid ones included — previews as a real little map.
 */
export function presetPreview(preset: BuiltinStylesheet): PresetPreview {
  const c = preset.colors;
  const root: PresetPreviewNode = { bg: c.nodeBg, text: c.nodeText, border: c.root };
  const branches: PresetPreviewNode[] = [0, 1, 2].map((i) => {
    const bc = preset.branchColors.length ? preset.branchColors[i % preset.branchColors.length] : null;
    const onLine = !!preset.branchStyle?.labelOnLine;
    if (preset.mode === "fill" && bc) return { bg: bc.bg, text: bc.text, border: bc.bg, ...(onLine ? { labelOnLine: true } : {}) };
    if ((preset.mode === "outline" || preset.mode === "lines") && bc)
      return { bg: c.nodeBg, text: c.nodeText, border: bc.bg, ...(onLine ? { labelOnLine: true } : {}) };
    return { bg: c.nodeBg, text: c.nodeText, border: c.line };
  });
  return { bg: c.bg, shape: effectiveShape({ shape: null }, preset), root, branches };
}

export function builtinStylesheetById(id: unknown): BuiltinStylesheet | null {
  return typeof id === "string" ? BUILTIN_STYLESHEETS.find((s) => s.id === id) ?? null : null;
}
export function isBuiltinStylesheetId(id: unknown): id is string {
  return builtinStylesheetById(id) !== null;
}

function rgb(hex: string): [number, number, number] {
  const n = normalizeHexColor(hex) ?? "#000000";
  return [parseInt(n.slice(1, 3), 16), parseInt(n.slice(3, 5), 16), parseInt(n.slice(5, 7), 16)];
}
/** Relative luminance (WCAG) of a hex colour. */
export function hexLuminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((c) => c / 255);
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
/** Euclidean distance in RGB space (ADR 0102 §3 / Q2, pinned formula). */
export function rgbDistance(a: string, b: string): number {
  const x = rgb(a), y = rgb(b);
  return Math.sqrt((x[0] - y[0]) ** 2 + (x[1] - y[1]) ** 2 + (x[2] - y[2]) ** 2);
}

/**
 * Nearest preset for a legacy canvas background (ADR 0102 §3): first the
 * same light/dark family by background luminance (< 0.25 = dark family),
 * then the smallest Euclidean RGB distance between backgrounds in that
 * family. No threshold fallback — every background maps to some preset.
 */
export function nearestPresetForBg(bg: string): BuiltinStylesheet {
  const tone: PresetTone = hexLuminance(bg) < 0.25 ? "dark" : "light";
  let best = BUILTIN_STYLESHEETS.find((s) => s.tone === tone) ?? BUILTIN_STYLESHEETS[0];
  let bestD = Infinity;
  for (const s of BUILTIN_STYLESHEETS) {
    if (s.tone !== tone) continue;
    const d = rgbDistance(bg, s.colors.bg);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best;
}

/** Background + display name of a legacy selection, for migration only. */
export function legacySelectionInfo(
  selected: string,
  customs: readonly { id: string; name: string; colors: CanvasStyleColors }[],
): { bg: string; name: string } | null {
  if (selected.startsWith("custom:")) {
    const c = customs.find((s) => `custom:${s.id}` === selected);
    return c ? { bg: c.colors.bg, name: c.name } : null;
  }
  if (selected.startsWith("gallery:")) {
    const g = STYLE_GALLERY.find((s) => `gallery:${s.id}` === selected);
    return g ? { bg: g.colors.bg, name: g.nameVi } : null;
  }
  if (selected.startsWith("sheet:")) {
    const s = STYLE_SHEETS.find((x) => `sheet:${x.id}` === selected);
    return s ? { bg: s.colors.bg, name: s.nameVi } : null;
  }
  return null;
}

/** Old built-in stage ids (pre-0102) mapped to their closest preset twin. */
export const LEGACY_STAGE_PRESET: Record<string, string> = {
  mono: "bright-white", sky: "sky-blue", warm: "warm-paper", night: "night",
};


export interface CanvasStylesMigration {
  selected: string;
  /** Display name of the dropped legacy style; null = silent (stage/theme). */
  oldName: string | null;
  /** True when a custom/gallery/sheet selection was downgraded (notice once). */
  legacyDowngrade: boolean;
}

/**
 * One-time migration (ADR 0102 §3 + Q1/Q2):
 * - a current preset id stays;
 * - an old stage id (mono/sky/warm/night) maps to its preset twin silently;
 * - a gallery:/sheet:/custom: selection maps to the nearest preset by
 *   background (see nearestPresetForBg) and flags a one-time notice;
 * - ThemeMode "contrast" is handled by the caller mapping theme->dark plus
 *   preset high-contrast (see useCanvasStyles).
 * Custom styles never survive: callers persist styles: [].
 */
export function migrateCanvasStylesSelection(
  selectedRaw: unknown,
  customs: readonly { id: string; name: string; colors: CanvasStyleColors }[] = [],
  firstRun?: { prefersDark: boolean; storedTheme?: unknown },
): CanvasStylesMigration {
  if (isBuiltinStylesheetId(selectedRaw)) return { selected: selectedRaw, oldName: null, legacyDowngrade: false };
  if (typeof selectedRaw === "string" && LEGACY_STAGE_PRESET[selectedRaw]) {
    return { selected: LEGACY_STAGE_PRESET[selectedRaw], oldName: null, legacyDowngrade: false };
  }
  if (typeof selectedRaw === "string") {
    const info = legacySelectionInfo(selectedRaw, customs);
    if (info) {
      return { selected: nearestPresetForBg(info.bg).id, oldName: info.name, legacyDowngrade: true };
    }
  }
  // Nothing stored at all (first run): tone-match the effective theme.
  if (selectedRaw === null || selectedRaw === undefined) {
    const first = firstRun
      ? firstRunPresetId({ prefersDark: firstRun.prefersDark, hasStoredStylesheet: false, storedTheme: firstRun.storedTheme })
      : null;
    if (first) return { selected: first, oldName: null, legacyDowngrade: false };
  }
  return { selected: DEFAULT_PRESET_ID, oldName: null, legacyDowngrade: false };
}
