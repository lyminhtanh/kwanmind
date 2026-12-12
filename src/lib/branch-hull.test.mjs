import assert from "node:assert/strict";
import { test } from "node:test";
import {autoLayout} from "./auto-layout.ts";
import {balancedLayout} from "./balanced-layout.ts";
import {topDownLayout} from "./topdown-layout.ts";
import {setCollapsed} from "./mindmap.ts";
import {sampleState} from "./sample.ts";
import { radialLayout } from "./radial-layout.ts";
import { topicSize } from "./layout-mode.ts";
import { branchHulls } from "./visibility.ts";
import { buildMapSvg, STAGE_EXPORT_PALETTES } from "./export-image.ts";
import { pdfPageBounds } from "./export-pdf.ts";

const sizeOf = (mode) => (n) => topicSize(n, mode, { primaryLang: "en", secondLang: "vi", showSecond: true });

test("auto hulls: one per level-1 branch with >=2 visible nodes, padded bounds", () => {
  const state = autoLayout(sampleState(), 3);
  const hulls = branchHulls(state, 3, "auto", sizeOf("auto"));
  assert.ok(hulls.length >= 2);
  for (const h of hulls) {
    assert.ok(h.width > 0 && h.height > 0);
    const branch = state.nodes.find((n) => n.id === h.branchId);
    assert.equal(branch.level, 1);
    assert.equal(branch.parent, 1);
    // padded 12 around the branch node itself
    assert.ok(h.x <= branch.x - 12 + 1e-9 && h.y <= branch.y - 12 + 1e-9);
  }
  // deterministic order by branch id
  const ids = hulls.map((h) => h.branchId);
  assert.deepEqual(ids, [...ids].sort((a, b) => a - b));
});

test("topdown hulls exist; free/balanced/radial get none (ADR 0036 scope)", () => {
  const base = sampleState();
  const td = topDownLayout(base, 3);
  assert.ok(branchHulls(td, 3, "topdown", sizeOf("topdown")).length >= 2);
  assert.deepEqual(branchHulls(autoLayout(base, 3), 3, "free", sizeOf("free")), []);
  assert.deepEqual(branchHulls(balancedLayout(base, 3), 3, "balanced", sizeOf("balanced")), []);
  assert.deepEqual(branchHulls(radialLayout(base, 3), 3, "radial", sizeOf("radial")), []);
});

test("collapsed branch and leaf branch get no hull; detail level hides deeper nodes", () => {
  const state = autoLayout(sampleState(), 3);
  const firstBranch = state.nodes.find((n) => n.parent === 1 && n.level === 1);
  const collapsed = setCollapsed(state, firstBranch.id, true);
  const laid = autoLayout(collapsed, 3);
  const hulls = branchHulls(laid, 3, "auto", sizeOf("auto"));
  assert.ok(!hulls.some((h) => h.branchId === firstBranch.id), "collapsed branch hull gone");
  // level 1 only: branch + no visible child -> single node -> no hull
  const shallow = branchHulls(state, 1, "auto", sizeOf("auto"));
  assert.deepEqual(shallow, []);
});

test("no nested hulls below level 1", () => {
  const state = autoLayout(sampleState(), 3);
  for (const h of branchHulls(state, 3, "auto", sizeOf("auto"))) {
    const n = state.nodes.find((x) => x.id === h.branchId);
    assert.equal(n.level, 1);
  }
});

test("PNG export draws hulls only when showHulls and layout is auto/topdown", () => {
  const state = autoLayout(sampleState(), 3);
  const palette = STAGE_EXPORT_PALETTES.sky;
  const on = buildMapSvg(state, { lang: "en", maxLevel: 3, palette, layout: "auto", showHulls: true });
  assert.ok(on.includes('class="km-hull"'));
  assert.ok(on.includes(`stroke="${palette.hullLine}"`));
  assert.ok(on.includes(`fill="${palette.hullFill}"`));
  const off = buildMapSvg(state, { lang: "en", maxLevel: 3, palette, layout: "auto", showHulls: false });
  assert.ok(!off.includes("km-hull"));
  const free = buildMapSvg(state, { lang: "en", maxLevel: 3, palette, layout: "free", showHulls: true });
  assert.ok(!free.includes("km-hull"));
  const radial = buildMapSvg(state, { lang: "en", maxLevel: 3, palette, layout: "radial", showHulls: true });
  assert.ok(!radial.includes("km-hull"));
});

test("PDF bounds include hull padding only when showHulls", () => {
  const state = autoLayout(sampleState(), 3);
  const withHulls = pdfPageBounds(state, 3, { layout: "auto", showHulls: true });
  const without = pdfPageBounds(state, 3, { layout: "auto", showHulls: false });
  assert.ok(withHulls.minX <= without.minX && withHulls.minY <= without.minY);
  assert.ok(withHulls.W >= without.W && withHulls.H >= without.H);
});
