import { test } from "node:test";
import assert from "node:assert/strict";
import { buildOutlineLines, outlineImageState } from "./outline-export.ts";

const topic = (id, parent, level, extra = {}) => ({ id, parent, level, text: { vi: `Chủ đề ${id}` }, def: { vi: `Nghĩa ${id}` }, done: null, color: null, icon: null, url: null, due: null, rpt: null, shape: null, image: null, attachments: [], collapsed: false, x: 0, y: 0, ...extra });
const state = (nodes) => ({ nodes, langs: ["vi"], links: [], title: "" });

test("outline lines: preorder, indent, def/color opt-in only", () => {
  const s = state([
    topic(1, 0, 1),
    topic(2, 1, 2, { color: "mint" }),
    topic(3, 2, 3),
  ]);
  const plain = buildOutlineLines(s, { lang: "vi", maxLevel: 3 });
  assert.deepEqual(plain.map((l) => l.id), [1, 2, 3]);
  assert.deepEqual(plain.map((l) => l.indent), [0, 1, 2]);
  assert.ok(plain.every((l) => !l.def && !l.color));
  const rich = buildOutlineLines(s, { lang: "vi", maxLevel: 3, includeDef: true, includeColor: true, colorLabelOf: (c) => `Màu-${c}` });
  assert.equal(rich[1].def, "Nghĩa 2");
  assert.equal(rich[1].color, "mint");
  assert.equal(rich[1].colorLabel, "Màu-mint");
  assert.equal(rich[0].color, undefined); // neutral never labelled
});

test("outline lines: collapsed branch and over-cap topics excluded", () => {
  const s = state([
    topic(1, 0, 1, { collapsed: true }),
    topic(2, 1, 2),
    topic(3, 1, 2),
    topic(4, 3, 3),
  ]);
  assert.deepEqual(buildOutlineLines(s, { lang: "vi", maxLevel: 3 }).map((l) => l.id), [1]);
  const open = state(s.nodes.map((n) => ({ ...n, collapsed: false })));
  assert.deepEqual(buildOutlineLines(open, { lang: "vi", maxLevel: 2 }).map((l) => l.id), [1, 2, 3]);
});

test("outline image state: none / present / missing blob (other device)", () => {
  const img = { ref: "img-x.jpg", hash: "h", bytes: 1, w: 1, ht: 1, mime: "image/jpeg" };
  assert.equal(outlineImageState({ image: null }, {}), "none");
  assert.equal(outlineImageState({ image: img }, { "img-x.jpg": "blob:x" }), "present");
  assert.equal(outlineImageState({ image: img }, {}), "missing-blob");
});
