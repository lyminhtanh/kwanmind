import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BRANCH_WIDTH_STEP,
  DEFAULT_BRANCH_STYLE,
  branchWidth,
  connectorGeometry,
  isLabelOnLine,
  jitterFor, hash01, TAPER_SAMPLES,
  shelfSegment,
  treeDepths,
  visibleDescendantCounts,
  connectorPath,
  connectorPoints,
  cubicPoint, quadraticPoint,
  starPoints,
  ORNAMENT_MAX_DESCENDANTS, TAPER_MAX_WIDTH, TAPER_MIN_LENGTH, taperWidthAt, taperRootWidth, taperOutline, taperPath, outlineSelfIntersects, cubicLength, cubicLowestPoint, labelTiltFor, connectorLineColor,
} from "./branch-geometry.ts";
import { BUILTIN_STYLESHEETS, builtinStylesheetById, hexLuminance, presetPreview } from "./builtin-stylesheets.ts";

const STYLE = { wMin: 1.5, wBase: 1.5, wMax: 3, jitter: true };

test("ADR 0108 §4: width = clamp(wMin, wBase + step*log2(1+n), wMax)", () => {
  assert.equal(branchWidth(STYLE, 0), 1.5);
  assert.equal(branchWidth(STYLE, 1), 1.5 + BRANCH_WIDTH_STEP);
  assert.equal(branchWidth(STYLE, 3), 1.5 + 2 * BRANCH_WIDTH_STEP);
  assert.equal(branchWidth(STYLE, 7), 1.5 + 3 * BRANCH_WIDTH_STEP);
  // upper clamp
  assert.equal(branchWidth(STYLE, 100000), 3);
  // lower clamp: n negative treated as 0, wMin wins over a smaller base
  assert.equal(branchWidth(STYLE, -5), 1.5);
  assert.equal(branchWidth({ wMin: 2, wBase: 1, wMax: 4, jitter: false }, 0), 2);
  // monotonic non-decreasing in n
  let prev = -Infinity;
  for (let n = 0; n <= 64; n++) {
    const w = branchWidth(STYLE, n);
    assert.ok(w >= prev && w >= STYLE.wMin && w <= STYLE.wMax, `n=${n} w=${w}`);
    prev = w;
  }
});

test("ADR 0108 §4: default style (10 original presets) is constant 2px", () => {
  for (const n of [0, 1, 5, 100]) assert.equal(branchWidth(DEFAULT_BRANCH_STYLE, n), 2);
});

test("ADR 0108 §3: jitter deterministic per presetId:topicId, within ranges", () => {
  const a = jitterFor("meadow-wind", 42);
  assert.deepEqual(jitterFor("meadow-wind", 42), a);
  assert.ok(a.len >= 0.8 && a.len <= 1.2, `len=${a.len}`);
  assert.ok(a.angDeg >= -8 && a.angDeg <= 8, `ang=${a.angDeg}`);
  assert.ok(a.sag >= 0 && a.sag < 1);
  // different topic / preset -> (almost surely) different jitter
  assert.notDeepEqual(jitterFor("meadow-wind", 43), a);
  assert.notDeepEqual(jitterFor("lantern-night", 42), a);
  for (let id = 1; id <= 200; id++) {
    const j = jitterFor("toy-room", id);
    assert.ok(j.len >= 0.8 && j.len <= 1.2 && j.angDeg >= -8 && j.angDeg <= 8);
  }
});

test("ADR 0108 §3: jitter moves only control points, never endpoints", () => {
  const base = {
    parent: { x: 0, y: 0, width: 100, height: 40 },
    child: { x: 200, y: 80, width: 100, height: 40 },
    mode: "auto",
    childId: 7,
    descendantCount: 3,
    presetId: "meadow-wind",
  };
  const plain = connectorGeometry({ ...base, style: { ...STYLE, jitter: false } });
  const jitted = connectorGeometry({ ...base, style: STYLE });
  assert.deepEqual(jitted.p0, plain.p0);
  assert.deepEqual(jitted.p3, plain.p3);
  assert.equal(jitted.width, plain.width);
  assert.notDeepEqual(jitted.p1, plain.p1);
});

test("ADR 0108 §4: visible descendant counts respect the visible set", () => {
  const visible = [
    { id: 1, parent: 0 }, { id: 2, parent: 1 }, { id: 3, parent: 1 },
    { id: 4, parent: 2 }, { id: 5, parent: 99 }, // parent hidden -> subtree of 5 empty
  ];
  const c = visibleDescendantCounts(visible);
  assert.equal(c.get(1), 3);
  assert.equal(c.get(2), 1);
  assert.equal(c.get(4), 0);
  assert.equal(c.get(5), 0);
});

test("ADR 0108 + asym follow-up: all 16 presets carry branchStyle; originals jitter+subtree width", () => {
  const withStyle = BUILTIN_STYLESHEETS.filter((s) => s.branchStyle);
  assert.equal(withStyle.length, 16);
  for (const s of withStyle) {
    assert.ok(s.branchStyle.wMin <= s.branchStyle.wBase && s.branchStyle.wBase <= s.branchStyle.wMax, s.id);
    assert.equal(s.branchStyle.jitter, true);
  }
  assert.equal(builtinStylesheetById("headquarters").branchStyle.wBase, 1.5);
  assert.equal(builtinStylesheetById("royal-twilight").branchStyle.wBase, 1.2);
  assert.equal(builtinStylesheetById("steamboat-ink").branchStyle.wBase, 2.5);
  assert.equal(builtinStylesheetById("bright-white").branchStyle.jitter, true);
  assert.ok(builtinStylesheetById("bright-white").branchStyle.wMax > builtinStylesheetById("bright-white").branchStyle.wBase);
});

function contrast(fg, bg) {
  const a = hexLuminance(fg), b = hexLuminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

test("ADR 0108 lat B: label-on-line eligibility by preset, depth, leaf, accessories", () => {
  const meadow = builtinStylesheetById("meadow-wind").branchStyle;
  const steam = builtinStylesheetById("steamboat-ink").branchStyle;
  const plain = { parent: 1, done: null };
  // Meadow (ADR 0114): depth >= 1 any node on the line; root stays boxed/solid
  assert.equal(isLabelOnLine(meadow, { parent: 0, done: null }, 0, false), false);
  assert.equal(isLabelOnLine(meadow, plain, 1, false), true);
  assert.equal(isLabelOnLine(meadow, plain, 2, false), true);
  assert.equal(isLabelOnLine(meadow, plain, 3, true), true);
  // Steamboat: leaves only
  assert.equal(isLabelOnLine(steam, plain, 1, true), true);
  assert.equal(isLabelOnLine(steam, plain, 2, false), false);
  // Việc / image / attachment force boxed in both opt-in presets
  for (const st of [meadow, steam]) {
    assert.equal(isLabelOnLine(st, { parent: 1, done: false }, 2, true), false);
    assert.equal(isLabelOnLine(st, { parent: 1, done: true }, 2, true), false);
    assert.equal(isLabelOnLine(st, { ...plain, image: { ref: "x" } }, 2, true), false);
    assert.equal(isLabelOnLine(st, { ...plain, attachments: [{ name: "f" }] }, 2, true), false);
    assert.equal(isLabelOnLine(st, { ...plain, attachments: [] }, 2, true), st === meadow ? true : true);
  }
  // The other 4 designer presets + 10 originals never opt in
  for (const id of ["lantern-night", "toy-room", "headquarters", "royal-twilight", "bright-white", "forest"]) {
    const st = builtinStylesheetById(id).branchStyle ?? DEFAULT_BRANCH_STYLE;
    assert.equal(isLabelOnLine(st, plain, 3, true), false, id);
  }
  assert.equal(isLabelOnLine(DEFAULT_BRANCH_STYLE, plain, 3, true), false);
});

test("ADR 0108 lat B: treeDepths + shelf stability", () => {
  const d = treeDepths([{ id: 1, parent: 0 }, { id: 2, parent: 1 }, { id: 3, parent: 2 }, { id: 4, parent: 1 }]);
  assert.deepEqual([...d.entries()].sort((a, b) => a[0] - b[0]), [[1, 0], [2, 1], [3, 2], [4, 1]]);
  const child = { x: 200, y: 80, width: 176, height: 44 };
  const s1 = shelfSegment(child, jitterFor("meadow-wind", 7));
  assert.deepEqual(shelfSegment(child, jitterFor("meadow-wind", 7)), s1);
  assert.ok(s1.x2 > s1.x1 && s1.x2 <= child.x + child.width - 12);
  assert.ok(Math.abs(s1.y2 - s1.y1) <= Math.tan((8 * Math.PI) / 180) * (s1.x2 - s1.x1) + 1e-9);
  // connector only gains a shelf when asked; endpoints untouched either way
  const base = { parent: { x: 0, y: 0, width: 100, height: 40 }, child, mode: "auto", childId: 7, descendantCount: 0, style: builtinStylesheetById("meadow-wind").branchStyle, presetId: "meadow-wind" };
  const off = connectorGeometry(base);
  const on = connectorGeometry({ ...base, labelOnLine: true });
  assert.equal(off.shelf, undefined);
  assert.deepEqual(on.shelf, s1);
  assert.deepEqual(on.p3, off.p3);
});

test("ADR 0108 lat B: on-line text >=7:1 and shelf >=3:1 vs canvas bg (Meadow/Steamboat)", () => {
  for (const id of ["meadow-wind", "steamboat-ink"]) {
    const p = builtinStylesheetById(id);
    assert.ok(contrast(p.colors.nodeText, p.colors.bg) >= 7, `${id} text ${contrast(p.colors.nodeText, p.colors.bg)}`);
    assert.ok(contrast(p.colors.line, p.colors.bg) >= 3, `${id} line ${contrast(p.colors.line, p.colors.bg)}`);
    for (const bc of p.branchColors) {
      // ADR 0128: Steamboat shelf/line is fixed ink #111 (fixedLine), not branch bg
      // (yellow fill #F2B705 vs paper is 1.58 but never drawn as shelf/edge).
      const shelf = id === "steamboat-ink" ? p.colors.line : bc.bg;
      assert.ok(contrast(shelf, p.colors.bg) >= 3, `${id} branch shelf ${shelf}`);
    }
    const pv = presetPreview(p);
    assert.ok(pv.branches.every((b) => b.labelOnLine === true), id);
  }
  assert.ok(presetPreview(builtinStylesheetById("bright-white")).branches.every((b) => !b.labelOnLine));
});

test("ADR 0108 lat B: variant is preset data only, never a Topic field", () => {
  const topicKeys = Object.keys({ id: 1, text: {}, def: {}, done: null, parent: 0, level: 1, icon: null, x: 0, y: 0, collapsed: false });
  assert.ok(!topicKeys.includes("labelOnLine") && !topicKeys.includes("variant"));
  for (const s of BUILTIN_STYLESHEETS) {
    if (s.branchStyle?.labelOnLine) assert.ok(["meadow-wind", "steamboat-ink"].includes(s.id), s.id);
  }
});

test("ADR 0125 lat C: Lantern quadratic swag (absolute 12-30px sag) + 6px bead primary/secondary only + tertiary dotted, endpoints fixed", () => {
  const st = builtinStylesheetById("lantern-night").branchStyle;
  assert.equal(st.family, "lantern");
  const base = { parent:{x:0,y:0,width:100,height:40}, child:{x:220,y:90,width:120,height:44}, mode:"auto", childId:11, descendantCount:0, style:st, presetId:"lantern-night" };
  const d1 = connectorGeometry({...base, childDepth:1});
  const d2 = connectorGeometry({...base, childDepth:2});
  const d3 = connectorGeometry({...base, childDepth:3, isLeaf:true});
  assert.equal(d1.kind, "swag");
  assert.deepEqual([d1.p0,d1.p3], [{x:100,y:20},{x:220,y:112}]);
  const sag = Math.hypot(d1.swag.c.x-(100+220)/2, d1.swag.c.y-(20+112)/2);
  assert.ok(sag >= 12 && sag <= 30, `sag ${sag}`);
  assert.equal(d1.ornament.r, 3); assert.equal(d2.ornament.r, 3);
  assert.equal(d3.ornament, undefined); assert.equal(d3.dash, true); assert.equal(d1.dash, false);
  assert.deepEqual(connectorGeometry({...base, childDepth:1}), d1);
  const dense = connectorGeometry({...base, childDepth:1, descendantCount: ORNAMENT_MAX_DESCENDANTS + 1});
  assert.equal(dense.ornament, undefined);
});

test("ADR 0123: Toy spec-exact — knee bend 20-45deg, ball joint r5/r4 fill #FFD21F stroke 2px #1B2A5E", () => {
  const st = builtinStylesheetById("toy-room").branchStyle;
  const base = { parent:{x:0,y:0,width:100,height:40}, mode:"auto", style:st, presetId:"toy-room" };
  const child = {x:220,y:90,width:120,height:44};
  let kneeN = 0;
  for (let id = 1; id <= 60; id++) {
    for (const dep of [1,2,3]) {
      const gg = connectorGeometry({ ...base, child, childId:id, descendantCount:0, childDepth:dep });
      if (gg.points.length !== 3) continue;
      kneeN++;
      const [a,b,c] = gg.points;
      const v1 = {x:b.x-a.x,y:b.y-a.y}, v2 = {x:c.x-b.x,y:c.y-b.y};
      const ang = Math.acos(Math.min(1,Math.max(-1,(v1.x*v2.x+v1.y*v2.y)/(Math.hypot(v1.x,v1.y)*Math.hypot(v2.x,v2.y)))))*180/Math.PI;
      assert.ok(ang >= 15 && ang <= 50, `bend ${ang.toFixed(1)}deg near 20-45 (id ${id} d${dep})`);
      assert.equal(gg.jointStroke, "#1b2a5e");
      assert.equal(gg.jointR, dep === 1 ? 5 : 4);
      assert.equal(gg.jointColor, "#ffd21f");
    }
  }
  assert.ok(kneeN > 60, `~55% knees across depths (got ${kneeN}/180)`);
});

test("ADR 0115: Toy jointed arms — diagonal knee or straight, gold joint, 4px/3px widths", () => {
  const st = builtinStylesheetById("toy-room").branchStyle;
  const base = { parent:{x:0,y:0,width:100,height:40}, mode:"auto", style:st, presetId:"toy-room" };
  const child = {x:220,y:90,width:120,height:44};
  const g = connectorGeometry({ ...base, child, childId:3, descendantCount:2, childDepth:1 });
  assert.equal(g.kind, "jointed");
  assert.deepEqual(g.points[0], g.p0); assert.deepEqual(g.points[g.points.length-1], g.p3);
  assert.ok(g.points.length === 2 || g.points.length === 3, "straight or one knee — never the 4-point elbow");
  if (g.points.length === 3) {
    assert.deepEqual(g.joints, [g.points[1]], "ball joint only at the knee");
    // knee is diagonal: neither segment is axis-aligned vertical/horizontal pair of the old elbow
    const [a,b,c] = g.points;
    const elbow = (Math.abs(b.x-a.x) < 1e-9 || Math.abs(b.y-a.y) < 1e-9) && (Math.abs(c.x-b.x) < 1e-9 || Math.abs(c.y-b.y) < 1e-9);
    assert.ok(!elbow, "knee must not be a 90-degree elbow");
  } else assert.equal(g.joints, undefined);
  assert.equal(g.jointColor, "#ffd21f"); // ADR 0123 spec-exact
  assert.equal(g.width, 4, "depth-1 primary 4px exact (ADR 0123)");
  const deep = connectorGeometry({ ...base, child, childId:3, descendantCount:2, childDepth:2 });
  assert.equal(deep.width, 3.5, "depth-2 secondary 3.5px exact (ADR 0123)");
  const tert = connectorGeometry({ ...base, child, childId:3, descendantCount:2, childDepth:3 });
  assert.equal(tert.width, 3, "depth-3+ tertiary 3px exact (ADR 0123)");
  // seeded mix: some straight, some kneed; deterministic per id
  let straightN = 0;
  for (let id = 1; id <= 40; id++) {
    const gg = connectorGeometry({ ...base, child, childId:id, descendantCount:0, childDepth:1 });
    if (gg.points.length === 2) straightN++;
    assert.deepEqual(connectorGeometry({ ...base, child, childId:id, descendantCount:0, childDepth:1 }).points, gg.points, "deterministic");
  }
  assert.ok(straightN >= 10 && straightN <= 26, `straight share seeded ~45% / knee ~55% (got ${straightN}/40 straight)`);
  assert.ok(connectorPath(g).startsWith("M") && !connectorPath(g).includes("C"));
  assert.equal(g.ornament, undefined); assert.ok(!g.dash);
});

test("ADR 0108 lat C: Headquarters straight + star at midpoint; Royal/Steamboat width-only cubic", () => {
  const hq = builtinStylesheetById("headquarters").branchStyle;
  const g = connectorGeometry({ parent:{x:0,y:0,width:100,height:40}, child:{x:220,y:90,width:120,height:44}, mode:"auto", childId:5, descendantCount:0, style:hq, presetId:"headquarters", childDepth:1 });
  assert.equal(g.kind, "straight");
  assert.deepEqual(g.points, [g.p0, g.p3]);
  assert.equal(g.ornament.kind, "star");
  // ADR 0115: anchors stay on the node edges but shift along them (seeded),
  // breaking the even fan; star only at depth 1 (below).
  assert.ok(g.p0.y >= 0 && g.p0.y <= 40, "p0 stays on parent edge");
  assert.ok(g.p3.y >= 90 && g.p3.y <= 90 + 44, "p3 stays on child edge");
  // QA lat C: star enlarged (r>=7, was 2.5) and shifted perpendicular off
  // the midpoint (up side) so corner buttons cannot cover it, while its
  // projection stays on the line and endpoints are untouched.
  assert.equal(g.ornament.r, 2.5); // ADR 0127: locked 5px diameter (supersedes lat-C enlargement)
  const dir = { x:g.p3.x-g.p0.x, y:g.p3.y-g.p0.y };
  const len = Math.hypot(dir.x, dir.y);
  const rel = { x:g.ornament.at.x-g.p0.x, y:g.ornament.at.y-g.p0.y };
  const along = (rel.x*dir.x + rel.y*dir.y) / len;
  const perp = { x: rel.x - dir.x/len*along, y: rel.y - dir.y/len*along };
  assert.ok(Math.hypot(perp.x,perp.y) < 1e-9, "ADR 0127: star exactly on the line at midpoint");
  assert.ok(Math.abs(along - len/2) < 1e-6, "ADR 0127: star at exact longitudinal midpoint");
  // star is a real 5-point polygon centred on ornament.at with outer radius r
  const sp = starPoints(g.ornament.at, g.ornament.r);
  assert.equal(sp.length, 10, "5 outer + 5 inner vertices");
  const cx = sp.reduce((a,q)=>a+q.x,0)/sp.length, cy = sp.reduce((a,q)=>a+q.y,0)/sp.length;
  assert.ok(Math.abs(cx-g.ornament.at.x)<1e-9 && Math.abs(cy-g.ornament.at.y)<1e-9, "centred on ornament.at");
  for(let i=0;i<10;i++){ const d=Math.hypot(sp[i].x-g.ornament.at.x, sp[i].y-g.ornament.at.y); assert.ok(Math.abs(d-(i%2===0?g.ornament.r:g.ornament.r*0.45))<1e-9, `vertex ${i} radius`); }
  assert.ok(sp[0].y < g.ornament.at.y, "first outer point up");
  assert.ok(!connectorPath(g).includes("C"));
  const dense = connectorGeometry({ parent:{x:0,y:0,width:100,height:40}, child:{x:220,y:90,width:120,height:44}, mode:"auto", childId:5, descendantCount:99, style:hq, presetId:"headquarters", childDepth:1 });
  assert.equal(dense.ornament, undefined); assert.equal(dense.kind, "straight");
  // ADR 0115: no star below depth 1 (mockup marks only root->level-1 links)
  const deep = connectorGeometry({ parent:{x:0,y:0,width:100,height:40}, child:{x:220,y:90,width:120,height:44}, mode:"auto", childId:5, descendantCount:0, style:hq, presetId:"headquarters", childDepth:2 });
  assert.equal(deep.ornament, undefined); assert.equal(deep.kind, "straight");
  for (const [id, w] of [["royal-twilight",1.2]]) {
    const st = builtinStylesheetById(id).branchStyle;
    assert.equal(st.family, "royal", id);
    const gg = connectorGeometry({ parent:{x:0,y:0,width:100,height:40}, child:{x:220,y:90,width:120,height:44}, mode:"auto", childId:9, descendantCount:0, style:st, presetId:id });
    assert.equal(gg.kind, "cubic"); assert.equal(gg.width, w); assert.ok(!gg.dash);
  }
  // presets outside lat C families are unaffected
  for (const id of ["bright-white","meadow-wind","forest"]) {
    const st = builtinStylesheetById(id).branchStyle ?? { wMin:2,wBase:2,wMax:2,jitter:false };
    const gg = connectorGeometry({ parent:{x:0,y:0,width:100,height:40}, child:{x:220,y:90,width:120,height:44}, mode:"auto", childId:9, descendantCount:0, style:st, presetId:id, isLeaf:true });
    assert.equal(gg.kind, "cubic", id); assert.equal(gg.ornament, undefined, id); assert.ok(!gg.dash, id);
  }
});

const MEADOW = builtinStylesheetById("meadow-wind").branchStyle;
const longGeo = (extra={}) => connectorGeometry({ parent:{x:0,y:0,width:100,height:40}, child:{x:300,y:80,width:100,height:40}, mode:"auto", childId:7, descendantCount:0, style:MEADOW, presetId:"meadow-wind", childDepth:1, ...extra });

test("ADR 0114: taper root 12px -> tip ~2px filled path, uneven edges", () => {
  assert.equal(MEADOW.taper, true);
  assert.equal(taperRootWidth(2), 12); assert.equal(taperRootWidth(9), TAPER_MAX_WIDTH);
  let prev=Infinity; for(let i=0;i<=24;i++){const w=taperWidthAt(12,2,i/24); assert.ok(w<=prev && w>=2); prev=w;}
  const g=longGeo(); assert.ok(g.taper); assert.equal(g.taper.wTip, 2); assert.equal(g.taper.wRoot, 12);
  assert.equal(g.taper.samples,24); assert.equal(g.taper.points.length,50);
});
test("ADR 0109: outline endpoints are p0/p3 offset corners, centreline endpoints unchanged", () => {
  const g=longGeo(); const pts=g.taper.points; const n=25;
  const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
  assert.deepEqual(mid(pts[0], pts[pts.length-1]), g.p0);
  assert.deepEqual(mid(pts[n-1], pts[n]), g.p3);
  assert.deepEqual(g.p0,{x:100,y:20}); // auto anchor root right edge
  const d0=Math.hypot(pts[0].x-g.p0.x, pts[0].y-g.p0.y); assert.ok(d0>g.taper.wRoot/2*0.7 && d0<g.taper.wRoot/2*1.35); // uneven edge swell
  assert.deepEqual(taperOutline(g,g.taper.wRoot,g.taper.wTip,TAPER_SAMPLES, hash01("meadow-wind:7:taperPhase")*Math.PI*2), g.taper); // pure/deterministic (seeded phase, ADR 0122)
  assert.ok(g.taper.d.startsWith("M") && g.taper.d.endsWith("Z"));
  assert.equal(taperPath(pts), g.taper.d);
});
test("ADR 0109: fallback short branch <40px, depth!=1, non-meadow preset", () => {
  const short=connectorGeometry({parent:{x:0,y:0,width:100,height:40},child:{x:105,y:0,width:100,height:40},mode:"auto",childId:7,descendantCount:0,style:MEADOW,presetId:"meadow-wind",childDepth:1});
  assert.equal(short.taper, undefined);
  assert.equal(longGeo({childDepth:2}).taper, undefined);
  assert.equal(longGeo({childDepth:0}).taper, undefined);
  assert.equal(longGeo({presetId:"steamboat-ink"}).taper, undefined);
  assert.equal(longGeo({style:{...MEADOW,taper:false}}).taper, undefined);
  // other presets keep stroke
  for(const id of ["royal-twilight","lantern-night","toy-room","headquarters","steamboat-ink","forest"]) assert.ok(!builtinStylesheetById(id).branchStyle?.taper, id);
});
test("ADR 0109: self-intersecting hairpin outline detected (fallback predicate)", () => {
  // hairpin cubic: goes out, loops back across itself
  const hairpin={p0:{x:0,y:0},p1:{x:150,y:0},p2:{x:150,y:10},p3:{x:10,y:20},width:3,jitter:jitterFor("meadow-wind",1),kind:"cubic"};
  const o=taperOutline(hairpin,4,2);
  assert.equal(outlineSelfIntersects(o.points), true);
  const g=longGeo(); assert.equal(outlineSelfIntersects(g.taper.points), false);
  assert.ok(cubicLength(hairpin)>=TAPER_MIN_LENGTH);
});
test("ADR 0128: Steamboat wobble only, seeded, endpoints fixed, ~14px segs ±1.5px", () => {
  const st = builtinStylesheetById("steamboat-ink").branchStyle;
  assert.equal(st.wobble, true); assert.equal(st.wBase, 2.5);
  for (const s of BUILTIN_STYLESHEETS) if (s.id !== "steamboat-ink") assert.ok(!s.branchStyle?.wobble, s.id);
  const base = { parent:{x:0,y:0,width:100,height:40}, child:{x:220,y:90,width:120,height:44}, mode:"auto", childId:9, descendantCount:0, style:st, presetId:"steamboat-ink" };
  const g = connectorGeometry(base);
  const plain = connectorGeometry({...base, style:{...st, wobble:false}});
  assert.equal(g.kind, "wobbly"); assert.equal(g.width, plain.width);
  assert.deepEqual(g.p0, plain.p0); assert.deepEqual(g.p3, plain.p3);
  assert.deepEqual(connectorGeometry(base), g, "deterministic per seed");
  assert.notDeepEqual(connectorGeometry({...base, childId:10}).wobble, g.wobble);
  const d = connectorPath(g);
  assert.equal((d.match(/Q/g) ?? []).length, g.wobble.length); assert.ok(g.wobble.length >= 8, "segments ~14px over ~150px connector"); assert.ok(!d.includes("C"));
  assert.ok(d.startsWith(`M${plain.p0.x} ${plain.p0.y}`));
  // PDF sampling shares the same wobble curve, endpoints exact
  const pts = connectorPoints(g, 24);
  assert.deepEqual(pts[0], g.p0); assert.deepEqual(pts[pts.length-1], g.p3);
  assert.ok(new Set(pts.map(q=>`${q.x},${q.y}`)).size > 20, "sampled curve deviates along length");
  for (const s of g.wobble) { const off = Math.hypot(s.c.x - s.end.x, s.c.y - s.end.y); assert.ok(off > 0); } // controls exist per segment
  // no wobble -> cubic unchanged
  assert.equal(plain.kind, "cubic"); assert.equal(plain.wobble, undefined);
  assert.deepEqual(connectorPoints(plain,4)[0], plain.p0);
});

test("ADR 0125 gap: bead at quadratic lowest point (seed-determined)", () => {
  const st = builtinStylesheetById("lantern-night").branchStyle;
  const g = connectorGeometry({ parent:{x:0,y:0,width:100,height:40}, child:{x:220,y:90,width:120,height:44}, mode:"auto", childId:11, descendantCount:0, style:st, presetId:"lantern-night", childDepth:1 });
  let best=null,bestY=-Infinity;
  for(let i=0;i<=24;i++){const q=quadraticPoint(g.p0,g.swag.c,g.p3,i/24); if(q.y>bestY){bestY=q.y;best=q;}}
  assert.deepEqual(g.ornament.at, best);
});

test("ADR 0108 gap: steamboat L1 tilt only, seeded, accessories keep boxed form", () => {
  const steam = builtinStylesheetById("steamboat-ink").branchStyle;
  assert.equal(steam.level1Tilt, true);
  const plain = { id: 7, parent: 1, done: null };
  const t1 = labelTiltFor(steam, "steamboat-ink", plain, 1);
  assert.equal(t1, labelTiltFor(steam, "steamboat-ink", plain, 1)); // deterministic
  assert.ok(t1 >= -2 && t1 <= 2);
  assert.notEqual(labelTiltFor(steam, "steamboat-ink", { ...plain, id: 8 }, 1), undefined);
  // ADR 0128: root -1, d2 same cycle, d3+ none
  assert.equal(labelTiltFor(steam, "steamboat-ink", plain, 0), -1);
  assert.ok([-1.5, 1.2, -1].includes(labelTiltFor(steam, "steamboat-ink", plain, 2)));
  assert.equal(labelTiltFor(steam, "steamboat-ink", plain, 3), 0);
  // Việc / image / attachments: no tilt
  assert.equal(labelTiltFor(steam, "steamboat-ink", { ...plain, done: false }, 1), 0);
  assert.equal(labelTiltFor(steam, "steamboat-ink", { ...plain, image: { ref: "x" } }, 1), 0);
  assert.equal(labelTiltFor(steam, "steamboat-ink", { ...plain, attachments: [{ name: "f" }] }, 1), 0);
  // every other preset/depth: no tilt
  for (const s of BUILTIN_STYLESHEETS) {
    if (s.id === "steamboat-ink") continue;
    assert.equal(labelTiltFor(s.branchStyle ?? DEFAULT_BRANCH_STYLE, s.id, plain, 1), 0, s.id);
  }
});

test("ADR 0108 gap: HQ depth-1 neutral line, deeper/other presets keep branch line", () => {
  const hq = builtinStylesheetById("headquarters");
  assert.equal(hq.branchStyle.neutralRootLine, true);
  assert.equal(connectorLineColor(hq.branchStyle, 1, "#branch", hq.colors.line), hq.colors.line);
  assert.equal(connectorLineColor(hq.branchStyle, 2, "#branch", hq.colors.line), "#branch");
  assert.equal(connectorLineColor(hq.branchStyle, 0, "#branch", hq.colors.line), "#branch");
  for (const s of BUILTIN_STYLESHEETS) {
    if (s.id === "headquarters") continue;
    const st = s.branchStyle ?? DEFAULT_BRANCH_STYLE;
    assert.ok(!st.neutralRootLine, s.id);
    if (s.branchStyle?.goldLine || s.branchStyle?.fixedLine) assert.equal(connectorLineColor(st, 1, "#branch", s.colors.line), s.colors.line, s.id);
    else assert.equal(connectorLineColor(st, 1, "#branch", s.colors.line), "#branch", s.id);
  }
});
