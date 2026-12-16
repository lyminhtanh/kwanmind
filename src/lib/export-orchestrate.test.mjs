import assert from "node:assert/strict";
import { test } from "node:test";
import { sampleState } from "./sample.ts";
import {
  slugMapName, stampedFileName, mapPdfFileName, outlinePdfFileName, imagePngFileName,
  getExportPalette, resolveExportOptions, buildImageExportOptions,
  buildPdfExportOptions, buildOutlineExportOptions,
} from "./export-orchestrate.ts";
import { FULL_MAX_LEVEL } from "./max-level.ts";

const preset = {
  id: "meadow", mode: "fill",
  colors: { bg: "#fff", nodeBg: "#fff", nodeText: "#111", line: "#222", root: "#333", progress: "#444" },
  rootSolid: { bg: "#000", text: "#eee" },
  branchColors: [], defaultShape: null,
};
const snap = (over = {}) => ({
  state: sampleState(), name: "Bản đồ của tôi!", lang: "vi", layout: "free",
  easyRead: false, storedMaxLevel: 1, showHulls: true, preset, ...over,
});

test("slug + filenames unchanged", () => {
  assert.equal(slugMapName("Bản đồ của tôi!"), "Bản-đồ-của-tôi");
  assert.equal(slugMapName("!!!"), "kwanmind-map");
  assert.equal(slugMapName("a+b-c"), "a+b-c");
  assert.equal(mapPdfFileName("My Map"), "My-Map.pdf");
  assert.equal(outlinePdfFileName("My Map"), "My-Map-dan-y.pdf");
  assert.equal(imagePngFileName("My Map"), "My-Map.png");
  assert.equal(stampedFileName("My Map", "opml", new Date(2026, 0, 2, 3, 4)), "My-Map-20260102-0304.opml");
  assert.equal(stampedFileName("My Map", "json", new Date(2026, 11, 31, 23, 59)), "My-Map-20261231-2359.json");
});

test("ADR0145: clean mode pins cap to Đầy đủ for PDF/image/outline", () => {
  assert.equal(FULL_MAX_LEVEL, 3);
  for (const o of [
    buildImageExportOptions(snap(), {}),
    buildPdfExportOptions(snap(), {}),
    buildOutlineExportOptions(snap(), { includeDef: true, includeColor: false }),
  ]) assert.equal(o.maxLevel, 3);
});

test("Easy Read keeps stored cap; showSecond rules", () => {
  const easy = resolveExportOptions(snap({ easyRead: true, storedMaxLevel: 2 }));
  assert.equal(easy.maxLevel, 2);
  assert.equal(easy.showSecond, false);
  const clean = resolveExportOptions(snap({ storedMaxLevel: 3 }));
  assert.equal(clean.showSecond, true);
  const capped = resolveExportOptions(snap({ easyRead: true, storedMaxLevel: 1 }));
  assert.equal(capped.maxLevel, 1);
  assert.equal(capped.showSecond, false);
});

test("palette assembly + labels passed through", () => {
  const pal = getExportPalette(preset);
  assert.equal(pal.rootSolid.bg, "#000");
  assert.equal(pal.sheet.mode, "fill");
  assert.deepEqual(pal.sheet.branchColors, []);
  assert.equal(pal.sheet.specExact, undefined);
  const o = buildOutlineExportOptions(snap(), {
    includeDef: true, includeColor: true, defLabel: "Định nghĩa", hiddenLabel: "{n} ẩn",
    colorLabelOf: (c) => `label-${c}`,
  });
  assert.equal(o.title, "Bản-đồ-của-tôi");
  assert.equal(o.defLabel, "Định nghĩa");
  assert.equal(o.colorLabelOf("red"), "label-red");
  const img = buildImageExportOptions(snap({ showHulls: false }), { 7: "data:x" });
  assert.equal(img.showHulls, false);
  assert.equal(img.layout, "free");
  assert.equal(img.presetId, "meadow");
  assert.equal(img.nodeImages[7], "data:x");
});
