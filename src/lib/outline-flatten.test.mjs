// ADR 0097 slice 16: direct tests for ./outline-flatten.ts (extracted
// verbatim from ./mindmap.ts). The barrel re-export must stay identical.
import assert from "node:assert/strict";
import { test } from "node:test";
import { flattenOutline as directFlatten } from "./outline-flatten.ts";
import { flattenOutline as barrelFlatten, blankState, addTopic, setDone } from "./mindmap.ts";

function buildState() {
  let s = blankState("en");
  const a = addTopic(s, 1, "en", "A"); s = a.state;
  const b = addTopic(s, 1, "en", "B"); s = b.state;
  s = addTopic(s, a.id, "en", "A1").state;
  s = addTopic(s, a.id, "en", "A2").state;
  return s;
}

test("flattenOutline: depth-first, barrel identical", () => {
  const s = buildState();
  assert.deepEqual(directFlatten(s, 3), barrelFlatten(s, 3));
  assert.deepEqual(directFlatten(s, 3).map((n) => n.text.en).slice(1), ["A", "A1", "A2", "B"]);
});

test("flattenOutline: maxLevel and collapsed prune, roots included", () => {
  const s = buildState();
  const leveled = { ...s, nodes: s.nodes.map((n) => (n.text.en === "A1" || n.text.en === "A2" ? { ...n, level: 2 } : n)) };
  assert.deepEqual(directFlatten(leveled, 1).map((n) => n.text.en).slice(1), ["A", "B"]);
  const collapsed = { ...s, nodes: s.nodes.map((n) => (n.text.en === "A" ? { ...n, collapsed: true } : n)) };
  assert.deepEqual(directFlatten(collapsed, 3).map((n) => n.text.en).slice(1), ["A", "B"]);
});

test("flattenOutline: only-unfinished keeps unfinished and ancestors only", () => {
  let s = buildState();
  const a = s.nodes.find((n) => n.text.en === "A");
  const b = s.nodes.find((n) => n.text.en === "B");
  s = setDone(setDone(s, a.id, true), b.id, false);
  const names = directFlatten(s, 3, true).map((n) => n.text.en);
  assert.ok(names.includes("B"));
  assert.ok(!names.includes("A"));
  assert.equal(directFlatten(s, 3).length, 5);
});
