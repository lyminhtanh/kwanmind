import assert from "node:assert/strict";
import { test } from "node:test";
import { builtinStylesheetById } from "./builtin-stylesheets.ts";
import { resolveDepthPaint, rootCapsFor, connectorPath } from "./branch-geometry.ts";
import { contrastRatio } from "./canvas-styles.ts";
import { nodePaint, buildMapSvg } from "./export-image.ts";
import { assignBranchColors } from "./style-sheet.ts";

const L = builtinStylesheetById("lantern-night");
test("ADR 0125 Lantern palette/root/sub/selection hexes + R7 contrast (measured)", () => {
  assert.deepEqual(L.branchColors.map((b) => b.bg), ["#f5a04a", "#4fb6ae", "#e86f8b", "#8e86e6"]);
  assert.deepEqual(L.branchColors.map((b) => b.tint), ["#3b2616", "#12383a", "#4a1f2e", "#2a2650"]);
  assert.deepEqual([L.rootSolid.bg, L.rootSolid.text, L.rootSolid.shadow], ["#c8392f", "#fff3dc", "0 0 10px rgba(200,57,47,0.25)"]);
  assert.equal(L.colors.bg, "#1c1626"); assert.equal(L.colors.line, "#7c6a88");
  assert.equal(L.colors.subColor, "#bdae98");
  assert.deepEqual([L.colors.selectionColor, L.colors.selectionRing], ["#fff6e0", { width: 2, glow: true }]);
  assert.deepEqual(L.branchStyle.rootCaps, { color: "#f8ba7b", width: 20, height: 6, radius: 2 }); // #F5A04A lightened: 2.45 vs root -> 3.01
  assert.equal(L.branchStyle.leafBorderColor, "#6e6178"); // #5A4B66 lightened: 2.21 vs canvas -> 3.06
  for (const b of L.branchColors) {
    assert.ok(contrastRatio(b.bg, L.colors.bg) >= 3, `${b.bg} vs canvas`);
    assert.ok(contrastRatio("#f6ebd6", b.tint) >= 7, b.tint);
    assert.ok(contrastRatio("#bdae98", b.tint) >= 4.5, `sub on ${b.tint}`);
  }
  assert.ok(contrastRatio("#fff3dc", "#c8392f") >= 4.5);
  assert.ok(contrastRatio("#f6ebd6", "#2a2236") >= 7);
  assert.ok(contrastRatio("#bdae98", "#2a2236") >= 4.5);
  assert.ok(contrastRatio("#fff6e0", L.colors.bg) >= 3);
  assert.ok(contrastRatio("#7c6a88", L.colors.bg) >= 3);
  assert.ok(contrastRatio("#6e6178", L.colors.bg) >= 3);
  assert.ok(contrastRatio("#f8ba7b", "#c8392f") >= 3);
});
test("ADR 0125 Lantern depth paint: root r14, d1 r10/border1.5 tint, d2 r10/border1 tint no scale, leaf #2A2236/border1, edge 1.5 fixed line", () => {
  assert.deepEqual(resolveDepthPaint(L.branchStyle, 0, false).radii, [14, 14, 14, 14]);
  const d1 = resolveDepthPaint(L.branchStyle, 1, false);
  assert.deepEqual([d1.kind, d1.borderWidth, d1.radii, d1.shadow], ["tint", 1.5, [10, 10, 10, 10], undefined]);
  const d2 = resolveDepthPaint(L.branchStyle, 2, false);
  assert.deepEqual([d2.kind, d2.borderWidth, d2.radii, d2.shadow], ["tint", 1, [10, 10, 10, 10], undefined]); // PO: no 90% scale; border -0.5 only
  const leaf = resolveDepthPaint(L.branchStyle, 3, true);
  assert.deepEqual([leaf.kind, leaf.borderWidth, leaf.borderColor, leaf.radii], ["nodeBg", 1, "#6e6178", [8, 8, 8, 8]]);
  assert.deepEqual([L.branchStyle.edgeWidthByDepth[1], L.branchStyle.swagSag, L.branchStyle.beadDiameter, L.branchStyle.beadDepths, L.branchStyle.dashPattern, L.branchStyle.dashDepthsFrom], [1.5, [12, 30], 6, [1, 2], [3, 3], 3]);
});
test("ADR 0125 Lantern export nodePaint + caps geometry + PNG swag/dash/glow", () => {
  const c = L.colors;
  const pal = { ...c, rootSolid: L.rootSolid, sheet: { mode: L.mode, branchColors: L.branchColors, specExact: true } };
  const root = nodePaint(pal, true, undefined, { style: L.branchStyle, depth: 0, isLeaf: false });
  assert.deepEqual([root.fill, root.text, root.width, root.radii], ["#c8392f", "#fff3dc", 0, [14, 14, 14, 14]]);
  const nodes = [{ id: 1, parent: 0 }, { id: 2, parent: 1 }, { id: 3, parent: 2 }];
  const a = assignBranchColors(nodes, { id: "", nameVi: "", nameEn: "", mode: L.mode, colors: c, branchColors: L.branchColors, specExact: true }).get(2);
  const d1 = nodePaint(pal, false, a, { style: L.branchStyle, depth: 1, isLeaf: false });
  assert.deepEqual([d1.fill, d1.stroke, d1.width], [a.tint, a.bg, 1.5]);
  const leaf = nodePaint(pal, false, a, { style: L.branchStyle, depth: 3, isLeaf: true });
  assert.deepEqual([leaf.fill, leaf.stroke, leaf.width], ["#2a2236", "#6e6178", 1]);
  assert.deepEqual(rootCapsFor({ x: 100, y: 50, width: 200, height: 40 }, L.branchStyle.rootCaps),
    [{ x: 190, y: 47, width: 20, height: 6 }, { x: 190, y: 87, width: 20, height: 6 }]);
  assert.match(connectorPath({ p0: { x: 0, y: 0 }, p1: { x: 50, y: 20 }, p2: { x: 50, y: 20 }, p3: { x: 100, y: 0 }, width: 1.5, jitter: { len: 1, angDeg: 0, sag: 0.5 }, kind: "swag", swag: { c: { x: 50, y: 20 } } }), /Q50 20 100 0/);
  const state = {
    id: "m", title: { en: "M" }, langs: ["en"], nodes: [
      { id: 1, parent: 0, x: 0, y: 0, text: { en: "Root" }, done: null, color: null, collapsed: false },
      { id: 2, parent: 1, x: 300, y: 0, text: { en: "Child" }, done: null, color: null, collapsed: false },
      { id: 3, parent: 2, x: 600, y: 0, text: { en: "Leaf" }, done: null, color: null, collapsed: false },
      { id: 4, parent: 3, x: 900, y: 0, text: { en: "Deep" }, done: null, color: null, collapsed: false },
    ], links: [],
  };
  const svg = buildMapSvg(state, { lang: "en", maxLevel: 9, palette: pal, branchStyle: L.branchStyle, presetId: "lantern-night", defaultShape: L.defaultShape });
  assert.match(svg, /Q[\d.]+ [\d.]+ [\d.]+ [\d.]+/); // quadratic swag
  assert.match(svg, /stroke-dasharray="3 3"/); // tertiary dotted
  assert.match(svg, /feGaussianBlur/); // root glow
  assert.match(svg, /fill="#f8ba7b"/); // caps
});
