import assert from "node:assert/strict";
import { test } from "node:test";
import { normalizeLayoutMode, topicSize, ROOT_LAYOUT_GAP } from "./layout-mode.ts";
import {
  normalizeLayoutMode as viaBarrelNormalize,
  topicSize as viaBarrelTopicSize,
  ROOT_LAYOUT_GAP as viaBarrelGap,
} from "./mindmap.ts";
import { NODE_IMAGE_H } from "./node-media.ts";
import { nodeSizeFor } from "./node-size.ts";

const topic = (text = "Hello", extra = {}) => ({
  id: 2, text: { en: text }, def: {}, done: false, parent: 1, level: 2,
  icon: null, url: null, x: 0, y: 0, collapsed: false, ...extra,
});

test("normalizeLayoutMode: known modes pass through, anything else falls back to auto", () => {
  for (const m of ["auto", "topdown", "balanced", "radial", "free"]) {
    assert.equal(normalizeLayoutMode(m), m);
  }
  for (const bogus of [undefined, null, "", "AUTO", "bogus", 42, {}, []]) {
    assert.equal(normalizeLayoutMode(bogus), "auto");
  }
});

test("topicSize: free mode is the fixed 200x38 regardless of text length", () => {
  assert.deepEqual(topicSize(topic("word ".repeat(40).trim()), "free", {}), {
    width: 200, height: 38, lines: 1, subLines: 0,
  });
  assert.deepEqual(topicSize(topic(), "free"), { width: 200, height: 38, lines: 1, subLines: 0 });
});

test("topicSize: free mode adds image height when the topic has an image", () => {
  const withImage = topic("Hello", { image: { r: "media/x.png", k: "image/png", n: "x.png", m: 1, b: 1, h: "x" } });
  const size = topicSize(withImage, "free");
  assert.equal(size.width, 200);
  assert.equal(size.height, 38 + NODE_IMAGE_H);
  assert.equal(size.imageHeight, NODE_IMAGE_H);
});

test("topicSize: non-free modes delegate to nodeSizeFor", () => {
  for (const mode of ["auto", "topdown", "balanced", "radial"]) {
    assert.deepEqual(topicSize(topic(), mode), nodeSizeFor(topic()));
  }
});

test("layout-mode.ts: direct and barrel imports are identical", () => {
  assert.equal(normalizeLayoutMode, viaBarrelNormalize);
  assert.equal(topicSize, viaBarrelTopicSize);
  assert.equal(ROOT_LAYOUT_GAP, viaBarrelGap);
});

test("layout-mode.ts: ROOT_LAYOUT_GAP is 72", () => {
  assert.equal(ROOT_LAYOUT_GAP, 72);
});
