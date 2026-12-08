import assert from "node:assert/strict";
import { test } from "node:test";
import { buildMapSvg, STAGE_EXPORT_PALETTES } from "./export-image.ts";
import { pdfPageBounds } from "./export-pdf.ts";
import { autoLayout, blankState, nodeSizeFor, sampleState, visibleTopics } from "./mindmap.ts";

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

test("auto-layout export bounds match PNG/PDF and the displayed variable node sizes", () => {
  // Same state the screen shows in Bố cục tự động: positions from
  // autoLayout, sizes from the pure nodeSizeFor. PNG (SVG viewBox) and
  // PDF page size must both equal the bounds computed from those
  // displayed sizes (24px pad, 320x240 minimums) — PO-CV6 parity.
  const state = autoLayout(sampleState(), 3);
  const opts = { lang: "en", maxLevel: 3, palette: STAGE_EXPORT_PALETTES.sky, layout: "auto", showSecond: true };
  const svg = buildMapSvg(state, opts);
  const m = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
  assert.ok(m);
  const b = pdfPageBounds(state, 3, { layout: "auto", lang: "en", showSecond: true });
  assert.equal(b.W, Number(m[1]));
  assert.equal(b.H, Number(m[2]));

  const shown = visibleTopics(state, 3).map((n) => {
    const s = nodeSizeFor(n, { primaryLang: "en", secondLang: "vi", showSecond: true });
    return { x: n.x, y: n.y, width: s.width, height: s.height };
  });
  const minX = Math.min(0, ...shown.map((s) => s.x));
  const minY = Math.min(0, ...shown.map((s) => s.y));
  const maxX = Math.max(0, ...shown.map((s) => s.x + s.width));
  const maxY = Math.max(0, ...shown.map((s) => s.y + s.height));
  assert.equal(b.W, Math.max(320, maxX - minX + 48));
  assert.equal(b.H, Math.max(240, maxY - minY + 48));

  // Variable sizes actually flow through: auto bounds differ from the
  // fixed 200x38 free bounds, and the long leaf wraps instead of truncating.
  const free = pdfPageBounds(state, 3);
  assert.notEqual(b.W, free.W);
  assert.ok(shown.some((s) => s.width > 200));
  assert.ok(svg.includes("Often tens of thousands of entries"));
});

test("pdfPageBounds handles a root-only map", () => {
  const b = pdfPageBounds(blankState("en"), 3);
  assert.equal(b.W, 320);
  assert.ok(b.H >= 240);
});
