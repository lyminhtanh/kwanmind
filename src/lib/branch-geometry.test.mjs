import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BRANCH_WIDTH_STEP,
  DEFAULT_BRANCH_STYLE,
  branchWidth,
  connectorGeometry,
  isLabelOnLine,
  jitterFor,
  shelfSegment,
  treeDepths,
  visibleDescendantCounts,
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

function contrast(fg, bg) {
  const a = hexLuminance(fg), b = hexLuminance(bg);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

test("ADR 0108 lat B: label-on-line eligibility by preset, depth, leaf, accessories", () => {
  const meadow = builtinStylesheetById("meadow-wind").branchStyle;
  const steam = builtinStylesheetById("steamboat-ink").branchStyle;
  const plain = { parent: 1, done: null };
  // Meadow: depth >= 2 any node; root and level-1 boxed
  assert.equal(isLabelOnLine(meadow, { parent: 0, done: null }, 0, false), false);
  assert.equal(isLabelOnLine(meadow, plain, 1, false), false);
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
      assert.ok(contrast(bc.bg, p.colors.bg) >= 3, `${id} branch shelf ${bc.bg}`);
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
