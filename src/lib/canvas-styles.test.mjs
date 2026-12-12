import assert from "node:assert/strict";
import { test } from "node:test";
import {
  contrastRatio,
  normalizeCanvasColors,
  normalizeHexColor,
  paletteContrast,
  palettePassesContrast,
  MIN_TEXT_CONTRAST,
  parseCanvasStyles,
  parseCanvasStylesWithMigration,
  selectCanvasStyle,
} from "./canvas-styles.ts";

const good = { bg: "#ffffff", nodeBg: "#ffffff", nodeText: "#000000", line: "#445566", root: "#778899", progress: "#aabbcc" };

test("normalizeHexColor expands short hex, lowercases, rejects junk", () => {
  assert.equal(normalizeHexColor("#AbC"), "#aabbcc");
  assert.equal(normalizeHexColor(" #AABBCC "), "#aabbcc");
  assert.equal(normalizeHexColor("#abcd"), null);
  assert.equal(normalizeHexColor("red"), null);
  assert.equal(normalizeHexColor(42), null);
});

test("normalizeCanvasColors requires all six valid hex values", () => {
  assert.deepEqual(normalizeCanvasColors({ ...good, bg: "#FFF" }), { ...good, bg: "#ffffff" });
  assert.equal(normalizeCanvasColors({ ...good, line: "blue" }), null);
  const missing = { ...good }; delete missing.progress;
  assert.equal(normalizeCanvasColors(missing), null);
});

test("ADR 0102: parse keeps a preset, drops customs, migrates legacy once", () => {
  assert.deepEqual(parseCanvasStyles(null), { v: 1, selected: "bright-white", styles: [] });
  assert.deepEqual(parseCanvasStyles("not json"), { v: 1, selected: "bright-white", styles: [] });
  assert.deepEqual(parseCanvasStyles(JSON.stringify({ v: 1, selected: "ember", styles: [] })),
    { v: 1, selected: "ember", styles: [] });
  const legacy = { v: 1, selected: "custom:a", styles: [{ id: "a", name: "Của tôi", colors: good }] };
  const mig = parseCanvasStylesWithMigration(JSON.stringify(legacy));
  // good.bg is white -> nearest light preset by bg is bright-white (#ffffff).
  assert.equal(mig.state.selected, "bright-white");
  assert.equal(mig.state.styles.length, 0);
  assert.equal(mig.legacyOldName, "Của tôi");
  const gal = parseCanvasStylesWithMigration(JSON.stringify({ v: 1, selected: "gallery:forest", styles: [] }));
  assert.equal(gal.state.selected, "forest");
  assert.equal(gal.legacyOldName, "Rừng");
});

test("ADR 0102 Q1: stored contrast theme -> high-contrast preset", () => {
  const mig = parseCanvasStylesWithMigration(null, "contrast");
  assert.equal(mig.state.selected, "high-contrast");
  const mig2 = parseCanvasStylesWithMigration(JSON.stringify({ v: 1, selected: "night", styles: [] }), "contrast");
  assert.equal(mig2.state.selected, "high-contrast");
});

test("first run: nothing stored -> preset tone-matches OS; corrupt/stored untouched", () => {
  assert.equal(parseCanvasStylesWithMigration(null, null, true).state.selected, "night");
  assert.equal(parseCanvasStylesWithMigration(null, null, false).state.selected, "bright-white");
  assert.equal(parseCanvasStylesWithMigration(null, "auto", true).state.selected, "night");
  assert.equal(parseCanvasStylesWithMigration(null, "light", true).state.selected, "bright-white");
  assert.equal(parseCanvasStylesWithMigration(null, "dark", false).state.selected, "night");
  // A stored stylesheet is never rewritten by the OS preference.
  assert.equal(parseCanvasStylesWithMigration(JSON.stringify({ v: 1, selected: "ember", styles: [] }), "light", true).state.selected, "ember");
  assert.equal(parseCanvasStylesWithMigration("not json", null, true).state.selected, "bright-white");
});

test("selectCanvasStyle accepts only the built-in presets (ADR 0107: 16)", () => {
  const st = { v: 1, selected: "bright-white", styles: [] };
  assert.equal(selectCanvasStyle(st, "ember").selected, "ember");
  assert.equal(selectCanvasStyle(st, "custom:x"), st);
  assert.equal(selectCanvasStyle(st, "gallery:forest"), st);
  assert.equal(selectCanvasStyle(st, "mono"), st);
});

test("contrastRatio and paletteContrast match known values", () => {
  assert.ok(Math.abs(contrastRatio("#000000", "#ffffff") - 21) < 0.01);
  assert.ok(Math.abs(contrastRatio("#ffffff", "#ffffff") - 1) < 0.01);
  assert.equal(MIN_TEXT_CONTRAST, 7);
  assert.equal(palettePassesContrast(good), true);
  assert.equal(palettePassesContrast({ ...good, nodeText: "#777777" }), false);
  assert.deepEqual(Object.keys(paletteContrast(good)).sort(), ["nodeOnNode", "nodeOnStage"]);
});
