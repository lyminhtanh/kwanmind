import assert from "node:assert/strict";
import { test } from "node:test";
// ADR 0097 slice 7: node text-measurement moved verbatim to ./node-size.ts;
// ./mindmap.ts imports + re-exports them. Pin the direct import path.
import { LEAF_FONT_SIZE, NODE_FONT_SIZE, wrapLines, nodeSizeFor } from "./node-size.ts";

const topic = (text, extra = {}) => ({ id: 1, parent: 1, level: 1, text: { vi: text }, done: null, collapsed: false, image: null, ...extra });

test("node-size.ts: direct imports keep previous values", () => {
  assert.equal(LEAF_FONT_SIZE, 12);
  assert.equal(NODE_FONT_SIZE, 14);
});

test("node-size.ts: wrapLines and nodeSizeFor behave as before", () => {
  assert.deepEqual(wrapLines("aa bb cc", 3, 3), ["aa", "bb", "cc"]);
  assert.deepEqual(nodeSizeFor(topic("Hi"), {}), { width: 200, height: 38, lines: 1, subLines: 0 });
  assert.equal(nodeSizeFor(topic("x".repeat(30)), {}).width, 288);
  const two = topic("Hello", { text: { vi: "Hello", en: "World" } });
  assert.equal(nodeSizeFor(two, { secondLang: "en", showSecond: true }).subLines, 1);
});

test("node-size.ts: editing reserves the action-grid slot (width + height)", () => {
  const plain = nodeSizeFor(topic("Ý mới"), {});
  const editing = nodeSizeFor(topic("Ý mới"), { editing: true });
  assert.ok(editing.width >= 320, `editing width ${editing.width}`);
  assert.ok(editing.height > plain.height + 100, `editing height ${editing.height} vs plain ${plain.height}`);
  assert.equal(editing.subLines, 0);
});
