import assert from "node:assert/strict";
import { test } from "node:test";
// ADR 0097 slice 5: tree-lookup helpers moved verbatim to ./tree.ts;
// ./mindmap.ts imports + re-exports them. Pin the direct import path.
import { getTopic, childrenOf, descendantsOf, hiddenDescendantCount, topicSubtreeText, treeNavTarget, visiblePreorderIds, visibleNavTarget } from "./tree.ts";
import {getTopic as viaBarrelTopic, childrenOf as viaBarrelChildren, descendantsOf as viaBarrelDesc, topicSubtreeText as viaBarrelText, treeNavTarget as viaBarrelNav, hiddenDescendantCount as viaBarrelCount} from "./tree.ts";

const T = (id, parent, level, text) => ({ id, parent, level, text: { vi: text }, done: false, collapsed: false });
const state = { id: "m", title: "M", langs: ["vi"], nodes: [
  T(1, 0, 0, "Root"), T(2, 1, 1, "A"), T(3, 1, 1, "B"), T(4, 2, 2, "A1"), T(5, 2, 2, "  "), T(6, 4, 3, "A1a"),
], links: [], nextId: 7 };

test("tree.ts: direct and barrel imports are the same function", () => {
  assert.equal(getTopic, viaBarrelTopic);
  assert.equal(childrenOf, viaBarrelChildren);
  assert.equal(descendantsOf, viaBarrelDesc);
  assert.equal(topicSubtreeText, viaBarrelText);
  assert.equal(treeNavTarget, viaBarrelNav);
  assert.equal(hiddenDescendantCount, viaBarrelCount);
});

test("tree.ts: lookup helpers behave as before", () => {
  assert.equal(getTopic(state, 4).text.vi, "A1");
  assert.equal(getTopic(state, 99), undefined);
  assert.deepEqual(childrenOf(state, 1).map((n) => n.id), [2, 3]);
  assert.deepEqual(descendantsOf(state, 2), [4, 6, 5]);
  assert.equal(hiddenDescendantCount(state, 2), 3);
  assert.equal(hiddenDescendantCount(state, 3), 0);
});

test("tree.ts: visible preorder nav crosses levels and skips collapsed subtrees (QA A5)", () => {
  assert.deepEqual(visiblePreorderIds(state), [1, 2, 4, 6, 5, 3]);
  // Down from A1a(6) goes to A1's sibling A2(5) in reading order, not stuck at siblings of 6.
  assert.equal(visibleNavTarget(state, 6, "ArrowDown"), 5);
  assert.equal(visibleNavTarget(state, 5, "ArrowDown"), 3);
  assert.equal(visibleNavTarget(state, 3, "ArrowUp"), 5);
  assert.equal(visibleNavTarget(state, 2, "ArrowRight"), 4);
  assert.equal(visibleNavTarget(state, 4, "ArrowLeft"), 2);
  const collapsed = { ...state, nodes: state.nodes.map((n) => n.id === 2 ? { ...n, collapsed: true } : n) };
  assert.deepEqual(visiblePreorderIds(collapsed), [1, 2, 3]);
  assert.equal(visibleNavTarget(collapsed, 2, "ArrowDown"), 3);
  assert.equal(visibleNavTarget(collapsed, 2, "ArrowRight"), 2); // caller expands first
  assert.deepEqual(visiblePreorderIds(state, 2), [1, 2, 4, 5, 3]);
});

test("tree.ts: nav and subtree text behave as before", () => {
  assert.equal(treeNavTarget(state, 1, "ArrowRight"), 2);
  assert.equal(treeNavTarget(state, 4, "ArrowLeft"), 2);
  assert.equal(treeNavTarget(state, 2, "ArrowDown"), 3);
  assert.equal(treeNavTarget(state, 3, "ArrowDown"), 3);
  assert.deepEqual(topicSubtreeText(state, 2), [
    { id: 2, lang: "vi", text: "A" }, { id: 4, lang: "vi", text: "A1" }, { id: 6, lang: "vi", text: "A1a" },
  ]);
});
