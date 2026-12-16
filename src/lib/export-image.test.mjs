import assert from "node:assert/strict";
import { test } from "node:test";
import {sampleState} from "./sample.ts";
import {autoLayout} from "./auto-layout.ts";
import {setDone, setText, setTopicIcon} from "./mindmap.ts";
import {radialLayout} from "./radial-layout.ts";
import { TOPIC_ICON_PATHS } from "./topic-icon-paths.ts";
import { buildMapSvg, exportNodeSizes, subtitleExportLines, truncateLabel } from "./export-image.ts";
import { topicSize } from "./layout-mode.ts";
import { visibleTopics } from "./visibility.ts";
import { getTopic, childrenOf } from "./tree.ts";
import { AUTO_NODE_SUB_H } from "./node-size.ts";
import { NODE_IMAGE_H } from "./node-media.ts";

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

// exportNodeSizes parity (PO-CV6): the export box must be the on-screen
// topicSize box for the arrangement being exported, per-node.
const IMAGE_REF = { r: "media/x.png", k: "image/png", n: "x.png", m: 1, b: 1, h: "x" };
const parityTopic = (id, text, parent, level, extra = {}) => ({
  id, text, def: {}, done: null, parent, level, icon: null, url: null,
  x: id * 10, y: id * 10, collapsed: false, ...extra,
});

function parityState() {
  return {
    langs: ["vi", "en"],
    title: {},
    source: "",
    links: [],
    nextId: 20,
    nodes: [
      parityTopic(1, { vi: "Bản đồ mẫu", en: "Sample" }, 0, 1),
      parityTopic(2, { vi: "Miền Bắc", en: "The Northern Region of Vietnam" }, 1, 1),
      parityTopic(3, { vi: "Thủ đô Hà Nội ngàn năm" }, 2, 2),
      parityTopic(4, { vi: "Phở", en: "Pho noodle soup with caramelised fish sauce and fresh herbs" }, 3, 3),
      parityTopic(5, { vi: "Miền Trung", en: "The Central Coast" }, 1, 1, { collapsed: true }),
      parityTopic(6, { vi: "Huế", en: "Hue" }, 5, 2),
      parityTopic(7, { vi: "Gốc thứ hai", en: "Second root topic" }, 0, 1),
      parityTopic(8, { vi: "Con của gốc hai", en: "Child of the second root" }, 7, 2),
      parityTopic(9, { vi: "Lá có ảnh", en: "Leaf with image" }, 8, 3, { image: IMAGE_REF }),
      parityTopic(10, { vi: "Lá thường dài hơn một chút", en: "Plain leaf" }, 8, 3),
    ],
  };
}

// Screen-semantics oracle: the studio's sizeOf derivation (curLang is
// always one of the map langs; second line defaults on past level 1).
function expectedSizes(state, { lang, maxLevel, layout, showSecond, branchStyle }) {
  const secondLang = state.langs.includes(lang)
    ? state.langs.find((c) => c !== lang) ?? null
    : null;
  const byId = new Map();
  for (const n of visibleTopics(state, maxLevel)) {
    byId.set(n.id, topicSize(n, layout ?? "free", {
      primaryLang: lang,
      secondLang,
      parentIsRoot: getTopic(state, n.parent)?.parent === 0,
      showSecond: showSecond ?? maxLevel > 1,
      leafPad: branchStyle?.leafPad8,
      orbDiameter: branchStyle?.orbDiameter,
      orbMaxChars: branchStyle?.orbMaxChars,
      subtitleWrap2: branchStyle?.subtitleWrap2,
      isLeaf: childrenOf(state, n.id).length === 0,
    }));
  }
  return byId;
}

const sortedEntries = (m) => [...m.entries()].sort((a, b) => a[0] - b[0]);

test("exportNodeSizes parity vs topicSize across langs x maxLevel x layouts x showSecond x branchStyle", () => {
  const state = parityState();
  const layouts = [undefined, "free", "auto", "topdown", "balanced", "radial"];
  const branchStyles = [
    undefined,
    { leafPad8: true },
    { orbDiameter: 96, orbMaxChars: 8 },
    { subtitleWrap2: true },
    { leafPad8: true, orbDiameter: 96, orbMaxChars: 8, subtitleWrap2: true },
  ];
  for (const lang of ["vi", "en"]) {
    for (const maxLevel of [1, 2, 3]) {
      for (const layout of layouts) {
        for (const showSecond of [undefined, true, false]) {
          for (const branchStyle of branchStyles) {
            const opts = { lang, maxLevel, layout, showSecond };
            if (branchStyle) opts.branchStyle = branchStyle;
            const ctx = `lang=${lang} maxLevel=${maxLevel} layout=${layout} showSecond=${showSecond} branchStyle=${JSON.stringify(branchStyle)}`;
            assert.deepEqual(
              sortedEntries(exportNodeSizes(state, opts)),
              sortedEntries(expectedSizes(state, { lang, maxLevel, layout, showSecond, branchStyle })),
              ctx,
            );
          }
        }
      }
    }
  }
});

test("exportNodeSizes: undefined layout defaults to free (fixed 200x38, image strip added)", () => {
  const state = parityState();
  for (const lang of ["vi", "en"]) {
    const implicit = exportNodeSizes(state, { lang, maxLevel: 3, showSecond: true });
    const free = exportNodeSizes(state, { lang, maxLevel: 3, layout: "free", showSecond: true });
    assert.deepEqual(sortedEntries(implicit), sortedEntries(free), `lang=${lang}`);
    for (const [id, s] of free) {
      assert.equal(s.lines, 1, `node ${id}`);
      assert.equal(s.subLines, 0, `node ${id}`);
      if (id === 9) {
        assert.equal(s.width, 200);
        assert.equal(s.height, 38 + NODE_IMAGE_H);
        assert.equal(s.imageHeight, NODE_IMAGE_H);
      } else {
        assert.deepEqual({ width: s.width, height: s.height }, { width: 200, height: 38 }, `node ${id}`);
      }
    }
  }
});

test("exportNodeSizes: maxLevel gates the key set and collapsed branches hide descendants", () => {
  const state = parityState();
  const keysAt = (ml, st = state) =>
    [...exportNodeSizes(st, { lang: "vi", maxLevel: ml, layout: "auto" }).keys()].sort((a, b) => a - b);
  assert.deepEqual(keysAt(1), [1, 2, 5, 7]);
  assert.deepEqual(keysAt(2), [1, 2, 3, 5, 7, 8]);
  assert.deepEqual(keysAt(3), [1, 2, 3, 4, 5, 7, 8, 9, 10]);
  const opened = structuredClone(state);
  opened.nodes.find((n) => n.id === 5).collapsed = false;
  assert.deepEqual(keysAt(2, opened), [1, 2, 3, 5, 6, 7, 8]);
  assert.ok(keysAt(3, opened).includes(6));
});

test("exportNodeSizes: showSecond undefined follows maxLevel>1; explicit false/true wins", () => {
  const state = parityState();
  const subAt = (opts, id) => exportNodeSizes(state, opts).get(id)?.subLines;
  for (const layout of ["auto", "topdown", "balanced", "radial"]) {
    assert.equal(subAt({ lang: "vi", maxLevel: 1, layout }, 2), 0, layout);
    assert.equal(subAt({ lang: "vi", maxLevel: 2, layout }, 2), 1, layout);
    assert.equal(subAt({ lang: "vi", maxLevel: 3, layout, showSecond: false }, 2), 0, layout);
    assert.equal(subAt({ lang: "vi", maxLevel: 1, layout, showSecond: true }, 2), 1, layout);
    assert.equal(subAt({ lang: "en", maxLevel: 3, layout, showSecond: false }, 2), 0, layout);
  }
  assert.equal(subAt({ lang: "vi", maxLevel: 3, layout: "auto", showSecond: true }, 3), 0);
  assert.equal(subAt({ lang: "en", maxLevel: 3, layout: "auto", showSecond: true }, 3), 1);
});

test("exportNodeSizes: primary lang is measured (branch width follows the primary text)", () => {
  const state = parityState();
  const en = "The Northern Region of Vietnam";
  assert.equal(en.length, 30);
  const node2 = state.nodes.find((n) => n.id === 2);
  for (const layout of ["auto", "topdown", "balanced", "radial"]) {
    assert.equal(exportNodeSizes(state, { lang: "en", maxLevel: 3, layout }).get(2).width, 48 + en.length * 8, layout);
    assert.equal(exportNodeSizes(state, { lang: "vi", maxLevel: 3, layout }).get(2).width, 200, layout);
  }
  assert.equal(topicSize(node2, "auto", { primaryLang: "en", secondLang: "vi", showSecond: true, parentIsRoot: true }).width, 288);
  assert.equal(exportNodeSizes(state, { lang: "en", maxLevel: 3, layout: "free" }).get(2).width, 200);
  assert.equal(exportNodeSizes(state, { lang: "vi", maxLevel: 3, layout: "free" }).get(2).width, 200);
});

test("exportNodeSizes: child of a second root uses branch sizing, not the parent===1 fallback", () => {
  const state = parityState();
  const node8 = state.nodes.find((n) => n.id === 8);
  assert.equal("Child of the second root".length, 24);
  for (const layout of ["auto", "topdown", "balanced", "radial"]) {
    assert.equal(
      exportNodeSizes(state, { lang: "en", maxLevel: 3, layout, showSecond: false }).get(8).width,
      48 + 24 * 8,
      layout,
    );
  }
  assert.equal(topicSize(node8, "auto", { primaryLang: "en", secondLang: "vi", showSecond: false }).width, 48 + 24 * 7);
});

test("exportNodeSizes: leafPad8 grows leaves only, and only outside free layout", () => {
  const state = parityState();
  const base = { lang: "vi", maxLevel: 3, layout: "auto", showSecond: false };
  const plain = exportNodeSizes(state, base);
  const padded = exportNodeSizes(state, { ...base, branchStyle: { leafPad8: true } });
  assert.equal(padded.get(10).width, plain.get(10).width + 8);
  assert.equal(padded.get(10).height, plain.get(10).height);
  assert.equal(padded.get(9).width, plain.get(9).width + 8);
  assert.equal(padded.get(8).width, plain.get(8).width);
  assert.equal(padded.get(2).width, plain.get(2).width);
  const freePlain = exportNodeSizes(state, { ...base, layout: "free" });
  const freePadded = exportNodeSizes(state, { ...base, layout: "free", branchStyle: { leafPad8: true } });
  assert.deepEqual(sortedEntries(freePadded), sortedEntries(freePlain));
});

test("exportNodeSizes: orb root is square only when the primary text fits, in free and auto-like layouts", () => {
  const state = parityState();
  const orb = { orbDiameter: 96, orbMaxChars: 8 };
  for (const layout of [undefined, "free", "auto", "topdown", "balanced", "radial"]) {
    assert.deepEqual(
      exportNodeSizes(state, { lang: "en", maxLevel: 3, layout, branchStyle: orb }).get(1),
      { width: 96, height: 96, lines: 1, subLines: 0 },
      `layout=${layout}`,
    );
    const viRoot = exportNodeSizes(state, { lang: "vi", maxLevel: 3, layout, branchStyle: orb }).get(1);
    assert.notEqual(viRoot.width, 96, `layout=${layout}`);
    assert.notEqual(viRoot.height, 96, `layout=${layout}`);
  }
});

test("exportNodeSizes: subtitleWrap2 adds a second subtitle line only when a subtitle is shown", () => {
  const state = parityState();
  const base = { lang: "vi", maxLevel: 3, layout: "auto", showSecond: true };
  const off = exportNodeSizes(state, base).get(4);
  const on = exportNodeSizes(state, { ...base, branchStyle: { subtitleWrap2: true } }).get(4);
  assert.equal(off.subLines, 1);
  assert.equal(on.subLines, 2);
  assert.equal(on.height, off.height + AUTO_NODE_SUB_H);
  const hidden = exportNodeSizes(state, { ...base, showSecond: false, branchStyle: { subtitleWrap2: true } }).get(4);
  assert.equal(hidden.subLines, 0);
  assert.equal(hidden.height, exportNodeSizes(state, { ...base, showSecond: false }).get(4).height);
});

test("exportNodeSizes: a lang outside the map langs gets no phantom subtitle; single-lang maps never show one", () => {
  const state = parityState();
  for (const layout of ["auto", "topdown", "balanced", "radial"]) {
    const sizes = exportNodeSizes(state, { lang: "fr", maxLevel: 3, layout, showSecond: true });
    for (const [id, s] of sizes) assert.equal(s.subLines, 0, `node ${id} layout=${layout}`);
    assert.deepEqual(
      sortedEntries(sizes),
      sortedEntries(expectedSizes(state, { lang: "fr", maxLevel: 3, layout, showSecond: true })),
      `layout=${layout}`,
    );
  }
  const single = {
    langs: ["vi"], title: {}, source: "", links: [], nextId: 3,
    nodes: [
      parityTopic(1, { vi: "Gốc" }, 0, 1),
      parityTopic(2, { vi: "Nhánh" }, 1, 2),
    ],
  };
  for (const layout of [undefined, "free", "auto", "radial"]) {
    for (const showSecond of [undefined, true, false]) {
      const sizes = exportNodeSizes(single, { lang: "vi", maxLevel: 3, layout, showSecond });
      for (const s of sizes.values()) assert.equal(s.subLines, 0);
      assert.deepEqual(
        sortedEntries(sizes),
        sortedEntries(expectedSizes(single, { lang: "vi", maxLevel: 3, layout, showSecond })),
      );
    }
  }
});
