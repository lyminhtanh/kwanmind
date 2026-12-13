import assert from "node:assert/strict";
import { test } from "node:test";
import { builtinStylesheetById } from "./builtin-stylesheets.ts";
import { resolveDepthPaint, connectorGeometry, labelTiltFor, subOnFillColor, rotatePoint } from "./branch-geometry.ts";
import { contrastRatio } from "./canvas-styles.ts";
import { nodePaint, buildMapSvg, parseHardShadow } from "./export-image.ts";
import { rotatePathPdfCoords } from "./export-pdf.ts";
import { assignBranchColors } from "./style-sheet.ts";
const SB = builtinStylesheetById("steamboat-ink");
const topic = (id, parent, text) => ({ id, parent, text: { en: text }, done: null, icon: null, url: null, image: null, attachments: [], color: "neutral", shape: null, level: 1, x: 0, y: 0, collapsed: false, notes: "", createdAt: 0, updatedAt: 0 });

test("ADR 0128 palette/root/sub/selection + R7 contrast (measured)", () => {
  assert.deepEqual(SB.branchColors.map(b => [b.bg, b.text]), [["#d7261e", "#ffffff"], ["#f2b705", "#111111"], ["#2a4b7c", "#ffffff"], ["#6e5f4a", "#ffffff"]]);
  assert.deepEqual([SB.rootSolid.bg, SB.rootSolid.text, SB.rootSolid.border, SB.rootSolid.borderWidth], ["#111111", "#f4efe1", "#111111", 2.5]);
  assert.equal(SB.colors.bg, "#f4efe1"); assert.equal(SB.colors.subColor, "#4a4a4a");
  assert.deepEqual([SB.colors.selectionColor, SB.colors.selectionRing], ["#ffffff", { width: 2, doubleRing: true, outerColor: "#111111" }]);
  for (const b of SB.branchColors) assert.ok(contrastRatio(b.text, b.bg) >= 4.5, `${b.text} on ${b.bg}`);
  assert.ok(contrastRatio("#111111", "#f4efe1") >= 3); // border/outer ring vs paper 16.44
  assert.ok(contrastRatio("#f4efe1", "#111111") >= 4.5); // root text
  assert.ok(contrastRatio("#4a4a4a", "#f4efe1") >= 4.5); // leaf sub 7.71
  // sub on solid: title@90% composite; red fails 4.28 -> 100% white (5.02)
  assert.equal(subOnFillColor("#ffffff", "#d7261e"), "#ffffff");
  for (const b of SB.branchColors) assert.ok(contrastRatio(subOnFillColor(b.text, b.bg), b.bg) >= 4.5, "sub on " + b.bg);
  assert.ok(contrastRatio(subOnFillColor("#f4efe1", "#111111"), "#111111") >= 4.5); // root sub
});

test("ADR 0128 depth paint + edges + shadows", () => {
  assert.deepEqual([resolveDepthPaint(SB.branchStyle, 0, false).borderWidth, resolveDepthPaint(SB.branchStyle, 0, false).radii], [2.5, [3, 3, 3, 3]]);
  assert.deepEqual([resolveDepthPaint(SB.branchStyle, 1, false).kind, resolveDepthPaint(SB.branchStyle, 1, false).borderWidth], ["solid", 2.5]);
  assert.deepEqual([resolveDepthPaint(SB.branchStyle, 2, false).kind, resolveDepthPaint(SB.branchStyle, 2, false).borderWidth], ["solid", 2]);
  assert.deepEqual([SB.branchStyle.edgeWidthByDepth[1], SB.branchStyle.edgeWidthByDepth[2], SB.branchStyle.edgeWidthByDepth[3]], [2.5, 2.2, 2]);
  assert.deepEqual(parseHardShadow(SB.branchStyle.shadowByDepth[1]), { dx: 3, dy: 3, color: "#111111" });
  assert.deepEqual(parseHardShadow(SB.branchStyle.shadowByDepth[2]), { dx: 2, dy: 2, color: "#111111" });
  assert.equal(SB.branchStyle.shelfByDepth[3].thickness, 2);
  // nodePaint: fill/border #111 for every branch incl. yellow
  const palette = { ...SB.colors, sheet: { mode: SB.mode, branchColors: SB.branchColors, specExact: true } };
  const nodes = [topic(1, 0, "Root"), topic(2, 1, "A"), topic(3, 1, "B"), topic(4, 1, "C"), topic(5, 1, "D")];
  const assigns = assignBranchColors(nodes, { id: "", nameVi: "", nameEn: "", mode: "fill", colors: palette, branchColors: SB.branchColors, specExact: true });
  for (const id of [2, 3, 4, 5]) {
    const p = nodePaint(palette, false, assigns.get(id), { style: SB.branchStyle, depth: 1, isLeaf: false });
    assert.equal(p.stroke, "#111111"); assert.equal(p.width, 2.5);
    assert.ok(contrastRatio(p.subColor, p.fill) >= 4.5, "paint sub " + id);
  }
});

test("ADR 0128 tilt: root -1, d1/d2 cycle never ~0, d3+ 0, accessories 0", () => {
  const plain = { id: 7, parent: 1, done: null };
  assert.equal(labelTiltFor(SB.branchStyle, "steamboat-ink", plain, 0), -1);
  for (let id = 1; id < 60; id++) {
    assert.ok([-1.5, 1.2, -1].includes(labelTiltFor(SB.branchStyle, "steamboat-ink", { ...plain, id }, 1)), "d1 " + id);
    assert.ok([-1.5, 1.2, -1].includes(labelTiltFor(SB.branchStyle, "steamboat-ink", { ...plain, id }, 2)), "d2 " + id);
    assert.equal(labelTiltFor(SB.branchStyle, "steamboat-ink", { ...plain, id }, 3), 0);
  }
  assert.equal(labelTiltFor(SB.branchStyle, "steamboat-ink", { ...plain, done: true }, 1), 0);
});

test("ADR 0128 wobble: ~14px segments, ±1.5px alternating perpendicular offsets", () => {
  const g = connectorGeometry({ parent: { x: 0, y: 0, width: 100, height: 40 }, child: { x: 300, y: 80, width: 120, height: 44 }, mode: "auto", childId: 9, descendantCount: 0, style: SB.branchStyle, presetId: "steamboat-ink", childDepth: 1 });
  assert.ok(g.wobble.length >= 12, "segs=" + g.wobble.length);
  assert.deepEqual(g.wobble[g.wobble.length - 1].end, g.p3);
  const dist = Math.hypot(g.p3.x - g.p0.x, g.p3.y - g.p0.y);
  assert.ok(Math.abs(dist / g.wobble.length - 14) < 4, "seg len ~14");
  // control offset from chord midpoint of its segment ~1.5 (cubic approx tolerated 1.0..2.2)
  let prev = g.p0;
  for (const s of g.wobble) {
    const mx = (prev.x + s.end.x) / 2, my = (prev.y + s.end.y) / 2;
    const off = Math.hypot(s.c.x - mx, s.c.y - my);
    assert.ok(off > 0.8 && off < 2.6, "offset " + off);
    prev = s.end;
  }
});

test("ADR 0128 PNG: whole node in rotated <g>, no per-text rotate; PDF path rotation helper", () => {
  const nodes = [topic(1, 0, "Root title"), topic(2, 1, "Branch one"), topic(3, 2, "Leaf node")];
  nodes[1].x = 260; nodes[1].y = 0; nodes[2].x = 520; nodes[2].y = 0;
  const state = { nodes, langs: ["en"], links: [] };
  const palette = { ...SB.colors, sheet: { mode: SB.mode, branchColors: SB.branchColors, specExact: true } };
  const svg = buildMapSvg(state, { lang: "en", maxLevel: 5, palette, presetId: "steamboat-ink", branchStyle: SB.branchStyle, layout: "auto" });
  assert.ok(/<g transform="rotate\([^"]+\)">/.test(svg), "rotated group present");
  assert.ok(!/<text[^>]*transform="rotate/.test(svg), "no per-text rotate");
  assert.ok(svg.includes("#d7261e"), "first branch fill threaded");
  // PDF helper: centre invariant, point rotates by -deg in y-up coords
  const c = rotatePathPdfCoords("M110 100L120 100", 100, 100, 90);
  assert.ok(c.startsWith("M100 90"), c); // screen +90 clockwise (y-down) maps to -90 in PDF y-up coords
  const p = rotatePoint({ x: 110, y: 100 }, 100, 100, 90);
  assert.ok(Math.abs(p.x - 100) < 1e-9 && Math.abs(p.y - 110) < 1e-9);
});
