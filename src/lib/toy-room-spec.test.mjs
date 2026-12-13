import assert from "node:assert/strict";
import { test } from "node:test";
import { builtinStylesheetById } from "./builtin-stylesheets.ts";
import { resolveDepthPaint } from "./branch-geometry.ts";
import { contrastRatio } from "./canvas-styles.ts";
import { nodePaint, parseHardShadow } from "./export-image.ts";
import { assignBranchColors } from "./style-sheet.ts";

const T = builtinStylesheetById("toy-room");
test("ADR 0124 Toy spec-exact palette/root/sub/selection hexes + PO-S8 contrast", () => {
  assert.deepEqual(T.branchColors.map(b=>b.bg), ["#d13329","#2f6fd6","#277d34","#7b4fc7"]); // #E8392E->#d13329, #38B24A->#277d34
  assert.deepEqual(T.branchColors.map(b=>b.tint), ["#ffd9d4","#d3e4fb","#d2f0d8","#e6dcf7"]);
  assert.deepEqual(T.branchColors.map(b=>b.text), ["#1b2a5e","#1b2a5e","#1b2a5e","#1b2a5e"]);
  assert.deepEqual([T.rootSolid.bg,T.rootSolid.text,T.rootSolid.border,T.rootSolid.borderWidth,T.rootSolid.shadow], ["#ffd21f","#1b2a5e","#1b2a5e",3,"0 4px 0 #1b2a5e"]);
  assert.equal(T.colors.bg, "#a9d4f5"); assert.equal(T.colors.subColor, "#4a5a8a");
  assert.equal(T.colors.selectionColor, "#b23f16"); // #FF5A1F->#b23f16
  assert.equal(T.branchStyle.specExact, true); assert.equal(T.branchStyle.fixedLine, true);
  assert.equal(T.branchStyle.jointColor, "#ffd21f"); assert.equal(T.branchStyle.jointStroke, "#1b2a5e");
  assert.equal(T.branchStyle.kneeShare, 0.55);
  for (const b of T.branchColors) {
    assert.ok(contrastRatio(b.bg, T.colors.bg) >= 3, `${b.bg} vs canvas ${contrastRatio(b.bg,T.colors.bg).toFixed(2)}`);
    assert.ok(contrastRatio("#1b2a5e", b.tint) >= 7, b.tint);
    assert.ok(contrastRatio("#1b2a5e", "#ffffff") >= 7);
  }
  assert.ok(contrastRatio(T.colors.selectionColor, T.colors.bg) >= 3, `selection vs canvas ${contrastRatio(T.colors.selectionColor,T.colors.bg).toFixed(2)}`);
  assert.ok(contrastRatio("#1b2a5e", "#ffd21f") >= 7);
});
test("ADR 0124 Toy depth paint: root r18/border3, d1 tint/border3/shadow, d2 border2.5 same size, leaf white/border2", () => {
  assert.deepEqual(resolveDepthPaint(T.branchStyle,0,false).radii, [18,18,18,18]);
  assert.equal(resolveDepthPaint(T.branchStyle,0,false).borderWidth, 3);
  const d1 = resolveDepthPaint(T.branchStyle,1,false);
  assert.deepEqual([d1.kind,d1.borderWidth,d1.shadow,d1.padding], ["tint",3,"0 3px 0 #1b2a5e",[10,18]]);
  const d2 = resolveDepthPaint(T.branchStyle,2,false);
  assert.deepEqual([d2.kind,d2.borderWidth], ["tint",2.5]); // PO: no 90% scale, only border -0.5
  assert.equal(d2.shadow, undefined);
  const leaf = resolveDepthPaint(T.branchStyle,2,true);
  assert.deepEqual([leaf.kind,leaf.borderWidth,leaf.padding], ["nodeBg",2,[8,14]]);
  assert.deepEqual(T.branchStyle.edgeWidthByDepth, {1:4,2:3.5,3:3,4:3,5:3,6:3});
});
test("ADR 0124 Toy export nodePaint: root gold/border/shadow, d1 tint, leaf white", () => {
  const c = T.colors;
  const pal = { ...c, rootSolid: T.rootSolid, subColor: c.subColor, selectionColor: c.selectionColor, sheet: { mode: T.mode, branchColors: T.branchColors, specExact: true } };
  const root = nodePaint(pal, true, undefined, { style: T.branchStyle, depth: 0, isLeaf: false });
  assert.deepEqual([root.fill,root.text,root.stroke,root.width], ["#ffd21f","#1b2a5e","#1b2a5e",3]);
  assert.deepEqual(parseHardShadow(root.shadow), { dx: 0, dy: 4, color: "#1b2a5e" }); // ADR 0128: parseHardShadow gains dx
  const nodes = [{id:1,parent:0},{id:2,parent:1},{id:3,parent:2}];
  const a = assignBranchColors(nodes, { id:"", nameVi:"", nameEn:"", mode:T.mode, colors:c, branchColors:T.branchColors, specExact:true }).get(2);
  const d1 = nodePaint(pal, false, a, { style: T.branchStyle, depth: 1, isLeaf: false });
  assert.deepEqual([d1.fill,d1.width], [a.tint,3]);
  assert.deepEqual(parseHardShadow(d1.shadow), { dx: 0, dy: 3, color: "#1b2a5e" });
  const leaf = nodePaint(pal, false, a, { style: T.branchStyle, depth: 2, isLeaf: true });
  assert.deepEqual([leaf.fill,leaf.width], ["#ffffff",2]);
});
