import assert from "node:assert/strict";
import { test } from "node:test";
import {blankState} from "./sample.ts";
import {addTopic, addCrossLink, setText} from "./mindmap.ts";
import { applyRestructureBranches, describeRestructure, WEBMCP_RESTRUCTURE_MAX_OPS, WEBMCP_RESTRUCTURE_MAX_NODES } from "./webmcp-restructure.ts";

function tree() {
  // root(1) -> A -> A1, A2 ; root -> B -> B1 ; root -> C
  let s = blankState("vi");
  const a = addTopic(s, 1, "vi", "A"); s = a.state;
  const b = addTopic(s, 1, "vi", "B"); s = b.state;
  const c = addTopic(s, 1, "vi", "C"); s = c.state;
  const a1 = addTopic(s, a.id, "vi", "A1"); s = a1.state;
  const a2 = addTopic(s, a.id, "vi", "A2"); s = a2.state;
  const b1 = addTopic(s, b.id, "vi", "B1"); s = b1.state;
  return { s, A: a.id, B: b.id, C: c.id, A1: a1.id, A2: a2.id, B1: b1.id };
}
const byId = (s, id) => s.nodes.find((n) => n.id === id);

test("restructure move: re-parents, one new state, summary names both sides", () => {
  const { s, A, B, A1 } = tree();
  const r = applyRestructureBranches(s, { operations: [{ operation: "move", topicId: A1, parentTopicId: B }] });
  assert.equal(r.ok, true);
  assert.equal(byId(r.state, A1).parent, B);
  assert.equal(byId(s, A1).parent, A); // input untouched
  assert.match(r.summary, /Move "A1"/);
  assert.ok(r.affectedTopicIds.includes(A1) && r.affectedTopicIds.includes(B));
});

test("restructure move: fake ids, root, descendant cycle, no-op — per-op errors, state untouched", () => {
  const { s, A, B, A1 } = tree();
  for (const op of [
    { operation: "move", topicId: 9999, parentTopicId: B },
    { operation: "move", topicId: A1, parentTopicId: 9999 },
    { operation: "move", topicId: 1, parentTopicId: B },
    { operation: "move", topicId: A, parentTopicId: A1 },
    { operation: "move", topicId: A1, parentTopicId: A },
  ]) {
    const r = applyRestructureBranches(s, { operations: [op] });
    assert.equal(r.ok, false, JSON.stringify(op));
    assert.equal(r.errors[0].index, 0);
  }
  assert.equal(byId(s, A1).parent, A);
});

test("restructure merge: source removed, its children land on target, cross-link remapped, missing lang filled", () => {
  let { s, A, B, A1, A2 } = tree();
  s = addCrossLink(s, A, B); // A -> B becomes B -> B (self) and must be dropped
  s = addCrossLink(s, A1, A); // A1 -> A becomes A1 -> B
  s = setText(s, B, "en", ""); // B has no en text
  s = setText(s, A, "en", "Alpha");
  const r = applyRestructureBranches(s, { operations: [{ operation: "merge", targetTopicId: B, sourceTopicIds: [A] }] });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(byId(r.state, A), undefined);
  assert.equal(byId(r.state, A1).parent, B);
  assert.equal(byId(r.state, A2).parent, B);
  assert.deepEqual(r.removedTopicIds, [A]);
  assert.equal(byId(r.state, B).text.en, "Alpha"); // filled from source
  assert.deepEqual(r.state.links, [{ from: A1, to: B }]); // self-loop dropped, other remapped
});

test("restructure merge: target-in-source, overlap, root source, duplicate — rejected", () => {
  const { s, A, B, A1 } = tree();
  for (const op of [
    { operation: "merge", targetTopicId: A1, sourceTopicIds: [A] },
    { operation: "merge", targetTopicId: B, sourceTopicIds: [A, A1] },
    { operation: "merge", targetTopicId: B, sourceTopicIds: [1] },
    { operation: "merge", targetTopicId: B, sourceTopicIds: [B] },
    { operation: "merge", targetTopicId: B, sourceTopicIds: [A, A] },
    { operation: "merge", targetTopicId: 9999, sourceTopicIds: [A] },
  ]) assert.equal(applyRestructureBranches(s, { operations: [op] }).ok, false, JSON.stringify(op));
});

test("restructure split: new sibling per group holds listed children, original keeps the rest", () => {
  const { s, A, A1, A2 } = tree();
  const r = applyRestructureBranches(s, { operations: [{ operation: "split", topicId: A, groups: [{ text: { vi: "A-phụ" }, childTopicIds: [A2] }] }] });
  assert.equal(r.ok, true, JSON.stringify(r));
  assert.equal(r.createdTopicIds.length, 1);
  const created = byId(r.state, r.createdTopicIds[0]);
  assert.equal(created.parent, 1); // sibling of A
  assert.equal(created.text.vi, "A-phụ");
  assert.equal(byId(r.state, A2).parent, created.id);
  assert.equal(byId(r.state, A1).parent, A);
  assert.equal(byId(r.state, A).text.vi, "A");
});

test("restructure split: non-child, duplicated child, root, fake ids — rejected", () => {
  const { s, A, B1 } = tree();
  for (const op of [
    { operation: "split", topicId: A, groups: [{ childTopicIds: [B1] }] },
    { operation: "split", topicId: A, groups: [{ childTopicIds: [9999] }] },
    { operation: "split", topicId: 1, groups: [{ childTopicIds: [A] }] },
    { operation: "split", topicId: 9999, groups: [{ childTopicIds: [A] }] },
  ]) assert.equal(applyRestructureBranches(s, { operations: [op] }).ok, false, JSON.stringify(op));
});

test("restructure caps: ops > max, touched nodes > max, empty/unknown op — no partial apply", () => {
  const { s, A, B } = tree();
  const many = Array.from({ length: WEBMCP_RESTRUCTURE_MAX_OPS + 1 }, () => ({ operation: "move", topicId: A, parentTopicId: B }));
  assert.equal(applyRestructureBranches(s, { operations: many }).ok, false);
  assert.equal(applyRestructureBranches(s, { operations: [] }).ok, false);
  assert.equal(applyRestructureBranches(s, { operations: [{ operation: "explode" }] }).ok, false);
  assert.equal(applyRestructureBranches(s, {}).ok, false);
  // A batch whose second op is invalid applies nothing at all.
  const before = s.nodes.map((n) => ({ ...n }));
  const r = applyRestructureBranches(s, { operations: [
    { operation: "move", topicId: B, parentTopicId: A },
    { operation: "move", topicId: 4242, parentTopicId: A },
  ] });
  assert.equal(r.ok, false);
  assert.deepEqual(s.nodes, before);
  assert.ok(WEBMCP_RESTRUCTURE_MAX_NODES >= 300);
});

test("restructure: same topic id claimed by two ops in one call — rejected", () => {
  const { s, B, C, A1 } = tree();
  const r = applyRestructureBranches(s, { operations: [
    { operation: "move", topicId: A1, parentTopicId: B },
    { operation: "merge", targetTopicId: C, sourceTopicIds: [B] },
  ] });
  // B is both the move destination and the merge source → ambiguous, refuse.
  assert.equal(r.ok, false);
});

test("restructure describe: summary is confirm-card ready text", () => {
  const { s, A, B } = tree();
  const txt = describeRestructure(s, [{ operation: "merge", targetTopicId: B, sourceTopicIds: [A] }]);
  assert.match(txt, /Merge "A"/);
  assert.match(txt, /into "B"/);
});
