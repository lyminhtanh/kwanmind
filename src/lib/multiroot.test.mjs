import {parseMindmap} from "./parse.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import {autoLayout} from "./auto-layout.ts";
import {topDownLayout} from "./topdown-layout.ts";
import {balancedLayout} from "./balanced-layout.ts";
import {nodeRole} from "./mindmap.ts";
import {rootsOf} from "./tree.ts";
import {blankState} from "./sample.ts";
import {descendantsOf, getTopic} from "./tree.ts";
import { nodeSizeFor } from "./node-size.ts";
import { radialLayout } from "./radial-layout.ts";
import { flattenOutline } from "./outline-flatten.ts";
import { serializeMindmap } from "./serialize.ts";
import { ROOT_LAYOUT_GAP } from "./layout-mode.ts";
import { buildPresentationSteps } from "./presentation.ts";
import { branchHulls } from "./visibility.ts";
import { buildOpml } from "./opml.ts";
import { buildMapSvg, STAGE_EXPORT_PALETTES } from "./export-image.ts";

/** Hand-built 2-root forest (ids beyond 1 are secondary roots). */
function forest() {
  const s = blankState();
  const mk = (id, parent, level, en) => ({
    id, parent, level, text: { en }, def: {}, done: null, icon: null, image: null,
    x: 0, y: 0, collapsed: false,
  });
  s.nodes = [
    mk(1, 0, 1, "Root One"),
    mk(2, 1, 1, "Branch A"),
    mk(3, 2, 2, "Leaf A1"),
    mk(4, 2, 2, "Leaf A2"),
    mk(10, 0, 1, "Root Two"),
    mk(11, 10, 1, "Branch B"),
    mk(12, 11, 2, "Leaf B1"),
    mk(13, 11, 2, "Leaf B2"),
    mk(20, 0, 1, "Root Three"),
  ];
  s.nextId = 21;
  return s;
}

function treeBox(state, rootId, mode) {
  const parentIsRoot = (n) => getTopic(state, n.parent)?.parent === 0;
  const ids = [rootId, ...descendantsOf(state, rootId)];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const id of ids) {
    const n = getTopic(state, id);
    const sz = nodeSizeFor(n, { primaryLang: "en", parentIsRoot: parentIsRoot(n) });
    minX = Math.min(minX, n.x); minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + sz.width); maxY = Math.max(maxY, n.y + sz.height);
  }
  return { minX, minY, maxX, maxY, mode };
}

test("ADR 0068 rootsOf + nodeRole by parent===0, branch by parent-is-root", () => {
  const s = forest();
  assert.deepEqual(rootsOf(s).map((r) => r.id), [1, 10, 20]);
  assert.equal(nodeRole(getTopic(s, 10), s), "root");
  assert.equal(nodeRole(getTopic(s, 11), s), "branch");
  assert.equal(nodeRole(getTopic(s, 12), s), "leaf");
  assert.equal(nodeRole(getTopic(s, 1), s), "root");
  // legacy 1-arg fallback unchanged for single-root callers
  assert.equal(nodeRole(getTopic(s, 2)), "branch");
  assert.equal(nodeRole(getTopic(s, 3)), "leaf");
  // every root gets the root width ceiling (420) for long labels
  assert.ok(nodeSizeFor({ ...getTopic(s, 10), text: { en: "x".repeat(80) } }).width > 320);
});

test("ADR 0068 layouts stack 3 roots without overlap in all 4 modes", () => {
  const modes = [
    ["auto", autoLayout, "v"], ["balanced", balancedLayout, "v"],
    ["radial", radialLayout, "v"], ["topdown", topDownLayout, "h"],
  ];
  for (const [name, fn, axis] of modes) {
    const laid = fn(forest(), 3);
    const boxes = rootsOf(laid).map((r) => treeBox(laid, r.id, name));
    assert.equal(boxes.length, 3, name);
    for (let i = 1; i < boxes.length; i++) {
      if (axis === "v") {
        assert.ok(boxes[i].minY >= boxes[i - 1].maxY, `${name}: root ${i} overlaps previous (minY ${boxes[i].minY} < prev maxY ${boxes[i - 1].maxY})`);
        assert.ok(boxes[i].minY - boxes[i - 1].maxY >= 1, `${name}: trees touch`);
      } else {
        assert.ok(boxes[i].minX >= boxes[i - 1].maxX, `${name}: root ${i} overlaps previous horizontally`);
      }
    }
    // root order preserved top-to-bottom / left-to-right
    if (axis === "v") assert.ok(boxes[0].minY < boxes[1].minY && boxes[1].minY < boxes[2].minY, name);
    else assert.ok(boxes[0].minX < boxes[1].minX && boxes[1].minX < boxes[2].minX, name);
    // every node positioned (no root left at origin stack)
    for (const n of laid.nodes) assert.ok(Number.isFinite(n.x) && Number.isFinite(n.y), `${name} node ${n.id}`);
  }
  assert.ok(ROOT_LAYOUT_GAP >= 48);
});

test("ADR 0068 single-root layout is unchanged (min corner 24,24; root pinned)", () => {
  const single = parseMindmap({
    langs: ["en"],
    title: { en: "T" }, source: "",
    root: { t: { en: "R" }, d: { en: "r def" }, l: 1, c: [{ t: { en: "A" }, d: { en: "a def" }, l: 1 }, { t: { en: "B" }, d: { en: "b def" }, l: 1 }] },
  });
  const laid = autoLayout(single, 3);
  const root = getTopic(laid, 1);
  assert.equal(root.x, 24);
  const minY = Math.min(...laid.nodes.map((n) => n.y));
  assert.equal(minY, 24);
  assert.deepEqual(rootsOf(laid).map((r) => r.id), [1]);
});

test("ADR 0068 one-root File is byte-shape unchanged: parse fixture -> serialize equal", () => {
  const fixture = {
    langs: ["en", "vi"], title: { en: "T", vi: "T-vi" }, source: "src",
    root: {
      t: { en: "Root", vi: "Gốc" }, d: { en: "root def", vi: "định nghĩa gốc" }, l: 1,
      c: [
        { t: { en: "A", vi: "A-vi" }, d: { en: "a def", vi: "định nghĩa a" }, l: 1, c: [{ t: { en: "A1", vi: "A1-vi" }, d: { en: "a1 def", vi: "định nghĩa a1" }, l: 2 }] },
        { t: { en: "B", vi: "B-vi" }, d: { en: "b def", vi: "định nghĩa b" }, l: 1 },
      ],
    },
  };
  const state = parseMindmap(structuredClone(fixture));
  const { file } = serializeMindmap(state, "en");
  assert.deepEqual(Object.keys(file).sort(), ["langs", "root", "source", "title"]);
  assert.deepEqual(file, fixture);
});

test("ADR 0068 outline/presentation/hulls walk every root in order", () => {
  const s = forest();
  assert.deepEqual(flattenOutline(s, 3).map((n) => n.id), [1, 2, 3, 4, 10, 11, 12, 13, 20]);
  const steps = buildPresentationSteps(s, 3).filter((x) => x.kind === "topic").map((x) => x.topicId);
  assert.deepEqual(steps, [1, 2, 3, 4, 10, 11, 12, 13, 20]);
  const laid = autoLayout(s, 3);
  const hulls = branchHulls(laid, 3, "auto", (n) => nodeSizeFor(n, { parentIsRoot: getTopic(laid, n.parent)?.parent === 0 }));
  assert.deepEqual(hulls.map((h) => h.branchId).sort((a, b) => a - b), [2, 11]);
});

test("ADR 0068 OPML export: one top-level outline per root; single root = one", () => {
  const { xml } = buildOpml(forest(), { uiLang: "en", title: "Forest" });
  const topLevel = xml.split("\n").filter((l) => /^ {4}<outline /.test(l));
  assert.equal(topLevel.length, 3);
  assert.match(xml, /Root Two/);
  const single = buildOpml(parseMindmap({
    langs: ["en"], title: { en: "T" }, source: "",
    root: { t: { en: "Only" }, d: { en: "o def" }, l: 1, c: [{ t: { en: "Kid" }, d: { en: "k def" }, l: 1 }] },
  }), { uiLang: "en", title: "One" });
  assert.equal(single.xml.split("\n").filter((l) => /^ {4}<outline /.test(l)).length, 1);
});

test("ADR 0068 PNG/SVG export marks secondary root with root role", () => {
  const laid = autoLayout(forest(), 3);
  const svg = buildMapSvg(laid, { lang: "en", maxLevel: 3, palette: STAGE_EXPORT_PALETTES.sky, layout: "auto" });
  assert.match(svg, /data-role="root"[^>]*>Root Two/);
  assert.match(svg, /data-role="branch"[^>]*>Branch B/);
  assert.match(svg, /data-role="leaf"[^>]*>Leaf B1/);
  assert.equal((svg.match(/data-role="root"/g) || []).length, 3);
});
