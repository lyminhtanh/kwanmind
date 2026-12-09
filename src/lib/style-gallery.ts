// Style gallery (ADR 0039): shipped palette DATA, no feature code. Each entry
// is the same 6-hex shape as a custom style (ADR 0033) plus VI/EN names;
// selecting one stores `gallery:<id>` on this device only — never in the
// File bản đồ, never a slot of the 20 custom styles, never a lazy package
// (ADR 0027 is for code that needs a chunk; ~100 bytes of hex does not).

import type { CanvasStyleColors } from "./canvas-styles.ts";

export interface GalleryStyle {
  id: string;
  nameVi: string;
  nameEn: string;
  colors: CanvasStyleColors;
}

export const STYLE_GALLERY: GalleryStyle[] = [
  { id: "forest", nameVi: "Rừng", nameEn: "Forest", colors: { bg: "#eef5ee", nodeBg: "#ffffff", nodeText: "#1d3a24", line: "#4c8a5a", root: "#2e6b3e", progress: "#4c8a5a", hullLine: "#4c8a5a", hullFill: "#dcefe0" } },
  { id: "ocean", nameVi: "Đại dương", nameEn: "Ocean", colors: { bg: "#e8f2f8", nodeBg: "#ffffff", nodeText: "#12324a", line: "#2f7ca8", root: "#1f6391", progress: "#2f7ca8", hullLine: "#2f7ca8", hullFill: "#d3e7f2" } },
  { id: "lavender", nameVi: "Oải hương", nameEn: "Lavender", colors: { bg: "#f2eef8", nodeBg: "#ffffff", nodeText: "#33244d", line: "#7a63b8", root: "#5f439e", progress: "#7a63b8", hullLine: "#7a63b8", hullFill: "#e4dcf3" } },
  { id: "rose", nameVi: "Hồng", nameEn: "Rose", colors: { bg: "#faeef0", nodeBg: "#ffffff", nodeText: "#4a1f2b", line: "#c04a68", root: "#a52f4e", progress: "#c04a68", hullLine: "#c04a68", hullFill: "#f6d9de" } },
  { id: "sand", nameVi: "Cát", nameEn: "Sand", colors: { bg: "#f7f1e3", nodeBg: "#fffdf6", nodeText: "#453311", line: "#b07f2e", root: "#93661f", progress: "#b07f2e", hullLine: "#b07f2e", hullFill: "#efe0c2" } },
  { id: "slate", nameVi: "Đá phiến", nameEn: "Slate", colors: { bg: "#edf0f3", nodeBg: "#ffffff", nodeText: "#26303a", line: "#5d7080", root: "#42566a", progress: "#5d7080", hullLine: "#5d7080", hullFill: "#dbe2e8" } },
  { id: "midnight", nameVi: "Nửa đêm", nameEn: "Midnight", colors: { bg: "#0d1420", nodeBg: "#182334", nodeText: "#dcebf8", line: "#5aa2d6", root: "#3d83bd", progress: "#5aa2d6", hullLine: "#5aa2d6", hullFill: "#16304a" } },
  { id: "plum", nameVi: "Mận chín", nameEn: "Plum", colors: { bg: "#1a1024", nodeBg: "#281735", nodeText: "#eadcf7", line: "#a678d9", root: "#8a55c4", progress: "#a678d9", hullLine: "#a678d9", hullFill: "#35204a" } },
  { id: "teal-dark", nameVi: "Ngọc đậm", nameEn: "Deep teal", colors: { bg: "#07211f", nodeBg: "#0f3330", nodeText: "#d2f0ea", line: "#3fbfae", root: "#2a9c8c", progress: "#3fbfae", hullLine: "#3fbfae", hullFill: "#123f3a" } },
  { id: "ember", nameVi: "Than lửa", nameEn: "Ember", colors: { bg: "#1c0f0a", nodeBg: "#2e1a12", nodeText: "#fbe3d3", line: "#e07a3f", root: "#c55e26", progress: "#e07a3f", hullLine: "#e07a3f", hullFill: "#42261a" } },
  { id: "graphite", nameVi: "Than chì", nameEn: "Graphite", colors: { bg: "#14161a", nodeBg: "#22262d", nodeText: "#e2e7ee", line: "#8fa3b8", root: "#6d8299", progress: "#8fa3b8", hullLine: "#8fa3b8", hullFill: "#2e353f" } },
  { id: "mint", nameVi: "Bạc hà", nameEn: "Mint", colors: { bg: "#e9f6f0", nodeBg: "#ffffff", nodeText: "#14402f", line: "#3aa981", root: "#278763", progress: "#3aa981", hullLine: "#3aa981", hullFill: "#d2eee1" } },
];

export const GALLERY_STYLE_IDS: readonly string[] = STYLE_GALLERY.map((s) => s.id);

export function galleryStyleById(id: string): GalleryStyle | null {
  return STYLE_GALLERY.find((s) => s.id === id) ?? null;
}

export function isGalleryStyleId(id: unknown): id is string {
  return typeof id === "string" && GALLERY_STYLE_IDS.includes(id);
}
