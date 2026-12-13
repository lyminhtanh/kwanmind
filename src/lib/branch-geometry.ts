// Shared branch geometry (ADR 0108 §3–§5 lát A): one pure module computes
// connector anchors, cubic control points, stroke width and jitter for the
// screen, PNG and PDF alike — preview = export by construction. Endpoints
// are the layout anchors; jitter only moves control points, so layout
// positions (autoLayoutOne slotting) never change.

export interface Pt { x: number; y: number }
export interface Rect { x: number; y: number; width: number; height: number }

/** Locked per-preset branch stroke (ADR 0108 §4), never stored in the map file. */
export interface BranchStyle {
  /** Minimum stroke width. */
  wMin: number;
  /** Base width at n=0 (no visible descendants). */
  wBase: number;
  /** Maximum stroke width (must not exceed the preset's node border). */
  wMax: number;
  /** Whether the per-edge jitter (§3) applies. */
  jitter: boolean;
  /** ADR 0108 §2 lat B: label-on-the-line variant, derived from the preset
   *  only — never stored on a Topic / map file (ADR 0102). Absent = boxed. */
  labelOnLine?: "all" | "leaf";
  /** Minimum tree depth (root = 0) for the variant; Meadow keeps root and
   *  level-1 branches boxed, so it locks 2 there. */
  labelMinDepth?: number;
  /** ADR 0108 §5 lat C family (locked per preset). Absent = cubic (lat A/B). */
  family?: "lantern" | "toy" | "headquarters" | "royal";
  /** Lantern only: leaf branches render dotted. */
  dashLeaf?: boolean;
  /** ADR 0109: Meadow filled brush taper (root->depth 1 only). Locked per preset. */
  taper?: boolean;
  /** ADR 0108 lat D1: Steamboat ink wobble — two alternating quadratic
   *  segments (~2px marker) offset perpendicular to the cubic by the
   *  seeded jitter; endpoints fixed. Steamboat only. */
  wobble?: boolean;
  /** Steamboat only (ADR 0108 gap): level-1 tag tilted slightly, seeded. */
  level1Tilt?: boolean;
  /** Headquarters only (ADR 0108 gap): depth-1 connector uses the preset's
   *  neutral line colour instead of the branch colour. */
  neutralRootLine?: boolean;
  /** Toy only: gold ball-joint fill at the knee (mockup), preset-locked. */
  jointColor?: string;
  /** ADR 0124 Toy spec-exact: ball-joint stroke + radii (primary/deep) + knee share. */
  jointStroke?: string;
  jointRadiusPrimary?: number;
  jointRadiusDeep?: number;
  kneeShare?: number;
  /** ADR 0124 Toy: connectors fixed to the preset neutral line colour (palette.line). */
  fixedLine?: boolean;
  /** ADR 0124 Toy: leaf border width override (2px) at any depth. */
  leafBorderWidth?: number;
  /** ADR 0124 Toy: hard offset shadow CSS by depth (screen); export parses dy+colour. */
  shadowByDepth?: Partial<Record<number, string>>;
  /** ADR 0124 Toy: screen padding [py,px] by depth; leafPadding overrides for leaves. Export keeps its 12px inset (rect sizes unchanged) — documented delta. */
  paddingByDepth?: Partial<Record<number, readonly [number, number]>>;
  leafPadding?: readonly [number, number];
  /** Headquarters only (ADR 0115): root renders as a glowing orb. */
  orbRoot?: boolean;
  /** ADR 0114: amplify seeded control-point jitter so asymmetry is visible by eye. Endpoints/layout untouched. */
  asym?: boolean;
  /** Royal only: every connector uses the preset gold line colour. */
  goldLine?: boolean;
  /** Royal only: big top root radius (CSS in mindmap-studio). */
  royalRootTop?: boolean;
  /** Steamboat only: hard offset ink shadow, no blur. */
  hardShadow?: boolean;
  /** Asym presets: leaf nodes get +8px width where the renderer sizes by label. */
  leafPad8?: boolean;
  /** ADR 0119: second-language subtitle wraps to at most 2 lines (ellipsis
   *  on line 2 when it exceeds them). Preset-locked, designer presets only;
   *  absent = the original single-line subtitle, height unchanged. */
  subtitleWrap2?: boolean;
  // ---- ADR 0118 PR-0 foundation (all optional; absent = exact legacy paint) ----
  /** Spec-exact preset: shadeByLevel must NOT be applied implicitly (legacy presets only). */
  specExact?: boolean;
  /** Fill kind by tree depth (root=0). "tint" = branch tint colour, "solid" = branch bg, "nodeBg" = palette nodeBg, "none" = label-on-line (no box; only where renderer already omits box). */
  fillByDepth?: Partial<Record<number, DepthFillKind>>;
  /** Leaf fill kind override (any depth). */
  leafFill?: DepthFillKind;
  /** Asymmetric corner radii [TL,TR,BR,BL] by depth. */
  radiiByDepth?: Partial<Record<number, CornerRadii>>;
  /** Border width by depth. Depth 2 = depth1 - 0.5 in the new presets (PO-S1: no 90% scale). */
  borderWidthByDepth?: Partial<Record<number, number>>;
  /** Data-only tilt (deg) for Steamboat geometric tilt; renderers in PR-0 do not rotate boxes by this field alone. */
  tiltDeg?: number;
  /** ADR 0122 Meadow: fixed edge width by depth (d2=2.5 secondary, d3+=1.5 tertiary); absent = descendant-count width. */
  edgeWidthByDepth?: Partial<Record<number, number>>;
  /** ADR 0122 Meadow: shelf/underline spec by depth (horizontal, label-width based). */
  shelfByDepth?: Partial<Record<number, { thickness: number; minWidth: number; pad: number; horizontal?: boolean }>>;
  /** ADR 0122 Meadow: selection is a 3px underline (not an outline ring). */
  selectionUnderline?: boolean;
  /** ADR 0128 Steamboat: geometric whole-node tilt (root + d1/d2 boxed), cycle deg. */
  geometricTilt?: boolean;
  /** ADR 0128 Steamboat: subtitle on solid fill = title@90% composite (fallback title@100% if <4.5). */
  subTitle90?: boolean;
  /** ADR 0125 Lantern: absolute swag sag range (px, seeded by node id) below the chord. */
  swagSag?: readonly [number, number];
  beadDiameter?: number;
  beadDepths?: readonly number[];
  dashPattern?: readonly [number, number];
  dashDepthsFrom?: number;
  rootCaps?: { color: string; width: number; height: number; radius: number };
  leafBorderColor?: string;
  /** ADR 0127 HQ: conditional orb size + max displayed-title chars for circle. */
  orbDiameter?: number;
  orbMaxChars?: number;
  /** ADR 0127 HQ: locked star diameter (px) + fill; primary only, exact midpoint. */
  starDiameter?: number;
  starColor?: string;
  /** ADR 0127 HQ: d1 tint glow colour source ("branch" = branch bg at 30%). */
  glowByDepth?: Partial<Record<number, string>>;
  /** ADR 0126 Royal: locked ornament sizes (px). */
  curlRadius?: number;
  diamondSize?: number;
  diamondColor?: string;
}

export type DepthFillKind = "tint" | "solid" | "nodeBg" | "none";
/** Corner radii in CSS order [top-left, top-right, bottom-right, bottom-left]. */
export type CornerRadii = readonly [number, number, number, number];

export interface ResolvedDepthPaint {
  kind?: DepthFillKind;
  radii?: CornerRadii;
  borderWidth?: number;
  borderColor?: string;
  shadow?: string;
  padding?: readonly [number, number];
}

/** Pure (preset style, depth, isLeaf) -> paint spec. Absent fields = legacy behaviour. Shape decisions are pure functions of (presetId, topicId, depth, rect) per PO-S2; depth itself is preset-locked here. */
export function resolveDepthPaint(style: BranchStyle | undefined, depth: number, isLeaf: boolean): ResolvedDepthPaint {
  if (!style) return {};
  const kind = isLeaf && style.leafFill !== undefined ? style.leafFill : style.fillByDepth?.[depth];
  const radii = style.radiiByDepth?.[depth];
  const borderWidth = isLeaf && style.leafBorderWidth !== undefined ? style.leafBorderWidth : style.borderWidthByDepth?.[depth];
  const out: ResolvedDepthPaint = {};
  if (isLeaf && style.leafBorderColor) out.borderColor = style.leafBorderColor;
  if (kind !== undefined) out.kind = kind;
  if (radii !== undefined) out.radii = radii;
  if (borderWidth !== undefined) out.borderWidth = borderWidth;
  const shadow = style.shadowByDepth?.[depth];
  if (shadow !== undefined && !(isLeaf && depth >= 3)) out.shadow = shadow;
  const padding = isLeaf && style.leafPadding !== undefined ? style.leafPadding : style.paddingByDepth?.[depth];
  if (padding !== undefined) out.padding = padding;
  return out;
}

/** CSS border-radius string from corner tuple (TL TR BR BL). */
export function cssRadii(r: CornerRadii): string { return `${r[0]}px ${r[1]}px ${r[2]}px ${r[3]}px`; }

/** SVG path for an asymmetric rounded rect (y-down), radii clamped to min(w,h)/2. */
export function roundedRectPathAsym(x: number, y: number, w: number, h: number, r: CornerRadii): string {
  const m = Math.min(w, h) / 2;
  const [tl, tr, br, bl] = r.map((v) => Math.max(0, Math.min(m, v)));
  const f = (n: number) => String(Math.round(n * 10) / 10);
  return `M${f(x + tl)} ${f(y)}H${f(x + w - tr)}A${f(tr)} ${f(tr)} 0 0 1 ${f(x + w)} ${f(y + tr)}V${f(y + h - br)}A${f(br)} ${f(br)} 0 0 1 ${f(x + w - br)} ${f(y + h)}H${f(x + bl)}A${f(bl)} ${f(bl)} 0 0 1 ${f(x)} ${f(y + h - bl)}V${f(y + tl)}A${f(tl)} ${f(tl)} 0 0 1 ${f(x + tl)} ${f(y)}Z`;
}

/** ADR 0128 Steamboat geometric tilt (deg): root -1; d1/d2 boxed cycle
 *  [-1.5, +1.2, -1] seeded by node id (never ~0). Only when style opts in
 *  (geometricTilt, or legacy level1Tilt). Done/image/attachment nodes keep
 *  untilted (legacy guard) except root. Layout rect invariant; renderers
 *  rotate the whole node frame about its centre. */
export function labelTiltFor(
  style: BranchStyle,
  presetId: string,
  topic: LabelTopicLike,
  depth: number,
): number {
  if (!style.geometricTilt && !style.level1Tilt) return 0;
  if (depth === 0) return style.geometricTilt ? -1 : 0;
  if (depth > 2) return 0;
  if (!style.geometricTilt && depth !== 1) return 0;
  if (topic.done !== null) return 0;
  if (topic.image) return 0;
  if (topic.attachments && topic.attachments.length > 0) return 0;
  const tilts = style.geometricTilt ? [-1.5, 1.2, -1] : [-1.5, -1.2, -1.0, 1.2, 1.5];
  return tilts[Math.floor(hash01(`${presetId}:${topic.id ?? 0}:tilt`) * tilts.length) % tilts.length];
}

/** ADR 0128: rotate a point about (cx,cy) by deg (screen/SVG y-down). */
export function rotatePoint(pt: Pt, cx: number, cy: number, deg: number): Pt {
  const a = (deg * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  const dx = pt.x - cx, dy = pt.y - cy;
  return { x: cx + dx * cos - dy * sin, y: cy + dx * sin + dy * cos };
}

/** ADR 0128 Steamboat subtitle on solid fill: title colour at 90% over fill;
 *  if that composite fails 4.5:1 vs fill, use title at 100% (measured red case). */
export function subOnFillColor(title: string, fill: string): string {
  const parse = (h: string) => { const m = /^#([0-9a-f]{6})$/i.exec(h.trim()); return m ? [0,2,4].map(i=>parseInt(m[1].slice(i,i+2),16)) : null; };
  const t = parse(title), f = parse(fill);
  if (!t || !f) return title;
  const mix = t.map((c,i)=>Math.round(c*0.9+f[i]*0.1));
  const hex = "#"+mix.map(c=>c.toString(16).padStart(2,"0")).join("");
  const lum = (ch:number[]) => { const c=ch.map(v=>{const s=v/255; return s<=0.04045?s/12.92:Math.pow((s+0.055)/1.055,2.4);}); return 0.2126*c[0]+0.7152*c[1]+0.0722*c[2]; };
  const ratio = (lum(mix)+0.05)/(lum(f)+0.05) >= 1 ? (lum(mix)+0.05)/(lum(f)+0.05) : (lum(f)+0.05)/(lum(mix)+0.05);
  const r = Math.max(lum(mix),lum(f))+0.05, r2 = Math.min(lum(mix),lum(f))+0.05;
  return (r/r2 >= 4.5) ? hex : title.toLowerCase();
}

/** HQ depth-1 neutral line: preset neutral `line` at depth 1 only; every
 *  other depth/preset keeps its branch line. One pure path for all renderers. */
export function connectorLineColor(
  style: BranchStyle,
  depth: number | undefined,
  branchLine: string,
  neutralLine: string,
): string {
  if (style.goldLine || style.fixedLine) return neutralLine;
  return style.neutralRootLine && depth === 1 ? neutralLine : branchLine;
}

/** ADR 0114 taper constants (amends ADR 0109's ~4px ceiling per designer mockup). */
export const TAPER_MAX_WIDTH = 12.0;
export const TAPER_ROOT_BONUS = 1.2;
export const TAPER_ROOT_WIDTH = 12.0;
export const TAPER_TIP_WIDTH = 2.0;
export const TAPER_MIN_LENGTH = 40;
export const TAPER_SAMPLES = 24;
export const MEADOW_TAPER_PRESET = "meadow-wind";

export function taperWidthAt(wRoot: number, wTip: number, t: number): number {
  return wRoot + (wTip - wRoot) * t;
}
export function taperRootWidth(wTip: number): number {
  void wTip;
  return TAPER_ROOT_WIDTH;
}

/** Lat C stop condition (§5): mid ornaments are omitted once a branch carries
 *  more than this many visible descendants (dense leaf areas). Jointed/straight
 *  SHAPE stays; only bead/star ornament drops. */
export const ORNAMENT_MAX_DESCENDANTS = 16;

/** Tree depth per topic id (root = 0), following parent links in the set. */
export function treeDepths(nodes: readonly { id: number; parent: number }[]): Map<number, number> {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const out = new Map<number, number>();
  const depth = (n: { id: number; parent: number }, seen: Set<number>): number => {
    const hit = out.get(n.id);
    if (hit !== undefined) return hit;
    if (n.parent === 0 || seen.has(n.id) || !byId.has(n.parent)) { out.set(n.id, 0); return 0; }
    seen.add(n.id);
    const d = depth(byId.get(n.parent)!, seen) + 1;
    out.set(n.id, d);
    return d;
  };
  for (const n of nodes) depth(n, new Set());
  return out;
}

export interface LabelTopicLike {
  id?: number;
  parent: number;
  done: boolean | null;
  image?: unknown;
  attachments?: readonly unknown[] | null;
}

/** ADR 0108 §2 eligibility: preset opts in AND the topic carries no Việc /
 *  image / attachment (those force the boxed form). Root is always boxed. */
export function isLabelOnLine(
  style: BranchStyle,
  topic: LabelTopicLike,
  depth: number,
  isLeaf: boolean,
): boolean {
  if (!style.labelOnLine) return false;
  if (topic.parent === 0 || depth <= 0) return false;
  if (depth < (style.labelMinDepth ?? 1)) return false;
  if (style.labelOnLine === "leaf" && !isLeaf) return false;
  if (topic.done !== null) return false;
  if (topic.image) return false;
  if (topic.attachments && topic.attachments.length > 0) return false;
  return true;
}

/** The ten original presets (ADR 0102): uniform 2px, no jitter — the exact
 *  pre-0108 behaviour, so they never change appearance. */
export const DEFAULT_BRANCH_STYLE: BranchStyle = { wMin: 2, wBase: 2, wMax: 2, jitter: false };

/** Shared width step (§4): one constant, locked by tests, not a user token. */
export const BRANCH_WIDTH_STEP = 0.35;

export function branchWidth(style: BranchStyle, descendantCount: number): number {
  const n = Math.max(0, Math.floor(descendantCount));
  const w = style.wBase + BRANCH_WIDTH_STEP * Math.log2(1 + n);
  return Math.min(style.wMax, Math.max(style.wMin, w));
}

/** Visible-descendant count per topic id (ADR 0108 §4: counted on the
 *  `visible` set, so collapsed / max-level-hidden topics do not count). */
export function visibleDescendantCounts(
  visible: readonly { id: number; parent: number }[],
): Map<number, number> {
  const children = new Map<number, number[]>();
  for (const t of visible) {
    const arr = children.get(t.parent) ?? [];
    arr.push(t.id);
    children.set(t.parent, arr);
  }
  const counts = new Map<number, number>();
  const visit = (id: number): number => {
    let total = 0;
    for (const c of children.get(id) ?? []) total += 1 + visit(c);
    counts.set(id, total);
    return total;
  };
  for (const t of visible) if (!counts.has(t.id)) visit(t.id);
  return counts;
}

/** FNV-1a 32-bit hash of a string, in [0, 1). Pure — same on every machine. */
export function hash01(seed: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) / 0x100000000;
}

export interface BranchJitter {
  /** Length factor in [0.8, 1.2]. */
  len: number;
  /** Angle in degrees in [-8, 8]. */
  angDeg: number;
  /** Sag factor in [0, 1) (Lantern, lat C); computed here so lat A locks it. */
  sag: number;
}

/** Deterministic jitter from `${presetId}:${topicId}:len|ang|sag` (§3).
 *  Stable across undo/redo/reload/export; adding other topics never changes it. */
export function jitterFor(presetId: string, topicId: number): BranchJitter {
  const base = `${presetId}:${topicId}`;
  return {
    len: 0.8 + 0.4 * hash01(`${base}:len`),
    angDeg: -8 + 16 * hash01(`${base}:ang`),
    sag: hash01(`${base}:sag`),
  };
}

export interface ConnectorGeometry {
  p0: Pt; p1: Pt; p2: Pt; p3: Pt;
  width: number;
  jitter: BranchJitter;
  /** Lat B shelf under an on-the-line label (same module for all renderers);
   *  absent unless the caller says this child renders on the line. */
  shelf?: { x1: number; y1: number; x2: number; y2: number; thickness?: number };
  /** Lat C shape: cubic (default/lat A-B), straight (HQ), jointed polyline (Toy). */
  kind: "cubic" | "straight" | "jointed" | "wobbly" | "swag";
  /** Toy ball joints: the knee point(s) only (ADR 0115); gold when jointColor set. */
  joints?: Pt[];
  jointColor?: string;
  jointR?: number;
  jointStroke?: string;
  /** Lantern bead / HQ star at the cubic/straight midpoint (t=0.5). */
  ornament?: { kind: "bead" | "star" | "diamond"; at: Pt; r: number };
  /** Royal scroll curl: spiral loop near `at`. */
  curl?: { at: Pt; r: number; dir: number };
  /** True when this (leaf) branch renders dotted (Lantern). */
  dash?: boolean;
  /** Polyline points for straight/jointed kinds (PDF); absent for cubic. */
  points?: Pt[];
  /** ADR 0109 filled taper outline (screen/PNG/PDF share d); absent = stroke fallback. */
  taper?: TaperOutline;
  /** ADR 0128 Steamboat wobble: quadratic segments ~14px, controls offset perpendicular ±1.5px alternating, seeded by child id. */
  wobble?: { c: Pt; end: Pt }[];
  /** ADR 0125 Lantern swag: single quadratic control below the chord. */
  swag?: { c: Pt };
}

export interface TaperOutline {
  wRoot: number;
  wTip: number;
  samples: number;
  points: Pt[];
  d: string;
}

/** Shelf segment at the end of a branch (§2): under the label, length scaled
 *  by the §3 length jitter and tilted by the angle jitter. Pure in
 *  (child rect, jitter) — screen/PNG/PDF share it. */
export function shelfSegment(child: Rect, j: BranchJitter, spec?: { thickness: number; minWidth: number; pad: number; horizontal?: boolean }): { x1: number; y1: number; x2: number; y2: number; thickness?: number } {
  if (spec) {
    // Label width approximation: node rect minus side padding (12px each side
    // in the renderers) minus `pad` beyond the text. d1 min 60 (spec); d3+
    // text+8 => pad 16 total in-rect (rect-24+8). Horizontal per spec.
    const labelW = Math.max(0, child.width - 24);
    const len = Math.max(spec.minWidth, labelW + spec.pad);
    const x1 = child.x + 12;
    const y1 = child.y + child.height - 8;
    return { x1, y1, x2: x1 + len, y2: y1, thickness: spec.thickness };
  }
  const avail = Math.max(24, child.width - 24);
  const len = Math.min(avail, Math.max(24, avail * Math.min(1, 0.85 * j.len + 0.1)));
  const x1 = child.x + 12;
  const y1 = child.y + child.height - 8;
  return { x1, y1, x2: x1 + len, y2: y1 + Math.tan((j.angDeg * Math.PI) / 180) * len };
}

function jitteredControl(mid: Pt, c: Pt, j: BranchJitter): Pt {
  const dx = (c.x - mid.x) * j.len;
  const dy = (c.y - mid.y) * j.len;
  const a = (j.angDeg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return { x: mid.x + dx * cos - dy * sin, y: mid.y + dx * sin + dy * cos };
}

/**
 * Cubic connector for parent→child in map coordinates. Anchors are the same
 * points the three renderers used before lat A (right/left edge for
 * auto/balanced, bottom/top for topdown, centres for radial). When the style
 * enables jitter, control points are scaled/rotated about the midpoint —
 * endpoints (and therefore layout) are untouched.
 */
export function connectorGeometry(args: {
  parent: Rect;
  child: Rect;
  /** "auto" (and any unknown/free mode) uses side anchors, like the renderers. */
  mode: string;
  childId: number;
  descendantCount: number;
  style: BranchStyle;
  presetId: string;
  /** Lat B: this child renders label-on-the-line (see isLabelOnLine). */
  labelOnLine?: boolean;
  /** Lat C: leaf branches get the dotted leaf stroke (Lantern). */
  isLeaf?: boolean;
  /** ADR 0109: tree depth of child (root=0); taper only at depth 1. */
  childDepth?: number;
}): ConnectorGeometry {
  const { parent: p, child: c, mode } = args;
  let p0: Pt, p1: Pt, p2: Pt, p3: Pt;
  if (mode === "topdown") {
    p0 = { x: p.x + p.width / 2, y: p.y + p.height };
    p3 = { x: c.x + c.width / 2, y: c.y };
    const my = (p0.y + p3.y) / 2;
    p1 = { x: p0.x, y: my };
    p2 = { x: p3.x, y: my };
  } else if (mode === "radial") {
    p0 = { x: p.x + p.width / 2, y: p.y + p.height / 2 };
    p3 = { x: c.x + c.width / 2, y: c.y + c.height / 2 };
    const mx = (p0.x + p3.x) / 2;
    const my = (p0.y + p3.y) / 2;
    p1 = { x: mx, y: my };
    p2 = { x: mx, y: my };
  } else {
    const onLeft = mode === "balanced" && c.x < p.x;
    p0 = { x: onLeft ? p.x : p.x + p.width, y: p.y + p.height / 2 };
    p3 = { x: onLeft ? c.x + c.width : c.x, y: c.y + c.height / 2 };
    const mx = (p0.x + p3.x) / 2;
    p1 = { x: mx, y: p0.y };
    p2 = { x: mx, y: p3.y };
  }
  const jitter = jitterFor(args.presetId, args.childId);
  if (args.style.jitter) {
    const mid = { x: (p0.x + p3.x) / 2, y: (p0.y + p3.y) / 2 };
    const jEff: BranchJitter = args.style.asym
      ? { ...jitter, len: 1 + (jitter.len - 1) * 1.8, angDeg: jitter.angDeg * 1.6 }
      : jitter;
    p1 = jitteredControl(mid, p1, jEff);
    p2 = jitteredControl(mid, p2, jEff);
  }
  let width = (args.childDepth !== undefined && args.style.edgeWidthByDepth?.[args.childDepth] !== undefined) ? args.style.edgeWidthByDepth[args.childDepth]! : branchWidth(args.style, args.descendantCount);
  let kind: ConnectorGeometry["kind"] = "cubic";
  let joints: Pt[] | undefined;
  let ornament: ConnectorGeometry["ornament"];
  let points: Pt[] | undefined;
  const dense = args.descendantCount > ORNAMENT_MAX_DESCENDANTS;
  let swag: ConnectorGeometry["swag"];
  if (args.style.family === "lantern") {
    kind = "swag";
    const [sagMin, sagMax] = args.style.swagSag ?? [12, 30];
    const sagAmt = sagMin + (sagMax - sagMin) * jitter.sag;
    const dx = p3.x - p0.x, dy = p3.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    let nx = -dy / len, ny = dx / len;
    if (ny < 0) { nx = -nx; ny = -ny; }
    const c = { x: (p0.x + p3.x) / 2 + nx * sagAmt, y: (p0.y + p3.y) / 2 + ny * sagAmt };
    swag = { c };
    p1 = c; p2 = c;
    const beadDepths = args.style.beadDepths ?? [1, 2];
    if (!dense && (args.childDepth === undefined || beadDepths.includes(args.childDepth))) {
      let best = quadraticPoint(p0, c, p3, 0.5); let bestY = -Infinity;
      for (let i = 0; i <= 24; i++) { const q = quadraticPoint(p0, c, p3, i / 24); if (q.y > bestY) { bestY = q.y; best = q; } }
      ornament = { kind: "bead", at: best, r: (args.style.beadDiameter ?? 6) / 2 };
    }
  } else if (args.style.family === "toy") {
    // ADR 0115 (audit 2026-12-12): jointed toy arms — diagonal straight
    // segments with ONE seeded knee, replacing the 90° elbow (p1,p2 of the
    // cubic anchors) that read as a grid. ~30% of branches (seeded by node
    // id) stay straight with no knee; the rest get a knee whose split point,
    // perpendicular offset, angle (±8°) and length (±20%) all come from the
    // per-node jitter, so no two knees repeat. Width: 4px at root->depth 1,
    // 3px deeper, plus a small subtree bonus (shared branchWidth step ×0.15,
    // capped +0.5) — endpoints untouched, so layout never moves.
    kind = "jointed";
    width = (args.childDepth !== undefined && args.style.edgeWidthByDepth?.[args.childDepth] !== undefined) ? args.style.edgeWidthByDepth[args.childDepth]! : Math.min((args.childDepth === 1 ? 4 : 3) + 0.5, (args.childDepth === 1 ? 4 : 3) + BRANCH_WIDTH_STEP * Math.log2(1 + Math.max(0, args.descendantCount)) * 0.15);
    const dist = Math.hypot(p3.x - p0.x, p3.y - p0.y);
    const seed = (k: string) => hash01(`${args.presetId}:${args.childId}:${k}`);
    const kneeShare = args.style.kneeShare ?? 0.7;
    const straight = dist < 36 || seed("straight") >= kneeShare;
    if (straight) {
      points = [p0, p3];
      joints = undefined;
      p1 = { x: (p0.x + p3.x) / 2, y: (p0.y + p3.y) / 2 };
      p2 = { ...p1 };
    } else {
      const t = Math.min(0.75, Math.max(0.25, (0.3 + 0.35 * seed("kneeT")) * jitter.len));
      const bx = p0.x + (p3.x - p0.x) * t;
      const by = p0.y + (p3.y - p0.y) * t;
      const ux = (p3.x - p0.x) / (dist || 1), uy = (p3.y - p0.y) / (dist || 1);
      let ox = -uy, oy = ux;
      // ADR 0124 spec-exact: bend 20-45deg between the two segments.
      const bend = ((20 + 25 * seed("kneeBend")) * Math.PI) / 180;
      const amp = dist * t * (1 - t) * bend * (seed("kneeSign") < 0.5 ? -1 : 1); // sum of segment angles ~= bend
      ox *= amp; oy *= amp;
      const knee = { x: bx + ox, y: by + oy };
      points = [p0, knee, p3];
      joints = [knee];
      p1 = knee; p2 = knee;
    }
  } else if (args.style.family === "headquarters") {
    kind = "straight";
    // ADR 0115: break the even fan — shift each anchor along its node edge
    // (seeded by node id, ±32% of the edge) so the straight line's angle
    // varies per branch without leaving the node rect; endpoints stay ON
    // the nodes, layout positions untouched. Radial anchors are centres.
    if (mode !== "radial") {
      const seed = (k: string) => hash01(`${args.presetId}:${args.childId}:${k}`);
      if (mode === "topdown") {
        p0 = { ...p0, x: p0.x + (seed("a0") - 0.5) * 0.64 * p.width };
        p3 = { ...p3, x: p3.x + (seed("a1") - 0.5) * 0.64 * c.width };
      } else {
        p0 = { ...p0, y: p0.y + (seed("a0") - 0.5) * 0.64 * p.height };
        p3 = { ...p3, y: p3.y + (seed("a1") - 0.5) * 0.64 * c.height };
      }
    }
    points = [p0, p3];
    // keep p1/p2 as midpoints so cubicPoint callers are harmless; path uses straight.
    p1 = { x: (p0.x + p3.x) / 2, y: (p0.y + p3.y) / 2 };
    p2 = { ...p1 };
    // ADR 0115: the star now marks ONLY the root->depth-1 links (mockup);
    // deeper branches stay bare. Longitudinal position follows the length
    // jitter (t in 0.4..0.6) instead of always the midpoint.
    if (!dense && args.childDepth === 1) {
      // ADR 0127 HQ spec-exact: star locked 5px diameter (r=2.5) at the exact
      // straight midpoint (t=0.5), primary only. Old QA enlargement (r>=7,
      // perpendicular offset) removed — spec overrides it.
      const r = (args.style.starDiameter ?? 5) / 2;
      ornament = { kind: "star", at: { x: (p0.x + p3.x) / 2, y: (p0.y + p3.y) / 2 }, r };
    }
  }
  let curl: ConnectorGeometry["curl"];
  if (args.style.family === "royal" && !dense) {
    // ADR 0126: single seed h on node id — ~30% curl (8px), next ~30% diamond (7px), rest plain; never both, never mirrored (dir seeded separately).
    const h = hash01(`${args.presetId}:${args.childId}:royalOrn`);
    const tmpG: ConnectorGeometry = { p0, p1, p2, p3, width, jitter, kind: "cubic" };
    if (h < 0.3 && cubicLength(tmpG) >= 40) {
      const hDir = hash01(`${args.presetId}:${args.childId}:royalCurlDir`);
      curl = { at: cubicPoint(tmpG, 0.38), r: args.style.curlRadius ?? 8, dir: hDir < 0.5 ? 1 : -1 };
    } else if (h >= 0.3 && h < 0.6) {
      ornament = { kind: "diamond", at: cubicPoint(tmpG, 0.5), r: (args.style.diamondSize ?? 7) / 2 };
    }
  }
  let wobble: ConnectorGeometry["wobble"];
  if (args.style.wobble) {
    kind = "wobbly";
    const dist = Math.hypot(p3.x - p0.x, p3.y - p0.y) || 1;
    const dx = (p3.x - p0.x) / dist, dy = (p3.y - p0.y) / dist;
    const nx = -dy, ny = dx;
    const seeded = (k: string) => hash01(`${args.presetId}:${args.childId}:wob${k}`);
    const tmp: ConnectorGeometry = { p0, p1, p2, p3, width, jitter, kind: "cubic" };
    const at = (tt: number) => cubicPoint(tmp, tt);
    // ADR 0128: segments of ~14px along the cubic (min 2), control offset
    // perpendicular ±1.5px alternating, starting sign seeded by node id.
    const nSeg = Math.max(2, Math.round(dist / 14));
    const s1 = seeded("1") < 0.5 ? -1 : 1;
    const off = (q: Pt, o: number): Pt => ({ x: q.x + nx * o, y: q.y + ny * o });
    wobble = [];
    for (let i = 0; i < nSeg; i++) {
      const t0 = i / nSeg, t1 = (i + 1) / nSeg, tm = (t0 + t1) / 2;
      const sign = (i % 2 === 0 ? s1 : -s1);
      wobble.push({ c: off(at(tm), sign * 1.5), end: i === nSeg - 1 ? p3 : at(t1) });
    }
  }
  const geo: ConnectorGeometry = { p0, p1, p2, p3, width, jitter, kind, swag, joints, jointColor: args.style.family === "toy" ? args.style.jointColor : undefined, jointR: args.style.family === "toy" && joints?.length ? (args.childDepth === 1 ? (args.style.jointRadiusPrimary ?? 5) : (args.style.jointRadiusDeep ?? 4)) : undefined, jointStroke: args.style.family === "toy" ? args.style.jointStroke : undefined, ornament, points, wobble, curl, dash: args.style.family === "lantern" && (args.childDepth !== undefined ? args.childDepth >= (args.style.dashDepthsFrom ?? 3) : !!args.style.dashLeaf && !!args.isLeaf) };
  if (args.style.taper && args.presetId === MEADOW_TAPER_PRESET && args.childDepth === 1 && geo.kind === "cubic") {
    const wTip = Math.max(TAPER_TIP_WIDTH, Math.min(width, 2.6));
    const wRoot = taperRootWidth(wTip);
    if (cubicLength(geo) >= TAPER_MIN_LENGTH) {
      const outline = taperOutline(geo, wRoot, wTip, TAPER_SAMPLES, hash01(`${args.presetId}:${args.childId}:taperPhase`) * Math.PI * 2);
      if (!outlineSelfIntersects(outline.points)) geo.taper = outline;
    }
  }
  if (args.labelOnLine) geo.shelf = shelfSegment(c, jitter, args.childDepth !== undefined ? args.style.shelfByDepth?.[args.childDepth] : undefined);
  return geo;
}

function fmt(n: number): string {
  return String(Math.round(n * 10) / 10);
}

/** Spiral loop points inserted into a Royal curl connector. */
export function curlLoopPoints(g: ConnectorGeometry, steps = 18): Pt[] {
  if (!g.curl) return [];
  const pts: Pt[] = [];
  const { at, r, dir } = g.curl;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const a = dir * t * Math.PI * 3;
    const rad = r * (1 - t * 0.85);
    pts.push({ x: at.x + rad * Math.cos(a), y: at.y + rad * Math.sin(a) });
  }
  return pts;
}
export function diamondPoints(at: Pt, r: number): Pt[] {
  return [{ x: at.x, y: at.y - r }, { x: at.x + r * 0.7, y: at.y }, { x: at.x, y: at.y + r }, { x: at.x - r * 0.7, y: at.y }];
}
/** Sampled polyline incl. curl loop (PDF + curl screen path share it). */
export function connectorSamplePoints(g: ConnectorGeometry, segments = 32): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= segments; i++) out.push(cubicPoint(g, i / segments));
  if (!g.curl) return out;
  const atIdx = Math.round(segments * 0.38);
  const loop = curlLoopPoints(g);
  return [...out.slice(0, atIdx), loop[0], ...loop, out[atIdx]];
}

/** SVG path `d` for one connector (rounding matches the export builders). */
export function connectorPath(g: ConnectorGeometry): string {
  if (g.curl) return connectorSamplePoints(g).map((pt, i) => `${i ? "L" : "M"}${fmt(pt.x)} ${fmt(pt.y)}`).join("");
  if (g.kind === "swag" && g.swag) return `M${fmt(g.p0.x)} ${fmt(g.p0.y)}Q${fmt(g.swag.c.x)} ${fmt(g.swag.c.y)} ${fmt(g.p3.x)} ${fmt(g.p3.y)}`;
  if (g.kind === "wobbly" && g.wobble) return `M${fmt(g.p0.x)} ${fmt(g.p0.y)}` + g.wobble.map((s) => `Q${fmt(s.c.x)} ${fmt(s.c.y)} ${fmt(s.end.x)} ${fmt(s.end.y)}`).join("");
  if (g.kind === "straight" && g.points) return g.points.map((pt, i) => `${i ? "L" : "M"}${fmt(pt.x)} ${fmt(pt.y)}`).join("");
  if (g.kind === "jointed" && g.points) return g.points.map((pt, i) => `${i ? "L" : "M"}${fmt(pt.x)} ${fmt(pt.y)}`).join("");
  return `M${fmt(g.p0.x)} ${fmt(g.p0.y)}C${fmt(g.p1.x)} ${fmt(g.p1.y)} ${fmt(g.p2.x)} ${fmt(g.p2.y)} ${fmt(g.p3.x)} ${fmt(g.p3.y)}`;
}

/** 5-point star polygon (10 vertices: outer/inner alternating) centred at
 *  `at` with outer radius `r` — shared by screen/PNG/PDF so the HQ star
 *  reads as a star everywhere, not a circle matching the Lantern bead. */
/** ADR 0125: quadratic Bezier point. */
export function quadraticPoint(a: Pt, c: Pt, b: Pt, t: number): Pt {
  const u = 1 - t;
  return { x: u*u*a.x + 2*u*t*c.x + t*t*b.x, y: u*u*a.y + 2*u*t*c.y + t*t*b.y };
}
/** ADR 0125: two root caps centred on top/bottom edges (all renderers). */
export function rootCapsFor(rect: Rect, caps: { width: number; height: number }): Rect[] {
  const x = rect.x + rect.width / 2 - caps.width / 2;
  return [
    { x, y: rect.y - caps.height / 2, width: caps.width, height: caps.height },
    { x, y: rect.y + rect.height - caps.height / 2, width: caps.width, height: caps.height },
  ];
}
export function starPoints(at: Pt, r: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = (-90 + i * 36) * (Math.PI / 180);
    pts.push({ x: at.x + rad * Math.cos(a), y: at.y + rad * Math.sin(a) });
  }
  return pts;
}

/** Cubic Bézier point at t (PDF polyline sampling, shared with screen/PNG). */
export function cubicPoint(g: ConnectorGeometry, t: number): Pt {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return {
    x: a * g.p0.x + b * g.p1.x + c * g.p2.x + d * g.p3.x,
    y: a * g.p0.y + b * g.p1.y + c * g.p2.y + d * g.p3.y,
  };
}

/** Lowest point (max screen y) of a cubic: scan 24 samples, then refine
 *  around the best sample with the exact cubic formula. Pure/shared by all
 *  renderers (Lantern bead). */
export function cubicLowestPoint(g: ConnectorGeometry, samples = 24): { t: number; at: Pt } {
  let bestT = 0; let bestY = -Infinity;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples; const y = cubicPoint(g, t).y;
    if (y > bestY) { bestY = y; bestT = t; }
  }
  let lo = Math.max(0, bestT - 1 / samples), hi = Math.min(1, bestT + 1 / samples);
  for (let i = 0; i < 40; i++) {
    const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
    if (cubicPoint(g, m1).y < cubicPoint(g, m2).y) lo = m1; else hi = m2;
  }
  const t = (lo + hi) / 2;
  return { t, at: cubicPoint(g, t) };
}

/** Estimated cubic length by fixed sampling (ADR 0109 fallback gate). */
export function cubicLength(g: ConnectorGeometry, samples = TAPER_SAMPLES): number {
  let len = 0; let prev = cubicPoint(g, 0);
  for (let i = 1; i <= samples; i++) { const q = cubicPoint(g, i / samples); len += Math.hypot(q.x - prev.x, q.y - prev.y); prev = q; }
  return len;
}
function cubicDerivative(g: ConnectorGeometry, t: number): Pt {
  const u = 1 - t;
  return {
    x: 3 * u * u * (g.p1.x - g.p0.x) + 6 * u * t * (g.p2.x - g.p1.x) + 3 * t * t * (g.p3.x - g.p2.x),
    y: 3 * u * u * (g.p1.y - g.p0.y) + 6 * u * t * (g.p2.y - g.p1.y) + 3 * t * t * (g.p3.y - g.p2.y),
  };
}
/** Closed filled outline: left offsets forward, right offsets back. Centreline endpoints p0/p3 unchanged. */
export function taperOutline(g: ConnectorGeometry, wRoot: number, wTip: number, samples = TAPER_SAMPLES, phase = 0.7): TaperOutline {
  const left: Pt[] = []; const right: Pt[] = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples; const c = cubicPoint(g, t); const dv = cubicDerivative(g, t);
    const len = Math.hypot(dv.x, dv.y) || 1;
    const hw = taperWidthAt(wRoot, wTip, t) / 2;
    const nx = -dv.y / len, ny = dv.x / len;
    // ADR 0122: the two edges curve differently (seeded phase per node id);
    // endpoints/centreline unchanged. Default phase keeps legacy shape.
    const env = Math.sin(t * Math.PI); // 0 at endpoints: corners stay symmetric offsets of p0/p3
    const swellL = 1 + 0.3 * env * Math.sin(t * Math.PI * 2 + phase);
    const swellR = 1 + 0.18 * env * Math.sin(t * Math.PI * 2 + phase + 1.3);
    left.push({ x: c.x + nx * hw * swellL, y: c.y + ny * hw * swellL });
    right.push({ x: c.x - nx * hw * swellR, y: c.y - ny * hw * swellR });
  }
  const points = [...left, ...right.reverse()];
  return { wRoot, wTip, samples, points, d: taperPath(points) };
}
export function taperPath(points: readonly Pt[]): string {
  return points.map((pt, i) => `${i ? "L" : "M"}${fmt(pt.x)} ${fmt(pt.y)}`).join("") + "Z";
}
function orient(a: Pt, b: Pt, c: Pt): number { return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x); }
function segsCross(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const o1 = orient(a, b, c), o2 = orient(a, b, d), o3 = orient(c, d, a), o4 = orient(c, d, b);
  return o1 !== 0 && o2 !== 0 && o3 !== 0 && o4 !== 0 && (o1 > 0) !== (o2 > 0) && (o3 > 0) !== (o4 > 0);
}
/** True if any non-adjacent edges of the closed polygon cross (ADR 0109 §2 fallback). */
export function outlineSelfIntersects(points: readonly Pt[]): boolean {
  const n = points.length;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    if (segsCross(points[i], points[(i + 1) % n], points[j], points[(j + 1) % n])) return true;
  }
  return false;
}
/** Sampled polyline for PDF (shared geometry): straight/jointed use their
 *  points, wobbly samples its two quadratics, cubic samples the Bézier. */
export function connectorPoints(g: ConnectorGeometry, segments = 24): Pt[] {
  if (g.kind === "swag" && g.swag) { const out: Pt[] = []; for (let i = 0; i <= segments; i++) out.push(quadraticPoint(g.p0, g.swag.c, g.p3, i / segments)); return out; }
  if (g.points) return g.points;
  if (g.kind === "wobbly" && g.wobble) {
    const out: Pt[] = [g.p0];
    const per = Math.max(2, Math.round(segments / g.wobble.length));
    const q = (a: Pt, c: Pt, b: Pt, t: number): Pt => ({ x: (1-t)*(1-t)*a.x + 2*(1-t)*t*c.x + t*t*b.x, y: (1-t)*(1-t)*a.y + 2*(1-t)*t*c.y + t*t*b.y });
    let prev = g.p0;
    for (const s of g.wobble) { for (let k = 1; k <= per; k++) out.push(q(prev, s.c, s.end, k / per)); prev = s.end; }
    return out;
  }
  return connectorSamplePoints(g, segments);
}
