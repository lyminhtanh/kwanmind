import assert from "node:assert/strict";
import { test } from "node:test";
import { builtinStylesheetById } from "./builtin-stylesheets.ts";
import { connectorGeometry, shelfSegment, jitterFor } from "./branch-geometry.ts";
import { contrastRatio } from "./canvas-styles.ts";

const M = builtinStylesheetById("meadow-wind");
test("ADR 0122 Meadow spec-exact palette/root/sub/selection hexes", () => {
  assert.deepEqual(M.branchColors.map(b=>b.bg), ["#558e51","#4a90b8","#b77251","#ae8625"]);
  assert.deepEqual(M.branchColors.map(b=>b.tint), ["#ddebd3","#d6e9f2","#f9e0d2","#f7ebc4"]);
  assert.equal(M.rootSolid.bg, "#2f6b5e"); assert.equal(M.rootSolid.text, "#fffdf2");
  assert.equal(M.colors.subColor, "#5b6b61"); assert.equal(M.colors.selectionColor, "#e4572e");
  assert.equal(M.branchStyle.specExact, true);
  assert.equal(M.branchStyle.fillByDepth[1], "tint"); assert.equal(M.branchStyle.fillByDepth[2], "tint");
  assert.equal(M.branchStyle.fillByDepth[3], "none"); assert.equal(M.branchStyle.leafFill, "none");
  assert.equal(M.branchStyle.borderWidthByDepth[2], M.branchStyle.borderWidthByDepth[1]-0.5);
  for (const b of M.branchColors) {
    assert.ok(contrastRatio(b.bg, M.colors.bg) >= 3, b.bg);
    assert.ok(contrastRatio(M.colors.nodeText, b.tint) >= 7, b.tint);
  }
  assert.ok(contrastRatio(M.colors.selectionColor, M.colors.bg) >= 3);
  assert.ok(contrastRatio(M.colors.subColor, M.colors.bg) >= 4.5);
  assert.ok(contrastRatio(M.rootSolid.text, M.rootSolid.bg) >= 4.5);
});
test("ADR 0122 Meadow edge widths by depth + shelf 2px/min60 horizontal, tertiary 1.5 text+8", () => {
  const base={parent:{x:0,y:0,width:100,height:40},child:{x:300,y:80,width:120,height:40},mode:"auto",childId:7,descendantCount:0,style:M.branchStyle,presetId:"meadow-wind",labelOnLine:true};
  assert.equal(connectorGeometry({...base,childDepth:2}).width, 2.5);
  assert.equal(connectorGeometry({...base,childDepth:3}).width, 1.5);
  const s1=connectorGeometry({...base,child:{...base.child,width:60},childDepth:1}).shelf;
  assert.equal(s1.thickness,2); assert.ok(s1.x2-s1.x1>=60); assert.equal(s1.y1,s1.y2);
  const s3=connectorGeometry({...base,childDepth:3}).shelf;
  assert.equal(s3.thickness,1.5); assert.equal(s3.y1,s3.y2);
  const direct=shelfSegment({x:0,y:0,width:120,height:40}, jitterFor("meadow-wind",7), {thickness:1.5,minWidth:8,pad:8,horizontal:true});
  assert.equal(direct.x2-direct.x1, 104); // (120-24)+8 = text+8 approx
});
