import assert from "node:assert/strict";
import { test } from "node:test";
import { builtinStylesheetById } from "./builtin-stylesheets.ts";
import { resolveDepthPaint, connectorGeometry } from "./branch-geometry.ts";
import { contrastRatio } from "./canvas-styles.ts";
import { nodePaint, buildMapSvg } from "./export-image.ts";
import { assignBranchColors } from "./style-sheet.ts";

const R = builtinStylesheetById("royal-twilight");
test("ADR 0126 Royal palette/root/sub/selection hexes + R7 contrast (measured)", () => {
  assert.deepEqual(R.branchColors.map((b) => b.bg), ["#f28ab2", "#7cc8f2", "#4fc9a0", "#a98bff"]);
  assert.deepEqual(R.branchColors.map((b) => b.tint), ["#3d2150", "#153a5c", "#123d3a", "#2b2260"]);
  assert.deepEqual([R.rootSolid.bg, R.rootSolid.text], ["#f2c14e", "#121c4a"]);
  assert.equal(R.colors.bg, "#121c4a"); assert.equal(R.colors.line, "#c9a94b");
  assert.equal(R.colors.subColor, "#b8c0e6");
  assert.deepEqual([R.colors.selectionColor, R.colors.selectionRing], ["#ffffff", { width: 2, glow: true, glowColor: "#f2c14e" }]);
  assert.equal(R.branchStyle.leafBorderColor, "#5c6bb1"); // spec #4A5BA8 lightened 10%: 2.60 vs canvas -> 3.25
  for (const b of R.branchColors) {
    assert.ok(contrastRatio(b.bg, R.colors.bg) >= 3, `${b.bg} vs canvas`);
    assert.ok(contrastRatio("#fff7e0", b.tint) >= 4.5, b.tint);
    assert.ok(contrastRatio("#b8c0e6", b.tint) >= 4.5, `sub on ${b.tint}`);
  }
  assert.ok(contrastRatio("#121c4a", "#f2c14e") >= 4.5);
  assert.ok(contrastRatio("#fff7e0", "#1f2c6b") >= 4.5);
  assert.ok(contrastRatio("#b8c0e6", "#1f2c6b") >= 4.5);
  assert.ok(contrastRatio("#ffffff", R.colors.bg) >= 3);
  assert.ok(contrastRatio("#f2c14e", R.colors.bg) >= 3);
  assert.ok(contrastRatio("#c9a94b", R.colors.bg) >= 3);
  assert.ok(contrastRatio("#5c6bb1", R.colors.bg) >= 3);
});
test("ADR 0126 Royal depth paint: root arched 22/4 no border, d1 13/border1.5 tint, d2 11/border1 tint same size, leaf 9/#1F2C6B/border1, edge 1.2 fixed", () => {
  assert.deepEqual(resolveDepthPaint(R.branchStyle, 0, false).radii, [22, 22, 4, 4]);
  const d1 = resolveDepthPaint(R.branchStyle, 1, false);
  assert.deepEqual([d1.kind, d1.borderWidth, d1.radii, d1.shadow], ["tint", 1.5, [13, 13, 3, 3], undefined]);
  const d2 = resolveDepthPaint(R.branchStyle, 2, false);
  assert.deepEqual([d2.kind, d2.borderWidth, d2.radii, d2.shadow], ["tint", 1, [11, 11, 3, 3], undefined]); // PO: no 90% scale; border -0.5 only
  const leaf = resolveDepthPaint(R.branchStyle, 3, true);
  assert.deepEqual([leaf.kind, leaf.borderWidth, leaf.borderColor, leaf.radii], ["nodeBg", 1, "#5c6bb1", [9, 9, 2, 2]]);
  assert.deepEqual([R.branchStyle.edgeWidthByDepth[1], R.branchStyle.edgeWidthByDepth[2], R.branchStyle.wMax], [1.2, 1.2, 1.2]);
});
test("ADR 0126 Royal ornaments: single seed ~30% curl r8 / ~30% diamond 7px, never both, plain rest", () => {
  let curl = 0, dia = 0, plain = 0;
  for (let id = 100; id < 1100; id++) {
    const g = connectorGeometry({ parent: { x: 0, y: 0, width: 100, height: 40 }, child: { x: 220, y: 90, width: 120, height: 44 }, mode: "auto", childId: id, descendantCount: 0, style: R.branchStyle, presetId: "royal-twilight", childDepth: 1, isLeaf: false });
    assert.ok(!(g.curl && g.ornament?.kind === "diamond"), `both on ${id}`);
    assert.equal(g.width, 1.2);
    if (g.curl) { curl++; assert.equal(g.curl.r, 8); } else if (g.ornament?.kind === "diamond") { dia++; assert.equal(g.ornament.r, 3.5); } else plain++;
  }
  assert.ok(curl / 1000 > 0.2 && curl / 1000 < 0.4, `curl share ${curl}`);
  assert.ok(dia / 1000 > 0.2 && dia / 1000 < 0.4, `diamond share ${dia}`);
  assert.ok(plain > 300);
});
test("ADR 0126 Royal export nodePaint + PNG root gold/diamond gold", () => {
  const c = R.colors;
  const pal = { ...c, rootSolid: R.rootSolid, sheet: { mode: R.mode, branchColors: R.branchColors, specExact: true } };
  const root = nodePaint(pal, true, undefined, { style: R.branchStyle, depth: 0, isLeaf: false });
  assert.deepEqual([root.fill, root.text, root.width, root.radii], ["#f2c14e", "#121c4a", 0, [22, 22, 4, 4]]);
  const nodes = [{ id: 1, parent: 0 }, { id: 2, parent: 1 }, { id: 3, parent: 2 }];
  const a = assignBranchColors(nodes, { id: "", nameVi: "", nameEn: "", mode: R.mode, colors: c, branchColors: R.branchColors, specExact: true }).get(2);
  const d1 = nodePaint(pal, false, a, { style: R.branchStyle, depth: 1, isLeaf: false });
  assert.deepEqual([d1.fill, d1.stroke, d1.width], [a.tint, a.bg, 1.5]);
  const leaf = nodePaint(pal, false, a, { style: R.branchStyle, depth: 3, isLeaf: true });
  assert.deepEqual([leaf.fill, leaf.stroke, leaf.width], ["#1f2c6b", "#5c6bb1", 1]);
  const state = { id: "m", title: { en: "M" }, langs: ["en"], nodes: [
    { id: 1, parent: 0, x: 0, y: 0, text: { en: "Root" }, done: null, color: null, collapsed: false },
    { id: 200, parent: 1, x: 300, y: 0, text: { en: "Child" }, done: null, color: null, collapsed: false },
  ], links: [] };
  const svg = buildMapSvg(state, { lang: "en", maxLevel: 9, palette: pal, branchStyle: R.branchStyle, presetId: "royal-twilight", defaultShape: R.defaultShape });
  assert.match(svg, /#f2c14e/);
});
