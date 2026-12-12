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
  // ADR 0110 §4: lantern-night is the only preset whose defaultShape changed.
  if (s.id === "lantern-night") assert.equal(s.defaultShape, "pill");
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
