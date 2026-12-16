// Pure PNG-export image builder: renders the visible map (already laid
// out by the caller) to a standalone SVG string. The component rasterizes
// it through an Image + canvas; everything here is string-in/string-out
// and unit-testable without a browser.

import { childrenOf, getTopic } from "./tree.ts";
import { nodeRole, topicShapeInset, topicShapeRadius, effectiveShape } from "./mindmap.ts";
import { wrapLines, type NodeSize } from "./node-size.ts";
import { topicSize, type LayoutMode } from "./layout-mode.ts";
import { branchHulls, progressOf, visibleTopics } from "./visibility.ts";
import type { MapState, Topic } from "./types.ts";
import { LINK_ICON_PATHS, TOPIC_ICON_PATHS } from "./topic-icon-paths.ts";
import { assignBranchColors, type BranchAssignment, type BranchColor, type StyleSheetMode } from "./style-sheet.ts";
import { connectorGeometry, connectorPath, connectorLineColor, diamondPoints, labelTiltFor, subOnFillColor, starPoints, isLabelOnLine, rootCapsFor, treeDepths, visibleDescendantCounts, DEFAULT_BRANCH_STYLE, resolveDepthPaint, roundedRectPathAsym, type BranchStyle, type CornerRadii } from "./branch-geometry.ts";

export interface ExportPalette {
  bg: string;
  nodeBg: string;
  nodeText: string;
  line: string;
  root: string;
  progress: string;
  /** Branch-hull pair (ADR 0036); optional so older/custom palettes
   *  fall back to `line` (fill drawn at low opacity). */
  hullLine?: string;
  hullFill?: string;
  /** ADR 0118 optional subtitle/selection colours (absent = legacy). */
  subColor?: string;
  selectionColor?: string;
  selectionRing?: { width?: number; glow?: boolean; glowColor?: string; doubleRing?: boolean; outerColor?: string };
  /** ADR 0122: solid root paint (Meadow rootSolid); absent = legacy. */
  rootSolid?: { bg: string; text: string; border?: string; borderWidth?: number; shadow?: string };
  /** Style-sheet branch paint (ADR 0069); absent = one-colour connectors. */
  sheet?: { mode: StyleSheetMode; branchColors: BranchColor[]; specExact?: boolean };
}

/** Per-topic branch assignment for a sheet palette, or null without one. */
export function branchAssignments(state: MapState, palette: ExportPalette): Map<number, BranchAssignment> | null {
  if (!palette.sheet) return null;
  return assignBranchColors(state.nodes, {
    id: "", nameVi: "", nameEn: "", mode: palette.sheet.mode,
    colors: palette, branchColors: palette.sheet.branchColors, specExact: palette.sheet.specExact,
  });
}

/** Node fill/text/stroke for one topic under export palette (ADR 0069 parity). */
export interface NodePaintResult { fill: string; text: string; stroke: string; width: number; radii?: CornerRadii; subColor?: string; selectionColor?: string; selectionRing?: ExportPalette["selectionRing"]; shadow?: string; orb?: boolean }
/** ADR 0124/0128: parse "<dx>px <dy>px 0 <colour>" hard shadow -> {dx,dy,color} or null. */
export function parseHardShadow(s: string | undefined): { dx: number; dy: number; color: string } | null {
  if (!s) return null;
  const m = s.trim().match(/^(-?[\d.]+)(?:px)?\s+(-?[\d.]+)px\s+0\s+(#[0-9a-fA-F]{3,8})$/);
  return m ? { dx: parseFloat(m[1]), dy: parseFloat(m[2]), color: m[3] } : null;
}
/** ADR 0118: legacy paint by default; opts.style depth fields override fill kind / radii / border width when present. PO-S1: no depth scale field exists. */
export function nodePaint(palette: ExportPalette, root: boolean, a: BranchAssignment | undefined, opts?: { style?: BranchStyle; depth?: number; isLeaf?: boolean }): NodePaintResult {
  const base: NodePaintResult = (() => {
    if (root || !a || !palette.sheet) return root && palette.rootSolid ? { fill: palette.rootSolid.bg, text: palette.rootSolid.text, stroke: palette.rootSolid.border ?? palette.rootSolid.bg, width: palette.rootSolid.borderWidth ?? 0, shadow: palette.rootSolid.shadow } : { fill: palette.nodeBg, text: palette.nodeText, stroke: root ? palette.root : palette.line, width: root ? 2.5 : 1.5 };
    switch (palette.sheet.mode) {
      case "fill": return { fill: a.bg, text: a.text, stroke: opts?.style?.fixedLine ? palette.line : a.line, width: 1.5 };
      case "outline": return { fill: palette.nodeBg, text: palette.nodeText, stroke: a.line, width: 2.5 };
      case "lines": return { fill: palette.nodeBg, text: palette.nodeText, stroke: palette.line, width: 1.5 };
      case "slate": return { fill: palette.nodeBg, text: palette.nodeText, stroke: a.line, width: 1.5 };
      case "singleOutline": return { fill: palette.nodeBg, text: palette.nodeText, stroke: palette.line, width: 2.5 };
      case "solid": return { fill: palette.nodeBg, text: palette.nodeText, stroke: palette.line, width: 1.5 };
    }
  })();
  if (palette.subColor) base.subColor = palette.subColor;
  if (palette.selectionColor) base.selectionColor = palette.selectionColor;
  if (palette.selectionRing) base.selectionRing = palette.selectionRing;
  const spec = resolveDepthPaint(opts?.style, opts?.depth ?? (root ? 0 : 1), opts?.isLeaf ?? false);
  if (!root && a && opts?.style?.glowByDepth?.[opts.depth ?? 1] === "branch") {
    const hx = a.bg.replace("#", "");
    if (/^[0-9a-fA-F]{6}$/.test(hx)) base.shadow = `0 0 12px rgba(${parseInt(hx.slice(0,2),16)},${parseInt(hx.slice(2,4),16)},${parseInt(hx.slice(4,6),16)},0.3)`;
  }
  if (spec.shadow && !base.shadow) base.shadow = spec.shadow;
  if (spec.borderWidth !== undefined) base.width = spec.borderWidth;
  if (spec.borderColor) base.stroke = spec.borderColor;
  if (spec.radii) base.radii = spec.radii;
  if (spec.kind && a) {
    if (spec.kind === "tint") { base.fill = a.tint ?? a.bg; base.text = palette.nodeText; base.stroke = a.bg; }
    else if (spec.kind === "solid") { base.fill = a.bg; base.text = a.text; }
    else if (spec.kind === "nodeBg") { base.fill = palette.nodeBg; base.text = palette.nodeText; }
    // "none" handled by caller's onLine/boxed logic; paint unchanged here.
  }
  if (opts?.style?.subTitle90 && !root) base.subColor = subOnFillColor(base.text, base.fill);
  if (opts?.style?.subTitle90 && root && palette.rootSolid) base.subColor = subOnFillColor(palette.rootSolid.text, palette.rootSolid.bg);
  return base;
}

/** Connector stroke for a child topic (ADR 0069): branch line, else palette line.
 *  ADR 0108 gap: HQ depth-1 uses the preset neutral line (palette.line) via
 *  the shared connectorLineColor path. */
export function connectorStroke(palette: ExportPalette, a: BranchAssignment | undefined, depth?: number, style?: BranchStyle): string {
  if (!a || !palette.sheet || palette.sheet.mode === "slate") return palette.line;
  return style ? connectorLineColor(style, depth, a.line, palette.line) : a.line;
}

/** Fixed stage palettes from globals.css (Mono comes from CSS variables). */
export const STAGE_EXPORT_PALETTES: Record<"sky" | "warm" | "night", ExportPalette> = {
  sky: { bg: "#f3f8fd", nodeBg: "#ffffff", nodeText: "#17324d", line: "#4a90d9", root: "#2f6fb5", progress: "#4a90d9", hullLine: "#4a90d9", hullFill: "#dceafa" },
  warm: { bg: "#fff6e8", nodeBg: "#fffdf8", nodeText: "#4a2f12", line: "#c97622", root: "#c9701c", progress: "#c97622", hullLine: "#c97622", hullFill: "#fbeed3" },
  night: { bg: "#10151c", nodeBg: "#1b2430", nodeText: "#e3edf5", line: "#58c4a2", root: "#2c8f77", progress: "#58c4a2", hullLine: "#58c4a2", hullFill: "#16302a" },
};

export interface ExportOptions {
  lang: string;
  maxLevel: number;
  palette: ExportPalette;
  /** Arrangement being viewed (PO-CV3): node boxes use the same pure
   *  sizing as the screen in that mode. Defaults to "free". */
  layout?: LayoutMode;
  /** Whether the second-language line is shown; defaults to maxLevel > 1. */
  showSecond?: boolean;
  /** Draw derived branch hulls (ADR 0036); only auto/topdown honour it.
   *  The caller passes the on-screen toggle state at export time. */
  showHulls?: boolean;
  /** topicId -> data URL of the resized node image (ADR 0038). */
  nodeImages?: Record<number, string>;
  /** ADR 0108 lat A: active preset id + locked branch stroke, so PNG/PDF
   *  jitter/width match the screen. Absent = DEFAULT_BRANCH_STYLE (2px). */
  presetId?: string;
  branchStyle?: BranchStyle;
  /** ADR 0110: active preset's defaultShape for topics with shape null. */
  defaultShape?: import("./types.ts").TopicShape | null;
}

/** Pure per-node sizes for an export, identical to the on-screen sizes
 *  for the arrangement in `opts.layout` (PO-CV6 parity). */
export function exportNodeSizes(
  state: MapState,
  opts: ExportOptions | { lang: string; maxLevel: number; layout?: LayoutMode; showSecond?: boolean },
): Map<number, NodeSize> {
  const secondLang = state.langs.includes(opts.lang)
    ? state.langs.find((c) => c !== opts.lang) ?? null
    : null;
  const sizes = new Map<number, NodeSize>();
  for (const n of visibleTopics(state, opts.maxLevel)) {
    sizes.set(
      n.id,
      topicSize(n, opts.layout ?? "free", {
        primaryLang: opts.lang,
        secondLang,
        parentIsRoot: getTopic(state, n.parent)?.parent === 0,
        showSecond: opts.showSecond ?? opts.maxLevel > 1,
        leafPad: "branchStyle" in opts ? opts.branchStyle?.leafPad8 : undefined,
        orbDiameter: "branchStyle" in opts ? opts.branchStyle?.orbDiameter : undefined,
        orbMaxChars: "branchStyle" in opts ? opts.branchStyle?.orbMaxChars : undefined,
        subtitleWrap2: "branchStyle" in opts ? opts.branchStyle?.subtitleWrap2 : undefined,
        isLeaf: childrenOf(state, n.id).length === 0,
      }),
    );
  }
  return sizes;
}

const PAD = 24;

function escXml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/** Grapheme clusters of `text`: Intl.Segmenter when available, else code
 *  points (Array.from never splits a surrogate pair, but may split a
 *  combining sequence or ZWJ emoji). Intl.Segmenter keeps emoji, flags,
 *  ZWJ sequences and base+combining-mark letters (Vietnamese) whole. */
function graphemeClusters(text: string): string[] {
  const SegmenterCtor = (
    Intl as { Segmenter?: new (locale?: string, options?: { granularity: string }) => { segment(input: string): Iterable<{ segment: string }> } }
  ).Segmenter;
  if (typeof SegmenterCtor === "function") {
    return Array.from(new SegmenterCtor(undefined, { granularity: "grapheme" }).segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

/** One-line label: truncate with an ellipsis past `max` characters.
 *  `max` counts grapheme clusters (not UTF-16 units), so an emoji or a
 *  decomposed letter at the boundary is kept whole or dropped whole,
 *  never split. ASCII behaviour is unchanged: at most `max` chars out,
 *  trailing space before the ellipsis trimmed. */
export function truncateLabel(text: string, max = 26): string {
  const clusters = graphemeClusters(text);
  if (clusters.length <= max) return text;
  return `${clusters.slice(0, Math.max(0, max - 1)).join("").trimEnd()}…`;
}

/** ADR 0119: subtitle lines for export renderers. Legacy = the single
 *  truncated line. Wrap2 (auto-like layouts only) = wrapLines capped at 2
 *  lines at the subtitle measure (availChars + 8); past line 2 the wrap
 *  ends line 2 with an ellipsis — the >60-char spirit of spec C15/R6. */
export function subtitleExportLines(text: string, availChars: number, wrap2: boolean): string[] {
  if (!wrap2) return [truncateLabel(text, Math.max(8, availChars + 8))];
  return wrapLines(text, Math.max(8, availChars + 8), 2);
}

function fmt(n: number): string {
  return String(Math.round(n * 10) / 10);
}

export function buildMapSvg(state: MapState, opts: ExportOptions): string {
  const { maxLevel, palette } = opts;
  const visible = visibleTopics(state, maxLevel);
  const visibleIds = new Set(visible.map((n) => n.id));
  const sizes = exportNodeSizes(state, opts);
  const sizeOf = (n: Topic): NodeSize =>
    sizes.get(n.id) ?? { width: 200, height: 38, lines: 1, subLines: 0 };

  const hulls = opts.showHulls ? branchHulls(state, maxLevel, opts.layout ?? "free", sizeOf) : [];
  // Hull padding sits inside the exported bounds (ADR 0036).
  let minX = 0;
  let minY = 0;
  let maxX = 0;
  let maxY = 0;
  for (const n of visible) {
    const s = sizeOf(n);
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + s.width);
    maxY = Math.max(maxY, n.y + s.height);
  }
  for (const h of hulls) {
    minX = Math.min(minX, h.x);
    minY = Math.min(minY, h.y);
    maxX = Math.max(maxX, h.x + h.width);
    maxY = Math.max(maxY, h.y + h.height);
  }
  const W = Math.max(320, maxX - minX + PAD * 2);
  const H = Math.max(240, maxY - minY + PAD * 2);
  const X = (x: number) => x - minX + PAD;
  const Y = (y: number) => y - minY + PAD;

  const assigns = branchAssignments(state, palette);
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(W)}" height="${fmt(H)}" viewBox="0 0 ${fmt(W)} ${fmt(H)}" font-family="Inter, system-ui, sans-serif">`,
    `<rect width="100%" height="100%" fill="${palette.bg}"/>`,
  ];

  for (const h of hulls) {
    parts.push(
      `<rect class="km-hull" data-branch-id="${h.branchId}" x="${fmt(X(h.x))}" y="${fmt(Y(h.y))}" width="${fmt(h.width)}" height="${fmt(h.height)}" rx="18" fill="${palette.hullFill ?? palette.line}" fill-opacity="${palette.hullFill ? 1 : 0.12}" stroke="${palette.hullLine ?? palette.line}" stroke-width="1.5" stroke-dasharray="6 4"/>`,
    );
  }

  const descCounts = visibleDescendantCounts(visible);
  const branchStyle = opts.branchStyle ?? DEFAULT_BRANCH_STYLE;
  const depths = treeDepths(visible);
  const onLineIds = new Set(
    visible.filter((n) => isLabelOnLine(branchStyle, n, depths.get(n.id) ?? 0, childrenOf(state, n.id).length === 0)).map((n) => n.id),
  );
  for (const n of visible) {
    const parent = getTopic(state, n.parent);
    if (!parent || !visibleIds.has(parent.id)) continue;
    const ps = sizeOf(parent);
    const ns = sizeOf(n);
    const g = connectorGeometry({
      parent: { x: X(parent.x), y: Y(parent.y), width: ps.width, height: ps.height },
      child: { x: X(n.x), y: Y(n.y), width: ns.width, height: ns.height },
      mode: opts.layout ?? "free",
      childId: n.id,
      descendantCount: descCounts.get(n.id) ?? 0,
      style: branchStyle,
      presetId: opts.presetId ?? "",
      labelOnLine: onLineIds.has(n.id),
      isLeaf: childrenOf(state, n.id).length === 0,
      childDepth: depths.get(n.id) ?? 0,
    });
    if (g.taper) parts.push(`<path d="${g.taper.d}" fill="${connectorStroke(palette, assigns?.get(n.id), depths.get(n.id) ?? 0, branchStyle)}" stroke="none" opacity="0.7"/>`);
    else parts.push(
      `<path d="${connectorPath(g)}" fill="none" stroke="${connectorStroke(palette, assigns?.get(n.id), depths.get(n.id) ?? 0, branchStyle)}" stroke-width="${fmt(g.shelf?.thickness ?? g.width)}" opacity="0.7"${g.dash ? ` stroke-dasharray="3 3"` : ""}/>`,
    );
    for (const j of g.joints ?? []) parts.push(`<circle cx="${fmt(j.x)}" cy="${fmt(j.y)}" r="${fmt(g.jointR ?? Math.max(3.5, g.width * 1.7))}" fill="${g.jointColor ?? connectorStroke(palette, assigns?.get(n.id), depths.get(n.id) ?? 0, branchStyle)}"${g.jointStroke ? ` stroke="${g.jointStroke}" stroke-width="2"` : ""} opacity="0.85"/>`);
    if (g.ornament?.kind === "star") parts.push(`<polygon points="${starPoints(g.ornament.at, g.ornament.r).map((q)=>`${fmt(q.x)},${fmt(q.y)}`).join(" ")}" fill="${branchStyle?.starColor ?? connectorStroke(palette, assigns?.get(n.id), depths.get(n.id) ?? 0, branchStyle)}"/>`);
    else if (g.ornament?.kind === "diamond") parts.push(`<polygon points="${diamondPoints(g.ornament.at, g.ornament.r).map((q)=>`${fmt(q.x)},${fmt(q.y)}`).join(" ")}" fill="${branchStyle?.diamondColor ?? connectorStroke(palette, assigns?.get(n.id), depths.get(n.id) ?? 0, branchStyle)}"/>`);
    else if (g.ornament) parts.push(`<circle cx="${fmt(g.ornament.at.x)}" cy="${fmt(g.ornament.at.y)}" r="${fmt(g.ornament.r)}" fill="${connectorStroke(palette, assigns?.get(n.id), depths.get(n.id) ?? 0, branchStyle)}" opacity="0.85"/>`);
    if (g.shelf) parts.push(`<line x1="${fmt(g.shelf.x1)}" y1="${fmt(g.shelf.y1)}" x2="${fmt(g.shelf.x2)}" y2="${fmt(g.shelf.y2)}" stroke="${connectorStroke(palette, assigns?.get(n.id), depths.get(n.id) ?? 0, branchStyle)}" stroke-width="${fmt(g.shelf?.thickness ?? g.width)}" stroke-linecap="round"/>`);
  }

  for (const link of state.links) {
    const a = getTopic(state, link.from);
    const b = getTopic(state, link.to);
    if (!a || !b || !visibleIds.has(a.id) || !visibleIds.has(b.id)) continue;
    const as = sizeOf(a);
    const bs = sizeOf(b);
    const ax = X(a.x + as.width / 2);
    const ay = Y(a.y + as.height);
    const bx = X(b.x + bs.width / 2);
    const by = Y(b.y + bs.height);
    const qy = Y(Math.max(a.y + as.height, b.y + bs.height) + 57);
    parts.push(
      `<path d="M${fmt(ax)} ${fmt(ay)}Q${fmt((ax + bx) / 2)} ${fmt(qy)} ${fmt(bx)} ${fmt(by)}" fill="none" stroke="${palette.root}" stroke-width="2" stroke-dasharray="5 4" opacity="1"/>`,
    );
  }

  for (const n of visible) {
    parts.push(nodeSvg(state, n, opts, X, Y, sizeOf(n), onLineIds.has(n.id), labelTiltFor(branchStyle, opts.presetId ?? "", n, depths.get(n.id) ?? 0), depths.get(n.id) ?? 0));
  }

  parts.push("</svg>");
  return parts.join("");
}

function nodeSvg(
  state: MapState,
  n: Topic,
  opts: ExportOptions,
  X: (x: number) => number,
  Y: (y: number) => number,
  size: NodeSize,
  onLine = false,
  tiltDeg = 0,
  depth = 0,
): string {
  const { lang, maxLevel, palette } = opts;
  const x = X(n.x);
  const y = Y(n.y);
  const role = nodeRole(n, state);
  const root = role === "root";
  const paint0 = nodePaint(palette, root, palette.sheet ? assignBranchColors(state.nodes, { id: "", nameVi: "", nameEn: "", mode: palette.sheet.mode, colors: palette, branchColors: palette.sheet.branchColors, specExact: palette.sheet.specExact }).get(n.id) : undefined, { style: opts.branchStyle, depth, isLeaf: childrenOf(state, n.id).length === 0 });
  // Lat B: on-the-line text sits on the canvas — paint against palette.bg
  // (nodeText), never the boxed fill (fill mode would put white on canvas).
  const paint = onLine ? { ...paint0, text: palette.nodeText } : paint0;
  const primary = n.text[lang] ?? Object.values(n.text)[0] ?? "";
  const otherLang = state.langs.find((c) => c !== lang && n.text[c]);
  const autoLike = opts.layout === "auto" || opts.layout === "topdown" || opts.layout === "balanced" || opts.layout === "radial";
  const showSub = !!otherLang && (autoLike ? size.subLines > 0 : true);
  const hasCheckbox = n.done !== null;
  const effShape = effectiveShape(n, opts.defaultShape);
  const textX = x + 12 + topicShapeInset(effShape) + (hasCheckbox ? 20 : 0) + (n.icon ? 22 : 0) + (n.url ? 22 : 0);
  const progress = progressOf(state, n.id, maxLevel);
  const hasKids = childrenOf(state, n.id).length > 0;
  const availChars = Math.max(
    8,
    Math.floor((size.width - (textX - x) - 12 - topicShapeInset(effShape) - (hasKids ? 18 : 0)) / 7),
  );
  const primaryLines = wrapLines(primary, availChars, autoLike ? 3 : 1);
  const subWrap2 = autoLike && !!opts.branchStyle?.subtitleWrap2;
  const subLinesArr = showSub && otherLang ? subtitleExportLines(n.text[otherLang], availChars, subWrap2) : [];
  const blockH = primaryLines.length * 18 + subLinesArr.length * 14;
  const imgH = size.imageHeight ?? 0;
  const blockTop = y + imgH + Math.max(4, (size.height - imgH - blockH) / 2);

  let svg = "";
  if (!onLine) {
    const sh = parseHardShadow(paint.shadow);
    if (sh) svg += paint.radii
      ? `<path d="${roundedRectPathAsym(x + sh.dx, y + sh.dy, size.width, size.height, paint.radii)}" fill="${sh.color}" stroke="none"/>`
      : `<rect x="${fmt(x + sh.dx)}" y="${fmt(y + sh.dy)}" width="${fmt(size.width)}" height="${fmt(size.height)}" rx="${fmt(topicShapeRadius(size.width, size.height, effShape))}" fill="${sh.color}" stroke="none"/>`;
    svg = paint.radii
      ? `<path d="${roundedRectPathAsym(x, y, size.width, size.height, paint.radii)}" fill="${paint.fill}" stroke="${paint.stroke}" stroke-width="${paint.width}"/>`
      : `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(size.width)}" height="${fmt(size.height)}" rx="${fmt(topicShapeRadius(size.width, size.height, effShape))}" fill="${paint.fill}" stroke="${paint.stroke}" stroke-width="${paint.width}"/>`;
  }

  const glowM = !onLine ? /^0\s+0\s+([\d.]+)px\s+(rgba?\([^)]+\)|#[0-9a-fA-F]{3,8})$/.exec(paint.shadow ?? "") : null;
  if (glowM) {
    const blur = parseFloat(glowM[1]) / 2;
    svg = `<defs><filter id="kmglow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="${fmt(blur)}"/></filter></defs>` +
      (paint.radii ? `<path d="${roundedRectPathAsym(x, y, size.width, size.height, paint.radii)}" fill="${glowM[2]}" filter="url(#kmglow)"/>` : `<rect x="${fmt(x)}" y="${fmt(y)}" width="${fmt(size.width)}" height="${fmt(size.height)}" rx="${fmt(topicShapeRadius(size.width, size.height, effShape))}" fill="${glowM[2]}" filter="url(#kmglow)"/>`) + svg;
  }
  if (root && opts.branchStyle?.orbRoot && opts.branchStyle.orbDiameter && size.width === opts.branchStyle.orbDiameter && size.height === opts.branchStyle.orbDiameter) {
    svg += `<circle cx="${fmt(x + size.width/2)}" cy="${fmt(y + size.height/2)}" r="${fmt(size.width/2 - 6)}" fill="none" stroke="rgba(165,107,232,0.6)" stroke-width="1.5"/>`;
  }
  if (root && opts.branchStyle?.rootCaps) {
    for (const cap of rootCapsFor({ x, y, width: size.width, height: size.height }, opts.branchStyle.rootCaps))
      svg += `<rect x="${fmt(cap.x)}" y="${fmt(cap.y)}" width="${fmt(cap.width)}" height="${fmt(cap.height)}" rx="${fmt(opts.branchStyle.rootCaps.radius)}" fill="${opts.branchStyle.rootCaps.color}"/>`;
  }
  const imgUrl = opts.nodeImages?.[n.id];
  if (imgUrl && imgH > 0) {
    svg += `<image href="${imgUrl}" x="${fmt(x)}" y="${fmt(y)}" width="${fmt(size.width)}" height="${fmt(imgH)}" preserveAspectRatio="xMidYMid slice"/>`;
  }
  if (hasCheckbox) {
    svg += `<rect x="${fmt(x + 10)}" y="${fmt(y + 12)}" width="14" height="14" rx="3" fill="none" stroke="${palette.line}" stroke-width="1.5"/>`;
    if (n.done) {
      svg += `<polyline points="${fmt(x + 13)},${fmt(y + 19)} ${fmt(x + 17)},${fmt(y + 23)} ${fmt(x + 22)},${fmt(y + 14)}" fill="none" stroke="${palette.root}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  }

  if (n.icon) {
    const iconX = x + 12 + (hasCheckbox ? 20 : 0);
    const iconY = y + (size.height - 16) / 2;
    const segs = TOPIC_ICON_PATHS[n.icon]
      .map((seg) =>
        seg.filled
          ? `<path d="${seg.d}" fill="${paint.text}" stroke="none"/>`
          : `<path d="${seg.d}"/>`,
      )
      .join("");
    svg += `<g transform="translate(${fmt(iconX)} ${fmt(iconY)}) scale(0.6667)" fill="none" stroke="${paint.text}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">${segs}</g>`;
  }
  if (n.url) {
    const linkX = x + 12 + (hasCheckbox ? 20 : 0) + (n.icon ? 22 : 0);
    const iconY = y + (size.height - 16) / 2;
    const segs = LINK_ICON_PATHS.map((seg) => `<path d="${seg.d}"/>`).join("");
    svg += `<g transform="translate(${fmt(linkX)} ${fmt(iconY)}) scale(0.6667)" fill="none" stroke="${paint.text}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">${segs}</g>`;
  }
  const tiltAttr = ""; // ADR 0128: whole-node geometric tilt wraps svg below; no per-text rotate.
  primaryLines.forEach((line, i) => {
    svg += `<text${tiltAttr} x="${fmt(textX)}" y="${fmt(blockTop + 13 + i * 18)}" font-size="${role !== "leaf" ? 14 : 12}" data-role="${role}" fill="${paint.text}">${escXml(line)}</text>`;
  });
  subLinesArr.forEach((line, i) => {
    svg += paint.subColor
      ? `<text x="${fmt(textX)}" y="${fmt(blockTop + primaryLines.length * 18 + 11 + i * 14)}" font-size="11" fill="${paint.subColor}">${escXml(line)}</text>`
      : `<text x="${fmt(textX)}" y="${fmt(blockTop + primaryLines.length * 18 + 11 + i * 14)}" font-size="11" fill="${paint.text}" opacity="0.7">${escXml(line)}</text>`;
  });

  if (hasKids) {
    svg += `<circle cx="${fmt(x + size.width - 11)}" cy="${fmt(y + size.height / 2)}" r="7" fill="none" stroke="${paint.text}" stroke-width="1" opacity="0.7"/>`;
    svg += `<text x="${fmt(x + size.width - 11)}" y="${fmt(y + size.height / 2 + 3.5)}" font-size="10" fill="${paint.text}" text-anchor="middle">${n.collapsed ? "+" : "−"}</text>`;
  }

  if (progress !== null) {
    svg += `<rect x="${fmt(x + 12)}" y="${fmt(y + size.height - 6)}" width="${fmt(progress * (size.width - 24))}" height="3.5" rx="2" fill="${palette.progress}"/>`;
  }

  // ADR 0128: rotate WHOLE node (frame+shadow+icons+all text) about centre.
  if (tiltDeg) svg = `<g transform="rotate(${fmt(tiltDeg)} ${fmt(x + size.width / 2)} ${fmt(y + size.height / 2)})">${svg}</g>`;
  return svg;
}
