import assert from "node:assert/strict";
import { test } from "node:test";
import { buildMapSvg, STAGE_EXPORT_PALETTES } from "./export-image.ts";
import { pdfPageBounds } from "./export-pdf.ts";
import {autoLayout} from "./auto-layout.ts";
import {topDownLayout} from "./topdown-layout.ts";
import {balancedLayout} from "./balanced-layout.ts";
import {blankState, sampleState} from "./sample.ts";
import { nodeSizeFor } from "./node-size.ts";
import { visibleTopics } from "./visibility.ts";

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
  assert.ok(svg.includes("Chợ Bến Thành"));
});

test("topdown export bounds match PNG/PDF/displayed bounds and connector leaves the parent bottom", () => {
  const state = topDownLayout(sampleState(), 3);
  const opts = { lang: "en", maxLevel: 3, palette: STAGE_EXPORT_PALETTES.sky, layout: "topdown", showSecond: true };
  const svg = buildMapSvg(state, opts);
  const m = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
  assert.ok(m);
  const b = pdfPageBounds(state, 3, { layout: "topdown", lang: "en", showSecond: true });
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
  // First parent→child path starts at the parent's bottom-centre (the root
  // is the first visible topic in node order, at y=24 after normalisation).
  const rootNode = visibleTopics(state, 3)[0];
  const rootSize = nodeSizeFor(rootNode, { primaryLang: "en", secondLang: "vi", showSecond: true });
  const root = { x: rootNode.x, y: rootNode.y, width: rootSize.width, height: rootSize.height };
  assert.equal(root.y, 24);
  const firstPath = svg.match(/<path d="M([\d.]+) ([\d.]+)C/);
  assert.ok(firstPath, svg.slice(0, 400));
  assert.equal(Number(firstPath[1]), Math.round((root.x + root.width / 2 + 24) * 10) / 10);
  assert.equal(Number(firstPath[2]), Math.round((root.y + root.height + 24) * 10) / 10);
});

test("pdfPageBounds handles a root-only map", () => {
  const b = pdfPageBounds(blankState("en"), 3);
  assert.equal(b.W, 320);
  assert.ok(b.H >= 240);
});

test("balanced export bounds match PNG/PDF/displayed bounds (ADR 0034 parity)", () => {
  const state = balancedLayout(sampleState(), 3);
  const opts = { lang: "en", maxLevel: 3, palette: STAGE_EXPORT_PALETTES.sky, layout: "balanced", showSecond: true };
  const svg = buildMapSvg(state, opts);
  const m = svg.match(/width="([\d.]+)" height="([\d.]+)"/);
  assert.ok(m);
  const b = pdfPageBounds(state, 3, { layout: "balanced", lang: "en", showSecond: true });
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
  assert.ok(svg.includes('<path d="M'));
});
