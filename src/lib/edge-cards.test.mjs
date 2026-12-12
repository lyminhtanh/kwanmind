import assert from "node:assert/strict";
import test from "node:test";
import { computeEdgeCards, edgesExitedBy, edgePanStep, rectIntersects } from "./edge-cards.ts";

const vp = { x: 100, y: 100, width: 200, height: 200 };
const inside = { x: 150, y: 150, width: 40, height: 20 };
const right = { x: 400, y: 150, width: 40, height: 20 };
const left = { x: 0, y: 150, width: 40, height: 20 };
const top = { x: 150, y: 0, width: 40, height: 20 };
const bottom = { x: 150, y: 400, width: 40, height: 20 };

test("inside rect exits no edge", () => {
  assert.deepEqual(edgesExitedBy(inside, vp), []);
  assert.deepEqual(computeEdgeCards([{ id: 2, rect: inside, kind: "child" }], vp), []);
});

test("child outside right -> one right card", () => {
  assert.deepEqual(computeEdgeCards([{ id: 2, rect: right, kind: "child" }], vp), [
    { edge: "right", kind: "child", targetId: 2 },
  ]);
});

test("parent left + child right -> two cards, parent first", () => {
  assert.deepEqual(
    computeEdgeCards([
      { id: 3, rect: right, kind: "child" },
      { id: 1, rect: left, kind: "parent" },
    ], vp),
    [
      { edge: "left", kind: "parent", targetId: 1 },
      { edge: "right", kind: "child", targetId: 3 },
    ],
  );
});

test("hard cap 2: parent wins over child/other when 4 edges exit", () => {
  const cards = computeEdgeCards([
    { id: 2, rect: left, kind: "parent" },
    { id: 3, rect: right, kind: "child" },
    { id: 4, rect: top, kind: "other" },
    { id: 5, rect: bottom, kind: "child" },
  ], vp);
  assert.equal(cards.length, 2);
  assert.deepEqual(cards.map((c) => c.edge), ["left", "right"]);
});

test("one card per edge even with several children that way", () => {
  const cards = computeEdgeCards([
    { id: 2, rect: right, kind: "child" },
    { id: 3, rect: { x: 500, y: 180, width: 40, height: 20 }, kind: "child" },
  ], vp);
  assert.equal(cards.length, 1);
  assert.equal(cards[0].edge, "right");
});

test("parent beats child for the same edge", () => {
  const cards = computeEdgeCards([
    { id: 3, rect: right, kind: "child" },
    { id: 1, rect: { x: 450, y: 160, width: 40, height: 20 }, kind: "parent" },
  ], vp);
  assert.deepEqual(cards, [{ edge: "right", kind: "parent", targetId: 1 }]);
});

test("missing rects are skipped; pan step is half the stage axis", () => {
  assert.deepEqual(computeEdgeCards([{ id: 2, rect: null, kind: "child" }], vp), []);
  assert.equal(edgePanStep(360, 740, "right"), 180);
  assert.equal(edgePanStep(360, 740, "bottom"), 370);
});

test("rectIntersects matches overlap semantics", () => {
  assert.equal(rectIntersects(inside, vp), true);
  assert.equal(rectIntersects(right, vp), false);
});
