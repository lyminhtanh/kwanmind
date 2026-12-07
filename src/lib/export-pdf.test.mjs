import assert from "node:assert/strict";
import { test } from "node:test";
import { buildMapSvg, STAGE_EXPORT_PALETTES } from "./export-image.ts";
import { pdfPageBounds } from "./export-pdf.ts";
import { blankState, sampleState } from "./mindmap.ts";

test("pdfPageBounds matches the SVG size for the same visible map", () => {
  const state = sampleState();
  const svg = buildMapSvg(state, {
    lang: "en",
    maxLevel: 3,
    palette: STAGE_EXPORT_PALETTES.sky,
  });
  const m = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
  assert.ok(m);
  const b = pdfPageBounds(state, 3);
  assert.equal(b.W, Number(m[1]));
  assert.equal(b.H, Number(m[2]));
});

test("pdfPageBounds shrinks with the detail level like the SVG", () => {
  const state = sampleState();
  const full = pdfPageBounds(state, 3);
  const gon = pdfPageBounds(state, 1);
  assert.ok(gon.W < full.W || gon.H < full.H);
  const svg = buildMapSvg(state, {
    lang: "en",
    maxLevel: 1,
    palette: STAGE_EXPORT_PALETTES.sky,
  });
  const m = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
  assert.ok(m);
  assert.equal(gon.W, Number(m[1]));
  assert.equal(gon.H, Number(m[2]));
});

test("pdfPageBounds handles a root-only map", () => {
  const b = pdfPageBounds(blankState("en"), 3);
  assert.equal(b.W, 320);
  assert.ok(b.H >= 240);
});
