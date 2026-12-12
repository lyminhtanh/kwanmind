import assert from "node:assert/strict";
import { test } from "node:test";
import {blankState} from "./sample.ts";
import {addTopic, setDone} from "./mindmap.ts";
import { applyUpsertTopics, buildMindmapContext, detectModelContext, readWebmcpEnabled, writeWebmcpEnabled, WEBMCP_MAX_ITEMS, WEBMCP_MAX_NODES } from "./webmcp.ts";

function base() {
  let s = blankState("vi");
  const r = addTopic(s, 1, "vi", "Con");
  s = r.state;
  return { s, child: r.id };
}

test("webmcp: upsert creates topic with LangMap text/def and new lang", () => {
  const { s, child } = base();
  const r = applyUpsertTopics(s, { items: [{ parentTopicId: child, text: { vi: "Lá", en: "Leaf" }, definition: { en: "a leaf" } }] });
  assert.equal(r.ok, true);
  const t = r.state.nodes.find((n) => n.id === r.affectedTopicIds[0]);
  assert.deepEqual(t.text, { vi: "Lá", en: "Leaf" });
  assert.deepEqual(t.def, { en: "a leaf" });
  assert.ok(r.state.langs.includes("en") && r.state.langs.includes("vi"));
});

test("webmcp: fake topicId/parentTopicId rejected per item, state untouched", () => {
  const { s } = base();
  const r1 = applyUpsertTopics(s, { items: [{ topicId: 9999, text: { vi: "X" } }] });
  assert.equal(r1.ok, false); assert.equal(r1.errors[0].index, 0);
  const r2 = applyUpsertTopics(s, { items: [{ parentTopicId: 9999, text: { vi: "X" } }] });
  assert.equal(r2.ok, false);
  const r3 = applyUpsertTopics(s, { items: [{ topicId: "1", text: { vi: "X" } }] });
  assert.equal(r3.ok, false);
  assert.equal(s.nodes.length, 2);
});

test("webmcp: dueDate only on Việc (done!==null); invalid date rejected", () => {
  const { s, child } = base();
  const bad = applyUpsertTopics(s, { items: [{ topicId: child, dueDate: "2026-01-01" }] });
  assert.equal(bad.ok, false); assert.match(bad.errors[0].error, /Việc/);
  const v = setDone(s, child, false);
  const ok = applyUpsertTopics(v, { items: [{ topicId: child, dueDate: "2026-01-01" }] });
  assert.equal(ok.ok, true); assert.equal(ok.state.nodes.find((n) => n.id === child).due, "2026-01-01");
  const badDate = applyUpsertTopics(v, { items: [{ topicId: child, dueDate: "01/01/2026" }] });
  assert.equal(badDate.ok, false);
});

test("webmcp: caps — >20 items, text >140, bad url/shape/color/icon, duplicate id", () => {
  const { s, child } = base();
  assert.equal(applyUpsertTopics(s, { items: Array.from({ length: WEBMCP_MAX_ITEMS + 1 }, () => ({ parentTopicId: 1, text: { vi: "x" } })) }).ok, false);
  assert.equal(applyUpsertTopics(s, { items: [{ parentTopicId: 1, text: { vi: "x".repeat(141) } }] }).ok, false);
  assert.equal(applyUpsertTopics(s, { items: [{ topicId: child, externalUrl: "ftp://x" }] }).ok, false);
  assert.equal(applyUpsertTopics(s, { items: [{ topicId: child, shape: "hex" }] }).ok, false);
  assert.equal(applyUpsertTopics(s, { items: [{ topicId: child, color: "red" }] }).ok, false);
  assert.equal(applyUpsertTopics(s, { items: [{ topicId: child, icon: "nope" }] }).ok, false);
  assert.equal(applyUpsertTopics(s, { items: [{ topicId: child, text: { vi: "a" } }, { topicId: child, text: { vi: "b" } }] }).ok, false);
  const ok = applyUpsertTopics(s, { items: [{ topicId: child, externalUrl: "https://example.com", shape: "pill", color: "mint" }] });
  assert.equal(ok.ok, true);
});

test("webmcp: context tree caps at WEBMCP_MAX_NODES with truncated flag", () => {
  let s = blankState("vi");
  for (let i = 0; i < WEBMCP_MAX_NODES + 10; i++) s = addTopic(s, 1, "vi", "N" + i).state;
  const r = buildMindmapContext(s, { maxDepth: 2 });
  assert.equal(r.ok, true); assert.equal(r.truncated, true); assert.equal(r.nodeCount, WEBMCP_MAX_NODES);
  const small = buildMindmapContext(blankState("vi"), {});
  assert.equal(small.ok, true); assert.equal(small.truncated, false); assert.equal(small.tree.id, 1);
});

test("webmcp: feature-detect + storage default off", () => {
  assert.equal(detectModelContext({}, {}), null);
  const fake = { registerTool: () => Promise.resolve() };
  assert.equal(detectModelContext({ modelContext: fake }, {}), fake);
  assert.equal(detectModelContext({}, { modelContext: fake }), fake);
  const store = new Map();
  const storage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  assert.equal(readWebmcpEnabled(storage), false);
  writeWebmcpEnabled(true, storage);
  assert.equal(readWebmcpEnabled(storage), true);
});
