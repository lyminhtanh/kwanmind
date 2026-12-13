import assert from "node:assert/strict";
import { test } from "node:test";
import { builtinStylesheetById } from "./builtin-stylesheets.ts";
import { resolveDepthPaint, connectorGeometry } from "./branch-geometry.ts";
import { contrastRatio } from "./canvas-styles.ts";
import { nodePaint, buildMapSvg } from "./export-image.ts";
import { assignBranchColors } from "./style-sheet.ts";
import { nodeSizeFor } from "./node-size.ts";
const HQ = builtinStylesheetById("headquarters");
const topic=(id,parent,text)=>({id,parent,text:{en:text},done:null,icon:null,url:null,image:null,attachments:[],color:"neutral",shape:null,level:1,x:0,y:0,collapsed:false,notes:"",createdAt:0,updatedAt:0});
test("ADR 0127 HQ palette/root/sub/selection + R7 contrast (measured)",()=>{
  assert.deepEqual(HQ.branchColors.map(b=>b.bg),["#ffc83d","#5c9dff","#f0503a","#a56be8","#5cc15a"]);
  assert.deepEqual(HQ.branchColors.map(b=>b.tint),["#3a3010","#14284f","#4a1c16","#2c1a4f","#16381a"]);
  assert.deepEqual([HQ.rootSolid.bg,HQ.rootSolid.text],["#ede7ff","#16143a"]);
  assert.equal(HQ.colors.subColor,"#b4aee0");
  assert.deepEqual([HQ.colors.selectionColor,HQ.colors.selectionRing],["#ffffff",{width:2,glow:true,glowColor:"#a56be8"}]);
  assert.equal(HQ.branchStyle.leafBorderColor,"#5e59b8"); // spec #4A4690 2.15 vs canvas -> x1.28 = 3.01
  for(const b of HQ.branchColors){
    assert.ok(contrastRatio(b.bg,HQ.colors.bg)>=3,b.bg);
    assert.ok(contrastRatio("#f0ecff",b.tint)>=4.5,b.tint);
    assert.ok(contrastRatio("#b4aee0",b.tint)>=4.5,"sub "+b.tint);
  }
  assert.ok(contrastRatio("#16143a","#ede7ff")>=4.5);
  assert.ok(contrastRatio("#f0ecff","#221f52")>=4.5);
  assert.ok(contrastRatio("#b4aee0","#221f52")>=4.5);
  assert.ok(contrastRatio("#ffffff",HQ.colors.bg)>=3);
  assert.ok(contrastRatio("#6f6bb0",HQ.colors.bg)>=3);
  assert.ok(contrastRatio("#5e59b8",HQ.colors.bg)>=3);
});
test("ADR 0127 HQ depth paint: d1 1.5 tint glow, d2 1 tint same size no glow, leaf nodeBg border1",()=>{
  const d1=resolveDepthPaint(HQ.branchStyle,1,false);
  assert.deepEqual([d1.kind,d1.borderWidth],["tint",1.5]);
  assert.equal(HQ.branchStyle.glowByDepth[1],"branch");
  const d2=resolveDepthPaint(HQ.branchStyle,2,false);
  assert.deepEqual([d2.kind,d2.borderWidth],["tint",1]); // no 90% scale: sizing untouched
  assert.equal(HQ.branchStyle.glowByDepth[2],undefined);
  const leaf=resolveDepthPaint(HQ.branchStyle,3,true);
  assert.deepEqual([leaf.kind,leaf.borderWidth,leaf.borderColor],["nodeBg",1,"#5e59b8"]);
  assert.deepEqual([HQ.branchStyle.edgeWidthByDepth[1],HQ.branchStyle.edgeWidthByDepth[3]],[1.5,1.5]);
});
test("ADR 0127 HQ conditional orb sizing: <=12 chars 44x44, >12 pill sized",()=>{
  const short=nodeSizeFor(topic(1,0,"HQ"),{primaryLang:"en",orbDiameter:44,orbMaxChars:12});
  assert.deepEqual([short.width,short.height],[44,44]);
  const long=nodeSizeFor(topic(1,0,"A very long root title here"),{primaryLang:"en",orbDiameter:44,orbMaxChars:12});
  assert.ok(long.width>44 && long.height>=38);
  const off=nodeSizeFor(topic(1,0,"HQ"),{primaryLang:"en"});
  assert.ok(off.width>=200);
});
test("ADR 0127 HQ star: primary only, r2.5 at exact midpoint",()=>{
  for(let id=100;id<200;id++){
    const g=connectorGeometry({parent:{x:0,y:0,width:100,height:40},child:{x:220,y:90,width:120,height:44},mode:"auto",childId:id,descendantCount:0,style:HQ.branchStyle,presetId:"headquarters",childDepth:1,isLeaf:false});
    assert.equal(g.width,1.5); assert.equal(g.kind,"straight");
    assert.equal(g.ornament.r,2.5);
    assert.ok(Math.abs(g.ornament.at.x-(g.p0.x+g.p3.x)/2)<1e-9 && Math.abs(g.ornament.at.y-(g.p0.y+g.p3.y)/2)<1e-9);
    const deep=connectorGeometry({parent:{x:0,y:0,width:100,height:40},child:{x:220,y:90,width:120,height:44},mode:"auto",childId:id,descendantCount:0,style:HQ.branchStyle,presetId:"headquarters",childDepth:2,isLeaf:false});
    assert.equal(deep.ornament,undefined);
  }
});
test("ADR 0127 HQ export paint: d1 glow branch colour, root solid",()=>{
  const c=HQ.colors; const pal={...c,rootSolid:HQ.rootSolid,sheet:{mode:HQ.mode,branchColors:HQ.branchColors,specExact:true}};
  const root=nodePaint(pal,true,undefined,{style:HQ.branchStyle,depth:0,isLeaf:false});
  assert.deepEqual([root.fill,root.text,root.width],["#ede7ff","#16143a",0]);
  const nodes=[{id:1,parent:0},{id:2,parent:1}];
  const a=assignBranchColors(nodes,{id:"",nameVi:"",nameEn:"",mode:HQ.mode,colors:c,branchColors:HQ.branchColors,specExact:true}).get(2);
  const d1=nodePaint(pal,false,a,{style:HQ.branchStyle,depth:1,isLeaf:false});
  assert.equal(d1.fill,a.tint); assert.equal(d1.stroke,a.bg); assert.equal(d1.width,1.5);
  assert.match(d1.shadow,/^0 0 12px rgba\(/);
  const state={id:"m",name:"t",langs:["en"],nodes:[{...topic(1,0,"HQ"),x:0,y:0},{...topic(2,1,"Child"),x:300,y:0,level:2}],links:[],labels:[]};
  const svg=buildMapSvg(state,{lang:"en",maxLevel:9,palette:pal,branchStyle:HQ.branchStyle,presetId:"headquarters",defaultShape:HQ.defaultShape,layout:"auto"});
  assert.match(svg,/EDE7FF|#ede7ff/);
  assert.match(svg,/165,107,232,0\.6|165,107,232/); // inner ring (SVG may use rgba form)
});
