import assert from "node:assert/strict";
import { test } from "node:test";
import { patch } from "./patch.ts";
import { blankState } from "./mindmap.ts";

test("patch applies changes to matching node only, immutably", () => {
  const s = blankState("T");
  const id = s.nodes[0].id;
  const next = patch(s, id, { text: { ...s.nodes[0].text, en: "changed" } });
  assert.notEqual(next, s);
  assert.equal(next.nodes[0].text.en, "changed");
  assert.notEqual(s.nodes[0].text.en, "changed");
  assert.equal(next.nodes.length, s.nodes.length);
});

test("patch with unknown id returns equal nodes", () => {
  const s = blankState("T");
  const next = patch(s, 999999, { done: true });
  assert.deepEqual(next.nodes, s.nodes);
});
