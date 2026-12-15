// Vector PDF export: the same visible map, palette and geometry as the
// PNG export (export-image.ts), drawn with pdf-lib and an embedded subset
// of Be Vietnam Pro so Vietnamese text stays selectable. pdf-lib/fontkit
// load lazily on first export. Pure bounds helpers are unit-testable.

import { childrenOf, getTopic } from "./tree.ts";
import { nodeRole, topicShapeInset, topicShapeRadius, effectiveShape } from "./mindmap.ts";
import { wrapLines, type NodeSize } from "./node-size.ts";
import { type LayoutMode } from "./layout-mode.ts";
import { branchHulls, progressOf, visibleTopics } from "./visibility.ts";
import type { MapState, Topic } from "./types.ts";
import { branchAssignments, connectorStroke, exportNodeSizes, nodePaint, parseHardShadow, subtitleExportLines, type ExportOptions } from "./export-image.ts";
import { LINK_ICON_PATHS, TOPIC_ICON_PATHS } from "./topic-icon-paths.ts";
import { basePathUrl } from "./base-path.ts";
import { connectorGeometry, connectorPoints, cubicPoint, diamondPoints, labelTiltFor, rotatePoint, starPoints, isLabelOnLine, treeDepths, visibleDescendantCounts, DEFAULT_BRANCH_STYLE, taperPath, roundedRectPathAsym, rootCapsFor } from "./branch-geometry.ts";

export interface PdfBounds {
  W: number;
  H: number;
  minX: number;
  minY: number;
}

const PAD = 24;

export interface PdfBoundsOptions {
  layout?: LayoutMode;
  lang?: string;
  showSecond?: boolean;
  showHulls?: boolean;
  /** ADR 0116: active preset branch style, threaded into exportNodeSizes so
   *  page bounds grow with padded leaf widths exactly like the PNG/screen. */
  branchStyle?: import("./branch-geometry.ts").BranchStyle;
}

/** Page size/offsets identical to buildMapSvg (same padding, minimums and
 *  per-node sizes for the arrangement being exported, PO-CV6 parity). */
export function pdfPageBounds(
  state: MapState,
  maxLevel: number,
  opts: PdfBoundsOptions = {},
): PdfBounds {
  const sizes = exportNodeSizes(state, {
    lang: opts.lang ?? state.langs[0] ?? "en",
    maxLevel,
    layout: opts.layout,
    showSecond: opts.showSecond,
    branchStyle: opts.branchStyle,
  });
  const visible = visibleTopics(state, maxLevel);
  let minX = 0;
  let minY = 0;
  let maxX = 0;
  let maxY = 0;
  for (const n of visible) {
    const s = sizes.get(n.id) ?? { width: 200, height: 38 };
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + s.width);
    maxY = Math.max(maxY, n.y + s.height);
  }
  if (opts.showHulls) {
    const sizeOf = (n: Topic): NodeSize =>
      sizes.get(n.id) ?? { width: 200, height: 38, lines: 1, subLines: 0 };
    for (const h of branchHulls(state, maxLevel, opts.layout ?? "free", sizeOf)) {
      minX = Math.min(minX, h.x);
      minY = Math.min(minY, h.y);
      maxX = Math.max(maxX, h.x + h.width);
      maxY = Math.max(maxY, h.y + h.height);
    }
  }
  return {
    W: Math.max(320, maxX - minX + PAD * 2),
    H: Math.max(240, maxY - minY + PAD * 2),
    minX,
    minY,
  };
}

type Rgb = { r: number; g: number; b: number };

function hexRgb(hex: string): Rgb {
  const m = hex.replace("#", "");
  const full = m.length === 3 ? m.split("").map((c) => c + c).join("") : m;
  return {
    r: parseInt(full.slice(0, 2), 16) / 255,
    g: parseInt(full.slice(2, 4), 16) / 255,
    b: parseInt(full.slice(4, 6), 16) / 255,
  };
}

interface Pt {
  x: number;
  y: number;
}

function quad(p0: Pt, p1: Pt, p2: Pt, t: number): Pt {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}

function transformIconPath(d: string, ox: number, oyTop: number, scale: number, pageH: number): string {
  const tokens = d.match(/[MLCZ]|-?\d*\.?\d+/g) ?? [];
  const fmt = (n: number) => String(Math.round(n * 10) / 10);
  const pt = (x: number, y: number) => `${fmt(ox + x * scale)} ${fmt(pageH - (oyTop + y * scale))}`;
  const out: string[] = [];
  let cmd = "";
  let i = 0;
  while (i < tokens.length) {
    const tk = tokens[i];
    if (/^[MLCZ]$/.test(tk)) {
      cmd = tk;
      out.push(cmd);
      i++;
      if (cmd === "Z") continue;
    }
    if (cmd === "M" || cmd === "L") {
      out.push(pt(Number(tokens[i]), Number(tokens[i + 1])));
      i += 2;
      if (cmd === "M") cmd = "L";
    } else if (cmd === "C") {
      out.push(
        `${pt(Number(tokens[i]), Number(tokens[i + 1]))} ${pt(Number(tokens[i + 2]), Number(tokens[i + 3]))} ${pt(Number(tokens[i + 4]), Number(tokens[i + 5]))}`,
      );
      i += 6;
    } else {
      i++;
    }
  }
  return out.join(" ");
}

/** ADR 0128: rotate every coordinate pair in an absolute SVG path (PDF
 *  coords, y-up: angle is negated screen deg) about (cx,cy). H/V/A handled:
 *  H/V endpoint pair rotated; A keeps radii, endpoint rotated, x-axis-rotation += -deg. */
export function rotatePathPdfCoords(d: string, cx: number, cy: number, screenDeg: number): string {
  if (!screenDeg) return d;
  const a = (-screenDeg * Math.PI) / 180, cos = Math.cos(a), sin = Math.sin(a);
  const rot = (x: number, y: number): [number, number] => { const dx = x - cx, dy = y - cy; return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos]; };
  const f = (n: number) => String(Math.round(n * 10) / 10);
  const tokens = d.match(/[MLHVACZmlhvacsz]|[-+]?(?:\d*\.\d+|\d+)(?:[eE][-+]?\d+)?/g) ?? [];
  let out = "", i = 0, cur: [number, number] = [cx, cy], cmd = "";
  const num = () => parseFloat(tokens[i++]);
  while (i < tokens.length) {
    const tk = tokens[i];
    if (/^[MLHVACZmlhvacsz]$/.test(tk)) { cmd = tk; i++; if (cmd === "Z" || cmd === "z") { out += "Z"; continue; } }
    const rel = cmd === cmd.toLowerCase();
    const pair = () => { let x = num(), y = num(); if (rel) { x += cur[0]; y += cur[1]; } const [rx, ry] = rot(x, y); cur = [rx, ry]; return { rx, ry, ox: x, oy: y }; };
    switch (cmd.toUpperCase()) {
      case "M": { const p = pair(); out += `M${f(p.rx)} ${f(p.ry)}`; cmd = rel ? "l" : "L"; break; }
      case "L": { const p = pair(); out += `L${f(p.rx)} ${f(p.ry)}`; break; }
      case "H": { let x = num(); if (rel) x += cur[0]; cur = rot(x, cur[1]); out += `L${f(cur[0])} ${f(cur[1])}`; break; }
      case "V": { let y = num(); if (rel) y += cur[1]; cur = rot(cur[0], y); out += `L${f(cur[0])} ${f(cur[1])}`; break; }
      case "C": { const p1 = pair(), p2 = pair(), p3 = pair(); out += `C${f(p1.rx)} ${f(p1.ry)} ${f(p2.rx)} ${f(p2.ry)} ${f(p3.rx)} ${f(p3.ry)}`; break; }
      case "Q": { const p1 = pair(), p2 = pair(); out += `Q${f(p1.rx)} ${f(p1.ry)} ${f(p2.rx)} ${f(p2.ry)}`; break; }
      case "A": { const rx = num(), ry = num(), rotv = num(), large = num(), sweep = num(); const p = pair(); out += `A${f(rx)} ${f(ry)} ${f(rotv - screenDeg)} ${large} ${sweep} ${f(p.rx)} ${f(p.ry)}`; break; }
      default: i++;
    }
  }
  return out;
}

function roundedRectPath(x: number, yBottom: number, w: number, h: number, r: number): string {
  const k = 0.5523 * r;
  const x2 = x + w;
  const y2 = yBottom + h;
  return [
    `M ${x + r} ${yBottom}`,
    `L ${x2 - r} ${yBottom}`,
    `C ${x2 - r + k} ${yBottom}, ${x2} ${yBottom + k}, ${x2} ${yBottom + r}`,
    `L ${x2} ${y2 - r}`,
    `C ${x2} ${y2 - r + k}, ${x2 - r + k} ${y2}, ${x2 - r} ${y2}`,
    `L ${x + r} ${y2}`,
    `C ${x + r - k} ${y2}, ${x} ${y2 - r + k}, ${x} ${y2 - r}`,
    `L ${x} ${yBottom + r}`,
    `C ${x} ${yBottom + r - k}, ${x + r - k} ${yBottom}, ${x + r} ${yBottom}`,
    "Z",
  ].join(" ");
}

export interface BuildPdfOptions extends ExportOptions {
  title: string;
  /** topicId -> resized JPEG bytes (ADR 0038); embedded after the node bg. */
  nodeImageBytes?: Record<number, ArrayBuffer>;
}

export async function buildMapPdf(state: MapState, opts: BuildPdfOptions): Promise<Uint8Array> {
  const { lang, maxLevel, palette } = opts;
  const [{ PDFDocument, rgb, degrees }, fontkitMod] = await Promise.all([
    import("pdf-lib"),
    import("@pdf-lib/fontkit"),
  ]);
  const fontkit = fontkitMod.default;
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const fontBytes = await (await fetch(basePathUrl("/fonts/BeVietnamPro-Regular.ttf"))).arrayBuffer();
  const font = await doc.embedFont(fontBytes, { subset: true });
  doc.setTitle(opts.title);

  const visible = visibleTopics(state, maxLevel);
  const visibleIds = new Set(visible.map((n) => n.id));
  const sizes = exportNodeSizes(state, opts);
  const sizeOf = (n: Topic): NodeSize =>
    sizes.get(n.id) ?? { width: 200, height: 38, lines: 1, subLines: 0 };
  const { W, H, minX, minY } = pdfPageBounds(state, maxLevel, {
    layout: opts.layout,
    lang: opts.lang,
    showSecond: opts.showSecond,
    showHulls: opts.showHulls,
    branchStyle: opts.branchStyle,
  });
  const X = (x: number) => x - minX + PAD;
  const Y = (y: number) => y - minY + PAD;
  const page = doc.addPage([W, H]);
  const line = rgb(...Object.values(hexRgb(palette.line)) as [number, number, number]);
  const progC = rgb(...Object.values(hexRgb(palette.progress)) as [number, number, number]);
  const assigns = branchAssignments(state, palette);

  page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(...Object.values(hexRgb(palette.bg)) as [number, number, number]) });

  if (opts.showHulls) {
    const hullLineC = rgb(...Object.values(hexRgb(palette.hullLine ?? palette.line)) as [number, number, number]);
    const hullFillC = rgb(...Object.values(hexRgb(palette.hullFill ?? palette.line)) as [number, number, number]);
    for (const h of branchHulls(state, maxLevel, opts.layout ?? "free", sizeOf)) {
      page.drawSvgPath(
        roundedRectPath(X(h.x), H - (Y(h.y) + h.height), h.width, h.height, 18),
        { color: hullFillC, borderColor: hullLineC, borderWidth: 1.5, opacity: palette.hullFill ? 1 : 0.12 },
      );
    }
  }

  const strokePolyline = (pts: Pt[], color: Rgb, width: number, opacity: number) => {
    const c = rgb(color.r, color.g, color.b);
    for (let i = 1; i < pts.length; i++) {
      page.drawLine({ start: pts[i - 1], end: pts[i], thickness: width, color: c, opacity });
    }
  };
  const dashPolyline = (pts: Pt[], color: Rgb, width: number, on = 5, off = 4) => {
    // Walk the polyline placing 5-unit dashes with 4-unit gaps (matches SVG).
    const lens: number[] = [];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
      const d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      lens.push(d);
      total += d;
    }
    const at = (dist: number): Pt => {
      let rem = dist;
      for (let i = 0; i < lens.length; i++) {
        if (rem <= lens[i] || i === lens.length - 1) {
          const t = lens[i] === 0 ? 0 : Math.min(1, rem / lens[i]);
          return {
            x: pts[i].x + (pts[i + 1].x - pts[i].x) * t,
            y: pts[i].y + (pts[i + 1].y - pts[i].y) * t,
          };
        }
        rem -= lens[i];
      }
      return pts[pts.length - 1];
    };
    const c = rgb(color.r, color.g, color.b);
    let d = 0;
    while (d < total) {
      page.drawLine({ start: at(d), end: at(Math.min(d + on, total)), thickness: width, color: c });
      d += on + off;
    }
  };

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
    const pts: Pt[] = connectorPoints(g, 24).map((q) => ({ x: q.x, y: H - q.y }));
    const lineRgb = hexRgb(connectorStroke(palette, assigns?.get(n.id), depths.get(n.id) ?? 0, branchStyle));
    if (g.taper) { const td = taperPath(g.taper.points.map((q) => ({ x: q.x, y: H - q.y }))); page.drawSvgPath(td, { color: rgb(lineRgb.r, lineRgb.g, lineRgb.b), opacity: 0.7 }); }
    else if (g.dash) dashPolyline(pts, lineRgb, g.width, 3, 3); // ADR 0125 tertiary dotted 3 3
    else strokePolyline(pts, lineRgb, g.width, 0.7);
    for (const j of g.joints ?? []) { const jr = g.jointColor ? hexRgb(g.jointColor) : lineRgb; const js = g.jointStroke ? hexRgb(g.jointStroke) : null; page.drawCircle({ x: j.x, y: H - j.y, size: g.jointR ?? Math.max(3.5, g.width * 1.7), color: rgb(jr.r, jr.g, jr.b), opacity: 0.9, ...(js ? { borderColor: rgb(js.r, js.g, js.b), borderWidth: 2 } : {}) }); }
    if (g.ornament?.kind === "star") { const sp = starPoints(g.ornament.at, g.ornament.r); const d = sp.map((q,i)=>`${i?"L":"M"}${q.x.toFixed(1)} ${(H-q.y).toFixed(1)}`).join("") + "Z"; page.drawSvgPath(d, { color: (()=>{ const c=hexRgb(branchStyle.starColor ?? "#ede7ff"); return rgb(c.r,c.g,c.b); })() }); }
    else if (g.ornament?.kind === "diamond") { const dp = diamondPoints(g.ornament.at, g.ornament.r); const d = dp.map((q,i)=>`${i?"L":"M"}${q.x.toFixed(1)} ${(H-q.y).toFixed(1)}`).join("") + "Z"; const dr = branchStyle.diamondColor ? hexRgb(branchStyle.diamondColor) : lineRgb; page.drawSvgPath(d, { color: rgb(dr.r, dr.g, dr.b) }); }
    else if (g.ornament) page.drawCircle({ x: g.ornament.at.x, y: H - g.ornament.at.y, size: g.ornament.r, color: rgb(lineRgb.r, lineRgb.g, lineRgb.b), opacity: 0.85 });
    if (g.shelf) strokePolyline([{ x: g.shelf.x1, y: H - g.shelf.y1 }, { x: g.shelf.x2, y: H - g.shelf.y2 }], hexRgb(connectorStroke(palette, assigns?.get(n.id), depths.get(n.id) ?? 0, branchStyle)), g.shelf.thickness ?? g.width, 1);
  }

  for (const link of state.links) {
    const a = getTopic(state, link.from);
    const b = getTopic(state, link.to);
    if (!a || !b || !visibleIds.has(a.id) || !visibleIds.has(b.id)) continue;
    const as = sizeOf(a);
    const bs = sizeOf(b);
    const p0 = { x: X(a.x + as.width / 2), y: H - Y(a.y + as.height) };
    const p2 = { x: X(b.x + bs.width / 2), y: H - Y(b.y + bs.height) };
    const p1 = { x: (p0.x + p2.x) / 2, y: H - Y(Math.max(a.y + as.height, b.y + bs.height) + 57) };
    const pts: Pt[] = [];
    for (let i = 0; i <= 32; i++) pts.push(quad(p0, p1, p2, i / 32));
    dashPolyline(pts, hexRgb(palette.root), 2);
  }

  const embeddedImages = new Map<number, Awaited<ReturnType<typeof doc.embedJpg>>>();
  for (const n of visible) {
    const bytes = opts.nodeImageBytes?.[n.id];
    if (bytes) { try { embeddedImages.set(n.id, await doc.embedJpg(bytes)); } catch { /* skip corrupt */ } }
  }

  for (const n of visible) {
    drawNode(n);
  }

  function drawNode(n: Topic) {
    const size = sizeOf(n);
    const x = X(n.x);
    const yTop = Y(n.y);
    const yBot = H - (yTop + size.height);
    const role = nodeRole(n, state);
    const root = role === "root";
    const paint0 = nodePaint(palette, root, assigns?.get(n.id), { style: opts.branchStyle, depth: depths.get(n.id) ?? 0, isLeaf: childrenOf(state, n.id).length === 0 });
    const onLine = onLineIds.has(n.id);
    const paint = onLine ? { ...paint0, text: palette.nodeText } : paint0;
    const nodeFillC = rgb(...Object.values(hexRgb(paint.fill)) as [number, number, number]);
    const nodeTextC = rgb(...Object.values(hexRgb(paint.text)) as [number, number, number]);
    const nodeStrokeC = rgb(...Object.values(hexRgb(paint.stroke)) as [number, number, number]);
    const primary = (n.text[lang] ?? Object.values(n.text)[0] ?? "").normalize("NFC");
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
    const subWrap2 = autoLike && !!branchStyle.subtitleWrap2;
    const subLinesArr = showSub && otherLang ? subtitleExportLines(n.text[otherLang].normalize("NFC"), availChars, subWrap2) : [];
    const blockH = primaryLines.length * 18 + subLinesArr.length * 14;
    const imgH = size.imageHeight ?? 0;
    const blockTop = yTop + imgH + Math.max(4, (size.height - imgH - blockH) / 2);
    const tiltDeg = labelTiltFor(branchStyle, opts.presetId ?? "", n, depths.get(n.id) ?? 0);
    // ADR 0128 geometric tilt: whole node rotated about its centre in screen
    // coords; PDF y-up negates the angle. Layout coords unchanged.
    const ctdx = x + size.width / 2, ctdy = yTop + size.height / 2;
    const rotPdf = (sx: number, syTop: number) => { const r = tiltDeg ? rotatePoint({ x: sx, y: syTop }, ctdx, ctdy, tiltDeg) : { x: sx, y: syTop }; return { x: r.x, y: H - r.y }; };
    const rotD = (d: string) => tiltDeg ? rotatePathPdfCoords(d, ctdx, H - ctdy, tiltDeg) : d;

    const sh = parseHardShadow(paint.shadow);
    if (!onLine && sh) { const sc = hexRgb(sh.color); page.drawSvgPath(rotD(paint.radii ? roundedRectPathAsym(x + sh.dx, yBot - sh.dy, size.width, size.height, [paint.radii[3], paint.radii[2], paint.radii[1], paint.radii[0]]) : roundedRectPath(x + sh.dx, yBot - sh.dy, size.width, size.height, topicShapeRadius(size.width, size.height, effShape))), { color: rgb(sc.r, sc.g, sc.b) }); }
    const glowM = !onLine ? /^0\s+0\s+([\d.]+)px\s+(rgba?\(([^)]+)\)|#([0-9a-fA-F]{3,8}))$/.exec(paint.shadow ?? "") : null;
    if (glowM) { const gc = glowM[3] ? hexRgb(glowM[3]) : (()=>{ const nums=(glowM[2].match(/[\d.]+/g)??[]).map(Number); return { r:(nums[0]??0)/255, g:(nums[1]??0)/255, b:(nums[2]??0)/255 }; })(); page.drawSvgPath(paint.radii ? roundedRectPathAsym(x - 5, yBot - 5, size.width + 10, size.height + 10, paint.radii.map((v) => v + 5) as [number, number, number, number]) : roundedRectPath(x - 5, yBot - 5, size.width + 10, size.height + 10, topicShapeRadius(size.width, size.height, effShape) + 5), { color: rgb(gc.r, gc.g, gc.b), opacity: 0.25 }); }
    if (!onLine) page.drawSvgPath(rotD(paint.radii ? roundedRectPathAsym(x, yBot, size.width, size.height, [paint.radii[3], paint.radii[2], paint.radii[1], paint.radii[0]]) : roundedRectPath(x, yBot, size.width, size.height, topicShapeRadius(size.width, size.height, effShape))), {
      color: nodeFillC,
      borderColor: nodeStrokeC,
      borderWidth: paint.width,
    });
    if (root && branchStyle.rootCaps) {
      const cc = hexRgb(branchStyle.rootCaps.color);
      for (const cap of rootCapsFor({ x, y: yTop, width: size.width, height: size.height }, branchStyle.rootCaps)) {
        const r = branchStyle.rootCaps.radius;
        page.drawSvgPath(roundedRectPathAsym(cap.x, H - (cap.y + cap.height), cap.width, cap.height, [paint.radii ? paint.radii[3] * 0 + r : r, r, r, r]), { color: rgb(cc.r, cc.g, cc.b) });
      }
    }

    if (root && branchStyle.orbRoot && branchStyle.orbDiameter && size.width === branchStyle.orbDiameter && size.height === branchStyle.orbDiameter) {
      const rc = hexRgb("#a56be8");
      page.drawCircle({ x: x + size.width/2, y: H - (yTop + size.height/2), size: size.width - 12, borderColor: rgb(rc.r, rc.g, rc.b), borderWidth: 1.5, borderOpacity: 0.6 });
    }
    const embedded = embeddedImages.get(n.id);
    if (embedded && imgH > 0) {
      page.drawImage(embedded, { x, y: H - (yTop + imgH), width: size.width, height: imgH });
    }
    if (hasCheckbox) {
      page.drawSvgPath(rotD(roundedRectPath(x + 10, H - (yTop + 12 + 14), 14, 14, 3)), {
        color: nodeFillC,
        borderColor: line,
        borderWidth: 1.5,
      });
      if (n.done) {
        const tick: Pt[] = [
          rotPdf(x + 13, yTop + 19),
          rotPdf(x + 17, yTop + 23),
          rotPdf(x + 22, yTop + 14),
        ];
        strokePolyline(tick, hexRgb(palette.root), 2, 1);
      }
    }

    if (n.icon) {
      const iconX = x + 12 + (hasCheckbox ? 20 : 0);
      const iconY = yTop + (size.height - 16) / 2;
      for (const seg of TOPIC_ICON_PATHS[n.icon]) {
        const pathStr = rotD(transformIconPath(seg.d, iconX, iconY, 16 / 24, H));
        if (seg.filled) {
          page.drawSvgPath(pathStr, { color: nodeTextC, borderColor: nodeTextC, borderWidth: 0 });
        } else {
          page.drawSvgPath(pathStr, { color: nodeFillC, borderColor: nodeTextC, borderWidth: 1.8 });
        }
      }
    }
    if (n.url) {
      const linkX = x + 12 + (hasCheckbox ? 20 : 0) + (n.icon ? 22 : 0);
      const iconY = yTop + (size.height - 16) / 2;
      for (const seg of LINK_ICON_PATHS) {
        const pathStr = rotD(transformIconPath(seg.d, linkX, iconY, 16 / 24, H));
        page.drawSvgPath(pathStr, { color: nodeFillC, borderColor: nodeTextC, borderWidth: 1.8 });
      }
    }
    primaryLines.forEach((line, i) => {
      const tp = rotPdf(textX, blockTop + 13 + i * 18);
      page.drawText(line, {
        x: tp.x,
        y: tp.y,
        size: role !== "leaf" ? 14 : 12, // ADR 0061/0067 leaf parity with SVG/canvas
        font,
        color: nodeTextC,
        // PDF page y-axis points up, so negate the screen/SVG tilt to match visually.
        ...(tiltDeg ? { rotate: degrees(-tiltDeg) } : {}),
      });
    });
    subLinesArr.forEach((line, i) => {
      const tp = rotPdf(textX, blockTop + primaryLines.length * 18 + 11 + i * 14);
      page.drawText(line, {
        x: tp.x,
        y: tp.y,
        ...(tiltDeg ? { rotate: degrees(-tiltDeg) } : {}),
        size: 11,
        font,
        color: paint.subColor ? rgb(...Object.values(hexRgb(paint.subColor)) as [number, number, number]) : nodeTextC,
        ...(paint.subColor ? {} : { opacity: 0.7 }),
      });
    });

    if (hasKids) {
      const kc = rotPdf(x + size.width - 11, yTop + size.height / 2);
      const cx = kc.x;
      const cy = kc.y;
      page.drawCircle({ x: cx, y: cy, size: 7, borderColor: nodeTextC, borderWidth: 1, borderOpacity: 0.7 });
      const glyph = n.collapsed ? "+" : "−";
      const gw = font.widthOfTextAtSize(glyph, 10);
      const gp = rotPdf(x + size.width - 11 - gw / 2, yTop + size.height / 2 + 3.5);
      page.drawText(glyph, { x: gp.x, y: gp.y, size: 10, font, color: nodeTextC, opacity: 0.7, ...(tiltDeg ? { rotate: degrees(-tiltDeg) } : {}) });
    }

    if (progress !== null) {
      if (tiltDeg) page.drawSvgPath(rotD(roundedRectPath(x + 12, H - (yTop + size.height - 6) - 3.5, progress * (size.width - 24), 3.5, 1.75)), { color: progC });
      else page.drawRectangle({
        x: x + 12,
        y: H - (yTop + size.height - 6) - 3.5,
        width: progress * (size.width - 24),
        height: 3.5,
        color: progC,
      });
    }
  }

  return doc.save();
}

/** PO-O10: text-outline PDF (Dàn ý), paginated A4, reusing the same pdf-lib
 *  + Be Vietnam Pro subset pipeline as buildMapPdf. Content model is the
 *  pure buildOutlineLines (collapsed/over-cap rows excluded). */
export async function buildOutlinePdf(state: MapState, opts: {
  title: string; lang: string; maxLevel: number;
  includeDef?: boolean; includeColor?: boolean;
  colorLabelOf?: import("./outline-export.ts").OutlineExportOptions["colorLabelOf"];
  defLabel?: string;
  hiddenLabel?: string;
}): Promise<Uint8Array> {
  const { buildOutlineLines, countOutlineHiddenByLevel } = await import("./outline-export.ts");
  const [{ PDFDocument, rgb }, fontkitMod] = await Promise.all([import("pdf-lib"), import("@pdf-lib/fontkit")]);
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkitMod.default);
  const font = await doc.embedFont(await (await fetch(basePathUrl("/fonts/BeVietnamPro-Regular.ttf"))).arrayBuffer(), { subset: true });
  doc.setTitle(opts.title);
  const W = 595, H = 842, M = 48, LH = 22;
  const ink = rgb(0.1, 0.1, 0.12), soft = rgb(0.35, 0.35, 0.4), accent = rgb(0.03, 0.35, 0.29);
  let page = doc.addPage([W, H]);
  let y = H - M;
  const newPage = () => { page = doc.addPage([W, H]); y = H - M; };
  const wrap = (text: string, size: number, maxW: number): string[] => {
    const out: string[] = []; let cur = "";
    for (const w of text.split(/\s+/).filter(Boolean)) {
      const next = cur ? `${cur} ${w}` : w;
      if (cur && font.widthOfTextAtSize(next, size) > maxW) { out.push(cur); cur = w; } else cur = next;
    }
    if (cur) out.push(cur);
    return out.length ? out : [""];
  };
  page.drawText(opts.title, { x: M, y, size: 18, font, color: ink }); y -= LH * 1.6;
  for (const line of buildOutlineLines(state, { lang: opts.lang, maxLevel: opts.maxLevel, includeDef: opts.includeDef, includeColor: opts.includeColor, colorLabelOf: opts.colorLabelOf })) {
    const x = M + line.indent * 18;
    const suffix = line.colorLabel ? `  [${line.colorLabel}]` : "";
    for (const seg of wrap(`${line.text}${suffix}`, line.indent === 0 ? 14 : 12, W - M - x)) {
      if (y < M + LH) newPage();
      page.drawText(seg, { x, y, size: line.indent === 0 ? 14 : 12, font, color: ink }); y -= LH;
    }
    if (line.def) {
      const label = opts.defLabel ? `${opts.defLabel}: ` : "";
      for (const seg of wrap(`${label}${line.def}`, 11, W - M - x - 12)) {
        if (y < M + LH) newPage();
        page.drawText(seg, { x: x + 12, y, size: 11, font, color: soft }); y -= 16;
      }
      y -= 2;
    }
    void accent;
  }
  const hidden = countOutlineHiddenByLevel(state, opts.maxLevel);
  if (hidden > 0 && opts.hiddenLabel) {
    if (y < M + LH) newPage();
    for (const seg of wrap(opts.hiddenLabel.replace("{n}", String(hidden)), 11, W - M * 2)) {
      if (y < M + LH) newPage();
      page.drawText(seg, { x: M, y, size: 11, font, color: soft }); y -= LH;
    }
  }
  return doc.save();
}
