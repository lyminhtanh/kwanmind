// Export orchestration seam (ADR 0151): one adapter between the studio's
// view snapshot and the pure renderers (export-image / export-pdf).
// Owns option assembly — palette, ADR 0145 clean-mode Đầy đủ pinning,
// showSecond, hulls — media loading inputs, filename slugging and the
// download trigger. Renderers stay pure; studio handlers are intent calls.

import type { MapState } from "./types.ts";
import { effectiveMaxLevel, isCleanMode, FULL_MAX_LEVEL } from "./max-level.ts";
import { DEFAULT_BRANCH_STYLE, type BranchStyle } from "./branch-geometry.ts";
import type { ExportOptions, ExportPalette } from "./export-image.ts";
import type { LayoutMode } from "./layout-mode.ts";
import type { TopicShape } from "./types.ts";
import type { TopicColor } from "./topic-color.ts";
import type { BranchColor, StyleSheetMode } from "./style-sheet.ts";

/** Structural subset of BuiltinStylesheet the export palette needs. */
export interface ExportPresetLike {
  id: string;
  mode: StyleSheetMode;
  colors: Omit<ExportPalette, "rootSolid" | "sheet">;
  rootSolid?: ExportPalette["rootSolid"];
  branchColors: BranchColor[];
  branchStyle?: BranchStyle;
  defaultShape?: TopicShape | null;
}

export interface ExportViewSnapshot {
  state: MapState;
  /** Map display name (active entry name; PNG passes mapTitle). */
  name: string;
  lang: string;
  layout: LayoutMode;
  easyRead: boolean;
  /** Stored depth choice before any clean-mode pinning. */
  storedMaxLevel: number;
  showHulls: boolean;
  preset: ExportPresetLike;
}

export function slugMapName(name: string): string {
  return name.replace(/[^\p{L}\p{N}+-]+/gu, "-").replace(/^-+|-+$/g, "") || "kwanmind-map";
}

/** Download names carry a local YYYYMMDD-HHmm stamp (unchanged behaviour). */
export function stampedFileName(name: string, ext: "json" | "opml", now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`;
  return `${slugMapName(name)}-${stamp}.${ext}`;
}

export function mapPdfFileName(name: string): string { return `${slugMapName(name)}.pdf`; }
export function outlinePdfFileName(name: string): string { return `${slugMapName(name)}-dan-y.pdf`; }
export function imagePngFileName(name: string): string { return `${slugMapName(name)}.png`; }

/** ADR 0102: active built-in preset is the single canvas palette. */
export function getExportPalette(preset: ExportPresetLike): ExportPalette {
  return {
    ...preset.colors,
    rootSolid: preset.rootSolid,
    sheet: { mode: preset.mode, branchColors: preset.branchColors, specExact: preset.branchStyle?.specExact },
  };
}

export interface ResolvedExportOptions {
  maxLevel: number;
  showSecond: boolean;
  showHulls: boolean;
  lang: string;
  layout: LayoutMode;
  title: string;
  palette: ExportPalette;
  presetId: string;
  defaultShape?: TopicShape | null;
  branchStyle: BranchStyle;
}

/** ADR 0145 portable core: clean mode (Easy Read off) pins the cap to Đầy đủ
 *  for every export surface (PNG, PDF, outline PDF). */
export function resolveExportOptions(snap: ExportViewSnapshot): ResolvedExportOptions {
  const maxLevel = snap.easyRead
    ? effectiveMaxLevel(snap.storedMaxLevel, { clean: false })
    : effectiveMaxLevel(snap.storedMaxLevel, { clean: isCleanMode(snap.easyRead) });
  return {
    maxLevel,
    showSecond: !snap.easyRead && maxLevel > 1,
    showHulls: snap.showHulls,
    lang: snap.lang,
    layout: snap.layout,
    title: slugMapName(snap.name),
    palette: getExportPalette(snap.preset),
    presetId: snap.preset.id,
    defaultShape: snap.preset.defaultShape,
    branchStyle: snap.preset.branchStyle ?? DEFAULT_BRANCH_STYLE,
  };
}

export function buildImageExportOptions(snap: ExportViewSnapshot, nodeImages: Record<number, string>): ExportOptions {
  const r = resolveExportOptions(snap);
  return {
    lang: r.lang, maxLevel: r.maxLevel, palette: r.palette, layout: r.layout,
    showHulls: r.showHulls, showSecond: r.showSecond, nodeImages,
    presetId: r.presetId, defaultShape: r.defaultShape, branchStyle: r.branchStyle,
  };
}

export function buildPdfExportOptions(snap: ExportViewSnapshot, nodeImageBytes: Record<number, ArrayBuffer>) {
  const r = resolveExportOptions(snap);
  return {
    lang: r.lang, maxLevel: r.maxLevel, palette: r.palette, title: r.title, layout: r.layout,
    showHulls: r.showHulls, showSecond: r.showSecond, nodeImageBytes,
    presetId: r.presetId, defaultShape: r.defaultShape, branchStyle: r.branchStyle,
  };
}

export interface OutlineExportCallOptions {
  includeDef: boolean;
  includeColor: boolean;
  defLabel?: string;
  hiddenLabel?: string;
  colorLabelOf?: (c: TopicColor) => string;
}

export function buildOutlineExportOptions(snap: ExportViewSnapshot, o: OutlineExportCallOptions) {
  const r = resolveExportOptions(snap);
  return {
    title: r.title, lang: r.lang, maxLevel: r.maxLevel,
    includeDef: o.includeDef, includeColor: o.includeColor,
    defLabel: o.defLabel, hiddenLabel: o.hiddenLabel, colorLabelOf: o.colorLabelOf,
  };
}

/** Browser download trigger (4000ms revoke, as before). */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function runExportPdf(snap: ExportViewSnapshot): Promise<void> {
  const { buildMapPdf } = await import("./export-pdf.ts");
  const { loadImageBytes } = await import("./node-image.ts");
  const bytes = await buildMapPdf(snap.state, buildPdfExportOptions(snap, await loadImageBytes(snap.state)));
  downloadBlob(new Blob([bytes.slice()], { type: "application/pdf" }), mapPdfFileName(snap.name));
}

export async function runExportOutlinePdf(snap: ExportViewSnapshot, o: OutlineExportCallOptions): Promise<void> {
  const { buildOutlinePdf } = await import("./export-pdf.ts");
  const bytes = await buildOutlinePdf(snap.state, buildOutlineExportOptions(snap, o));
  downloadBlob(new Blob([bytes.slice()], { type: "application/pdf" }), outlinePdfFileName(snap.name));
}

export async function runExportPng(snap: ExportViewSnapshot): Promise<void> {
  const { buildMapSvg } = await import("./export-image.ts");
  const { loadImageDataUrls } = await import("./node-image.ts");
  const svg = buildMapSvg(snap.state, buildImageExportOptions(snap, await loadImageDataUrls(snap.state)));
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("svg load failed"));
      img.src = url;
    });
    const scale = 2;
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth * scale;
    canvas.height = img.naturalHeight * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) return;
    downloadBlob(blob, imagePngFileName(snap.name));
  } catch {
    // Rasterizing failed; the JSON export still works.
  } finally {
    URL.revokeObjectURL(url);
  }
}

export { FULL_MAX_LEVEL };
