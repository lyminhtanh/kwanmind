import assert from "node:assert/strict";
import { test } from "node:test";
// ADR 0097 slice 7: node text-measurement moved verbatim to ./node-size.ts;
// ./mindmap.ts imports + re-exports them. Pin the direct import path.
import { LEAF_FONT_SIZE, LEAF_PAD_W, NODE_FONT_SIZE, wrapLines, nodeSizeFor } from "./node-size.ts";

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

test("ADR 0116 leafPad8: leaf width grows by exactly LEAF_PAD_W, non-leaf and pad-off unchanged", () => {
  const leaf = topic("x".repeat(30));
  const plain = nodeSizeFor(leaf, {});
  const padded = nodeSizeFor(leaf, { leafPad: true, isLeaf: true });
  assert.equal(LEAF_PAD_W, 8);
  assert.equal(padded.width, plain.width + 8);
  assert.equal(padded.height, plain.height);
  assert.equal(padded.lines, plain.lines);
  // Non-leaf (has children) never pads, even with leafPad on.
  assert.equal(nodeSizeFor(leaf, { leafPad: true, isLeaf: false }).width, plain.width);
  // Pad flag absent/off: no change (original presets keep old behaviour).
  assert.equal(nodeSizeFor(leaf, { isLeaf: true }).width, plain.width);
  assert.equal(nodeSizeFor(leaf, { leafPad: false, isLeaf: true }).width, plain.width);
  // Pad applies after the 320 cap: a capped leaf still grows by exactly 8.
  const capped = topic("y".repeat(80));
  assert.equal(nodeSizeFor(capped, { leafPad: true, isLeaf: true }).width, nodeSizeFor(capped, {}).width + 8);
});
