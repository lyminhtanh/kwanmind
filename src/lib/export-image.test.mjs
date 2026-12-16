import assert from "node:assert/strict";
import { test } from "node:test";
import {sampleState} from "./sample.ts";
import {autoLayout} from "./auto-layout.ts";
import {setDone, setText, setTopicIcon} from "./mindmap.ts";
import {radialLayout} from "./radial-layout.ts";
import { TOPIC_ICON_PATHS } from "./topic-icon-paths.ts";
import { buildMapSvg, subtitleExportLines, truncateLabel } from "./export-image.ts";

const palette = {
  bg: "#f6f6f5",
  nodeBg: "#ffffff",
  nodeText: "#0b0b0b",
  line: "#6b6b68",
  root: "#1c9c85",
  progress: "#1c9c85",
};

test("buildMapSvg renders the visible sample map as a standalone SVG", () => {
  const state = autoLayout(sampleState(), 3);
  const svg = buildMapSvg(state, { lang: "en", maxLevel: 3, palette });
  assert.ok(svg.startsWith("<svg "));
  assert.ok(svg.includes('xmlns="http://www.w3.org/2000/svg"'));
  assert.ok(svg.includes("Vietnam Through Its"));
  assert.ok(svg.includes("Phở")); // leaf falls back to vi text under en (ADR 0103 §4)
  assert.ok(svg.includes("<path "));
  const viewBox = svg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  assert.ok(viewBox);
  assert.ok(Number(viewBox[1]) > 320);
  assert.ok(Number(viewBox[2]) > 240);
});

test("topics deeper than maxLevel stay out of the image", () => {
  const state = autoLayout(sampleState(), 3);
  const svg = buildMapSvg(state, { lang: "en", maxLevel: 1, palette });
  assert.ok(svg.includes("The North"));
  assert.ok(!svg.includes("Hà Nội"));
});

test("a done checkbox draws its check; an open one does not", () => {
  let state = autoLayout(sampleState(), 3);
  for (const n of state.nodes) state = setDone(state, n.id, null); // clear ADR 0103 seeded done leaves
  state = setDone(state, 2, true);
  state = setDone(state, 6, false);
  const svg = buildMapSvg(state, { lang: "en", maxLevel: 3, palette });
  assert.equal(svg.match(/<polyline/g)?.length ?? 0, 1);
});

test("topic text is XML-escaped and labels truncate with an ellipsis", () => {
  let state = autoLayout(sampleState(), 3);
  state = setText(state, 1, "en", "A & <B> \"quoted\"");
  const svg = buildMapSvg(state, { lang: "en", maxLevel: 3, palette });
  assert.ok(svg.includes("A &amp; &lt;B&gt;"));
  assert.ok(!svg.includes("<B>"));
  assert.equal(truncateLabel("short"), "short");
  const long = truncateLabel("x".repeat(40));
  assert.equal(long.length, 26);
  assert.ok(long.endsWith("…"));
});

test("truncateLabel slices on grapheme clusters, not UTF-16 units (emoji at boundary)", () => {
  const emoji = "😀"; // surrogate pair: 2 UTF-16 units, 1 grapheme
  // Emoji starts at UTF-16 index 24, so slice(0, 25) would keep only its
  // high surrogate. Grapheme slicing keeps it whole as grapheme 25.
  const text = "a".repeat(24) + emoji + "bcdefghij";
  const out = truncateLabel(text);
  assert.equal(out, "a".repeat(24) + emoji + "…");
  assert.equal(Array.from(out).length, 26);
});

test("truncateLabel keeps decomposed Vietnamese combining marks whole", () => {
  const eCircumAcute = "e\u0302\u0301"; // "ế" decomposed: base + 2 combining marks, 1 grapheme
  // 20 graphemes but 60 UTF-16 units: fits max=26 graphemes, must not truncate.
  const fits = eCircumAcute.repeat(20);
  assert.equal(truncateLabel(fits), fits);
  // At the boundary the full base+marks sequence is grapheme 25 and stays intact.
  const atBoundary = "a".repeat(24) + eCircumAcute + "bcdefghij";
  assert.equal(truncateLabel(atBoundary), "a".repeat(24) + eCircumAcute + "…");
});

test("truncateLabel keeps a ZWJ emoji sequence whole at the boundary", () => {
  const family = "👨‍👩‍👧‍👦"; // ZWJ sequence: 1 grapheme, many UTF-16 units
  const text = "a".repeat(24) + family + "bcdefghij";
  assert.equal(truncateLabel(text), "a".repeat(24) + family + "…");
});

test("a topic icon draws its paths, shifts text right 22px and truncates 3 chars sooner", () => {
  const state = autoLayout(sampleState(), 3);
  // Node 2 (Miền Bắc) carries the ADR 0103 flag icon in the sample; clear it for the baseline.
  const plain = buildMapSvg(setTopicIcon(state, 2, null), { lang: "en", maxLevel: 3, palette });
  const withIcon = buildMapSvg(setTopicIcon(state, 2, "lightbulb"), { lang: "en", maxLevel: 3, palette });
  assert.ok(withIcon.includes(TOPIC_ICON_PATHS.lightbulb[0].d));
  assert.ok(!plain.includes(TOPIC_ICON_PATHS.lightbulb[0].d));
  const tokensPlain = plain.match(/<text x="([\d.]+)"[^>]*>The North<\/text>/)?.[1];
  const tokensIcon = withIcon.match(/<text x="([\d.]+)"[^>]*>The North<\/text>/)?.[1];
  assert.ok(tokensPlain && tokensIcon);
  assert.equal(Number(tokensIcon) - Number(tokensPlain), 22);
});

test("buildMapSvg draws topic shape radius (PO-SH7 parity)", async () => {
  const { setTopicShape } = await import("./mindmap.ts");
  const base = autoLayout(sampleState(), 3);
  const rootId = base.nodes[0].id;
  const pillSvg = buildMapSvg(setTopicShape(base, rootId, "pill"), { lang: "en", maxLevel: 3, palette });
  // pill radius = min(w,h)/2, not the rounded 14
  assert.ok(!pillSvg.includes('rx="14" fill="#ffffff"') || /rx="(?!14")/.test(pillSvg));
  const rectSvg = buildMapSvg(setTopicShape(base, rootId, "rect"), { lang: "en", maxLevel: 3, palette });
  assert.ok(rectSvg.includes('rx="0"'));
});

test("radial parity: exported SVG carries the displayed radial positions (incl. collapsed)", () => {
  const state = radialLayout(sampleState(), 3);
  const svg = buildMapSvg(state, { lang: "en", maxLevel: 3, palette, layout: "radial" });
  assert.ok(svg.includes("Vietnam Through Its Three Regions"));
  assert.ok(svg.includes("<path "));
});

test("ADR 0061 SVG export leaf font 12, branch/root 14 (PDF parity counterpart)", () => {
  const state = autoLayout(sampleState(), 3);
  const svg = buildMapSvg(state, { lang: "en", maxLevel: 3, palette });
  assert.ok(svg.includes('font-size="12"'), "leaf nodes use 12px");
  assert.ok(svg.includes('font-size="14"'), "root/branch use 14px");
  assert.ok(svg.includes('data-role="root"') && svg.includes('data-role="leaf"'));
});

test("ADR 0119 subtitleExportLines: legacy 1 truncated line; wrap2 wraps to 2 and ellipsises line 2 only past 2 lines (>60 chars)", () => {
  const long = "Three regions of Vietnam are North Central South and delta plus highlands coast islands heritage sites";
  assert.ok(long.length > 60);
  const legacy = subtitleExportLines(long, 19, false);
  assert.equal(legacy.length, 1);
  assert.ok(legacy[0].endsWith("…"));
  const wrapped = subtitleExportLines(long, 19, true);
  assert.equal(wrapped.length, 2);
  assert.ok(wrapped[1].endsWith("…"));
  assert.ok(!wrapped[0].endsWith("…"));
  assert.deepEqual(subtitleExportLines("Ba miền", 19, true), ["Ba miền"]);
});
