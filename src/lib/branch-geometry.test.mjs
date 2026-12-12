import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BRANCH_WIDTH_STEP,
  DEFAULT_BRANCH_STYLE,
  branchWidth,
  connectorGeometry,
  jitterFor,
  visibleDescendantCounts,
} from "./branch-geometry.ts";
import { BUILTIN_STYLESHEETS, builtinStylesheetById } from "./builtin-stylesheets.ts";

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

test("ADR 0108: only the 6 designer presets carry branchStyle; 10 originals unchanged", () => {
  const withStyle = BUILTIN_STYLESHEETS.filter((s) => s.branchStyle);
  assert.deepEqual(
    withStyle.map((s) => s.id).sort(),
    ["headquarters", "lantern-night", "meadow-wind", "royal-twilight", "steamboat-ink", "toy-room"],
  );
  for (const s of withStyle) {
    assert.ok(s.branchStyle.wMin <= s.branchStyle.wBase && s.branchStyle.wBase <= s.branchStyle.wMax, s.id);
    assert.equal(s.branchStyle.jitter, true);
  }
  assert.equal(builtinStylesheetById("headquarters").branchStyle.wBase, 1.5);
  assert.equal(builtinStylesheetById("royal-twilight").branchStyle.wBase, 1.2);
  assert.equal(builtinStylesheetById("steamboat-ink").branchStyle.wBase, 2.5);
  assert.equal(builtinStylesheetById("bright-white").branchStyle, undefined);
});
