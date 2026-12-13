import assert from "node:assert/strict";
import { test } from "node:test";
import {
  BUILTIN_STYLESHEETS,
  DEFAULT_PRESET_ID,
  builtinStylesheetById,
  firstRunPresetId,
  isBuiltinStylesheetId,
  legacySelectionInfo,
  migrateCanvasStylesSelection,
  nearestPresetForBg,
  rgbDistance,
} from "./builtin-stylesheets.ts";
import { contrastRatio } from "./canvas-styles.ts";
import { lineColorFor, shadeByLevel } from "./style-sheet.ts";
import { addTopic } from "./mindmap.ts";
import { blankState } from "./sample.ts";

test("ADR 0102+0107: 16 presets (10 original + 6 designer), 8 light + 8 dark, unique ids, VI+EN names", () => {
  assert.equal(BUILTIN_STYLESHEETS.length, 16);
  assert.equal(BUILTIN_STYLESHEETS.filter((s) => s.tone === "light").length, 8);
  assert.equal(BUILTIN_STYLESHEETS.filter((s) => s.tone === "dark").length, 8);
  assert.equal(new Set(BUILTIN_STYLESHEETS.map((s) => s.id)).size, BUILTIN_STYLESHEETS.length);
  for (const s of BUILTIN_STYLESHEETS) {
    assert.ok(s.nameVi && s.nameEn, s.id);
    assert.ok(["rounded", "rect", "pill"].includes(s.defaultShape), s.id);
    assert.ok(["solid", "fill", "outline", "lines", "singleOutline"].includes(s.mode), s.id);
  }
  assert.deepEqual(
    BUILTIN_STYLESHEETS.map((s) => [s.nameVi, s.nameEn]),
    [
      ["Trắng sáng", "Bright white"], ["Giấy ấm", "Warm paper"], ["Bầu trời", "Sky blue"],
      ["Rừng", "Forest"], ["Oải hương", "Lavender"], ["Đêm", "Night"],
      ["Than chì", "Graphite"], ["Ngọc đậm", "Deep teal"], ["Than lửa", "Ember"],
      ["Tương phản cao", "High contrast"],
      ["Gió đồng", "Meadow wind"], ["Đèn lồng đêm", "Lantern night"],
      ["Phòng đồ chơi", "Toy room"], ["Trụ sở", "Headquarters"],
      ["Hoàng hôn hoàng gia", "Royal twilight"], ["Mực tàu", "Steamboat ink"],
    ],
  );
  assert.ok(isBuiltinStylesheetId(DEFAULT_PRESET_ID));
  assert.equal(builtinStylesheetById("nope"), null);
});

test("ADR 0102/0042 gate: every preset text >=7:1, lines >=3:1, branch text >=7:1 at all levels", () => {
  for (const s of BUILTIN_STYLESHEETS) {
    const c = s.colors;
    assert.ok(contrastRatio(c.nodeText, c.nodeBg) >= 7, `${s.id} nodeOnNode`);
    assert.ok(contrastRatio(c.nodeText, c.bg) >= 7, `${s.id} nodeOnStage`);
    assert.ok(contrastRatio(c.line, c.bg) >= 3, `${s.id} line`);
    for (const bc of s.branchColors) {
      if (s.branchStyle?.specExact) {
        if (bc.tint) {
          // ADR 0122: text sits on tint (nodeText), bg is border/line vs canvas.
          assert.ok(contrastRatio(c.nodeText, bc.tint) >= 7, `${s.id} nodeText on tint ${bc.tint}`);
          assert.ok(contrastRatio(bc.bg, c.bg) >= 3, `${s.id} border vs canvas ${bc.bg}`);
        } else {
          // ADR 0128 Steamboat solid: text on fill >=4.5 (R7); edge carried by #111 border/line vs canvas >=3 (via c.line above).
          assert.ok(contrastRatio(bc.text, bc.bg) >= 4.5, `${s.id} text on fill ${bc.bg}`);
        }
        continue;
      }
      for (let level = 1; level <= 4; level++) {
        const bg = shadeByLevel(bc.bg, level);
        assert.ok(contrastRatio(bc.text, bg) >= 7, `${s.id} branch L${level} ${bg}`);
      }
      assert.ok(contrastRatio(lineColorFor(bc.bg, c.bg), c.bg) >= 3, `${s.id} branch line`);
    }
    if (s.mode === "solid" || s.mode === "singleOutline") assert.equal(s.branchColors.length, 0, s.id);
    else assert.ok(s.branchColors.length > 0, s.id);
  }
});

test("ADR 0102 Q2 pinned formula: same tone family by bg luminance, then Euclidean RGB distance on bg", () => {
  // Exact preset backgrounds map to themselves.
  for (const s of BUILTIN_STYLESHEETS) assert.equal(nearestPresetForBg(s.colors.bg).id, s.id);
  // A warm dark brown is in the dark family and nearest ember's #1c0f0a.
  assert.equal(nearestPresetForBg("#201008").tone, "dark");
  assert.equal(nearestPresetForBg("#201008").id, "ember");
  // A pale warm cream is light-family nearest warm paper.
  assert.equal(nearestPresetForBg("#fdf3e0").id, "warm-paper");
  assert.ok(Math.abs(rgbDistance("#000000", "#ffffff") - Math.sqrt(3 * 255 * 255)) < 1e-6);
});

test("migration: preset stays, old stage maps silently, gallery/sheet/custom downgrade with old name", () => {
  assert.deepEqual(migrateCanvasStylesSelection("night"), { selected: "night", oldName: null, legacyDowngrade: false });
  assert.equal(migrateCanvasStylesSelection("mono").selected, "bright-white");
  assert.equal(migrateCanvasStylesSelection("sky").selected, "sky-blue");
  assert.equal(migrateCanvasStylesSelection("warm").selected, "warm-paper");
  const g = migrateCanvasStylesSelection("gallery:teal-dark");
  assert.equal(g.selected, "deep-teal");
  assert.equal(g.oldName, "Ngọc đậm");
  assert.equal(g.legacyDowngrade, true);
  const sh = migrateCanvasStylesSelection("sheet:slate-steel");
  assert.equal(sh.legacyDowngrade, true);
  assert.equal(builtinStylesheetById(sh.selected).tone, "light");
  const customs = [{ id: "c1", name: "Của tôi", colors: { bg: "#1c0f0a", nodeBg: "#2e1a12", nodeText: "#fbe3d3", line: "#e07a3f", root: "#c55e26", progress: "#e07a3f" } }];
  const cu = migrateCanvasStylesSelection("custom:c1", customs);
  assert.equal(cu.selected, "ember");
  assert.equal(cu.oldName, "Của tôi");
  assert.equal(cu.legacyDowngrade, true);
  assert.equal(migrateCanvasStylesSelection("custom:gone", customs).selected, DEFAULT_PRESET_ID);
  assert.equal(migrateCanvasStylesSelection(undefined).selected, DEFAULT_PRESET_ID);
  assert.deepEqual(legacySelectionInfo("gallery:forest", []), { bg: "#eef5ee", name: "Rừng" });
});

test("first run: default preset tone-matches effective theme; stored choice never rewritten", () => {
  // No stored theme (System default) + dark OS -> dark preset; light OS -> light preset.
  assert.equal(firstRunPresetId({ prefersDark: true, hasStoredStylesheet: false }), "night");
  assert.equal(firstRunPresetId({ prefersDark: false, hasStoredStylesheet: false }), DEFAULT_PRESET_ID);
  assert.equal(firstRunPresetId({ prefersDark: true, hasStoredStylesheet: false, storedTheme: "auto" }), "night");
  // An explicit stored theme wins over the OS on first run.
  assert.equal(firstRunPresetId({ prefersDark: true, hasStoredStylesheet: false, storedTheme: "light" }), DEFAULT_PRESET_ID);
  assert.equal(firstRunPresetId({ prefersDark: false, hasStoredStylesheet: false, storedTheme: "dark" }), "night");
  assert.equal(firstRunPresetId({ prefersDark: false, hasStoredStylesheet: false, storedTheme: "contrast" }), "night");
  // Already stored stylesheet: no first-run default (ADR 0102 independence).
  assert.equal(firstRunPresetId({ prefersDark: true, hasStoredStylesheet: true }), null);
  assert.equal(firstRunPresetId({ prefersDark: false, hasStoredStylesheet: true, storedTheme: "dark" }), null);
  // Migration path: nothing stored + dark OS -> night; stored preset untouched.
  assert.equal(migrateCanvasStylesSelection(null, [], { prefersDark: true }).selected, "night");
  assert.equal(migrateCanvasStylesSelection(null, [], { prefersDark: false }).selected, DEFAULT_PRESET_ID);
  assert.equal(migrateCanvasStylesSelection("ember", [], { prefersDark: false }).selected, "ember");
  // Both first-run defaults pass the shipped contrast gate by construction.
  assert.equal(builtinStylesheetById(firstRunPresetId({ prefersDark: true, hasStoredStylesheet: false })).tone, "dark");
  assert.equal(builtinStylesheetById(firstRunPresetId({ prefersDark: false, hasStoredStylesheet: false })).tone, "light");
});

test("ADR 0102 Q5/ac8: preset default shape applies to topics created in-app, existing/imported keep theirs", () => {
  const s = blankState("vi");
  const pill = addTopic(s, 1, "vi", "Mới", "pill");
  assert.equal(pill.state.nodes.find((n) => n.id === pill.id).shape, "pill");
  const rect = addTopic(s, 1, "vi", "Mới", "rect");
  assert.equal(rect.state.nodes.find((n) => n.id === rect.id).shape, "rect");
  const dflt = addTopic(s, 1, "vi", "Mới");
  assert.equal(dflt.state.nodes.find((n) => n.id === dflt.id).shape ?? null, null);
  // An existing topic's stored shape is untouched by adding another topic.
  const withShape = addTopic(s, 1, "vi", "Có hình", "rect").state;
  const after = addTopic(withShape, 1, "vi", "Thêm", "pill").state;
  assert.equal(after.nodes.find((n) => n.text.vi === "Có hình").shape, "rect");
});

test("presetPreview paints a real mini-map from preset data only (bg, root, 3 branches, mode paint, shape)", async () => {
  const { presetPreview } = await import("./builtin-stylesheets.ts");
  for (const s of BUILTIN_STYLESHEETS) {
    const pv = presetPreview(s);
    assert.equal(pv.bg, s.colors.bg, s.id);
  assert.equal(pv.shape, s.defaultShape, s.id);
  // ADR 0125: lantern-night spec-exact -> rounded (radiiByDepth carries r14/r10/r8); ADR 0110 pill superseded.
  if (s.id === "lantern-night") assert.equal(s.defaultShape, "rounded");
    assert.equal(pv.root.bg, s.colors.nodeBg, s.id);
    assert.equal(pv.root.border, s.colors.root, s.id);
    assert.equal(pv.branches.length, 3, s.id);
    for (const [i, bn] of pv.branches.entries()) {
      if (s.mode === "fill") assert.equal(bn.bg, s.branchColors[i].bg, `${s.id} fill ${i}`);
      else if (s.mode === "outline" || s.mode === "lines") assert.equal(bn.border, s.branchColors[i].bg, `${s.id} ${s.mode} ${i}`);
      else assert.equal(bn.border, s.colors.line, `${s.id} ${s.mode} ${i}`);
    }
  }
});

test("ADR 0119 subtitleWrap2 locks on exactly the six designer presets (original ten keep 1-line subtitle)", async () => {
  const { BUILTIN_STYLESHEETS: sheets } = await import("./builtin-stylesheets.ts");
  const on = sheets.filter((s) => s.branchStyle?.subtitleWrap2).map((s) => s.id).sort();
  assert.deepEqual(on, ["headquarters", "lantern-night", "meadow-wind", "royal-twilight", "steamboat-ink", "toy-room"]);
});
import { nodePaint, buildMapSvg } from "./export-image.ts";
import { resolveDepthPaint, cssRadii, roundedRectPathAsym } from "./branch-geometry.ts";
import { assignBranchColors } from "./style-sheet.ts";

// ADR 0118 PR-0 snapshot: the 16 shipped presets carry NO depth-paint
// fields, so nodePaint must reproduce the exact pre-PR-0 paint (fill /
// stroke / width keyed by mode) for root, depth-1 and leaf nodes.
test("ADR 0118: PR-0 leaves all 16 shipped presets' paint unchanged (snapshot)", () => {
  for (const s of BUILTIN_STYLESHEETS) {
    if (s.id === "meadow-wind" || s.id === "toy-room" || s.id === "lantern-night" || s.id === "royal-twilight" || s.id === "headquarters" || s.id === "steamboat-ink") continue; // ADR 0122/0124/0125/0126/0127/0128 spec-exact (covered in *-spec.test.mjs)
    assert.equal(s.branchStyle?.fillByDepth, undefined, s.id);
    assert.equal(s.branchStyle?.leafFill, undefined, s.id);
    assert.equal(s.branchStyle?.radiiByDepth, undefined, s.id);
    assert.equal(s.branchStyle?.borderWidthByDepth, undefined, s.id);
    assert.equal(s.branchStyle?.specExact, undefined, s.id);
    assert.equal(s.colors.subColor, undefined, s.id);
    assert.equal(s.colors.selectionColor, undefined, s.id);
    const c = s.colors;
    const root = nodePaint({ ...c, sheet: { mode: s.mode, branchColors: s.branchColors } }, true, undefined);
    assert.deepEqual([root.fill, root.text, root.stroke, root.width, root.radii], [c.nodeBg, c.nodeText, c.root, 2.5, undefined], `${s.id} root`);
    if (!s.branchColors.length) continue;
    const sheet = { id: "", nameVi: "", nameEn: "", mode: s.mode, colors: c, branchColors: s.branchColors };
    const a = [...assignBranchColors([{ id: 1, parent: 0 }, { id: 2, parent: 1 }, { id: 3, parent: 2 }], sheet).values()][0];
    const p = nodePaint({ ...c, sheet: { mode: s.mode, branchColors: s.branchColors } }, false, a);
    const exp = s.mode === "fill" ? [a.bg, a.text, a.line, 1.5]
      : s.mode === "outline" ? [c.nodeBg, c.nodeText, a.line, 2.5]
      : s.mode === "lines" ? [c.nodeBg, c.nodeText, c.line, 1.5]
      : [c.nodeBg, c.nodeText, c.line, 1.5];
    assert.deepEqual([p.fill, p.text, p.stroke, p.width, p.radii], [...exp, undefined], `${s.id} d1`);
  }
});

test("ADR 0118: spec-exact sample preset paints tint/radii/border by depth (screen resolver + export)", () => {
  const style = {
    wMin: 1, wBase: 1, wMax: 2, jitter: true, specExact: true,
    fillByDepth: { 1: "tint", 2: "tint" }, leafFill: "nodeBg",
    radiiByDepth: { 1: [18, 6, 13, 5], 2: [9, 4, 9, 4] },
    borderWidthByDepth: { 1: 1.5, 2: 1.0 },
  };
  assert.deepEqual(resolveDepthPaint(style, 1, false), { kind: "tint", radii: [18, 6, 13, 5], borderWidth: 1.5 });
  assert.deepEqual(resolveDepthPaint(style, 3, true).kind, "nodeBg");
  assert.equal(cssRadii([18, 6, 13, 5]), "18px 6px 13px 5px");
  assert.match(roundedRectPathAsym(0, 0, 100, 40, [18, 6, 13, 5]), /^M18 0H94A6 6/);
  const palette = {
    bg: "#f1f5e6", nodeBg: "#ffffff", nodeText: "#26352e", line: "#809279", root: "#2f6b5e", progress: "#809279",
    subColor: "#5b6b61", selectionColor: "#e4572e",
    sheet: { mode: "outline", specExact: true, branchColors: [{ bg: "#558e51", text: "#ffffff", tint: "#ddebd3" }] },
  };
  const nodes = [{ id: 1, parent: 0 }, { id: 2, parent: 1 }, { id: 3, parent: 2 }];
  const a = assignBranchColors(nodes, { id: "", nameVi: "", nameEn: "", mode: "outline", colors: palette, branchColors: palette.sheet.branchColors, specExact: true }).get(2);
  assert.equal(a.bg, "#558e51", "specExact: no shadeByLevel");
  const p1 = nodePaint(palette, false, a, { style, depth: 1, isLeaf: false });
  assert.deepEqual([p1.fill, p1.width, p1.radii, p1.subColor], ["#ddebd3", 1.5, [18, 6, 13, 5], "#5b6b61"]);
  const p2 = nodePaint(palette, false, a, { style, depth: 2, isLeaf: false });
  assert.equal(p2.width, 1.0, "depth2 border 0.5px thinner, same size (PO-S1)");
  let st = blankState();
  st = addTopic(st, 1, "Nhánh một").state;
  const childId = Object.keys(st.nodes).map(Number).filter((id) => id !== 1).sort((a, b) => b - a)[0];
  st = addTopic(st, childId, "Lá").state;
  const svg = buildMapSvg(st, { lang: "vi", maxLevel: 3, palette, branchStyle: style, presetId: "sample", layout: "auto" });
  assert.match(svg, /stroke-width="1\.5"/);
});
