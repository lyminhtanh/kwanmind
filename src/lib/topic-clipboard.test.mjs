import assert from "node:assert/strict";
import { test } from "node:test";
import {getTopic} from "./tree.ts";
import {parseMindmap} from "./mindmap.ts";
import { createSession, pasteTopicSession, undoSession } from "./studio.ts";
import { parseTopicClipboard, serializeTopicBranch, pasteTopicBranch, clipboardRoots } from "./topic-clipboard.ts";

const file = {
  langs: ["vi", "en"],
  root: {
    t: { vi: "Gốc", en: "Root" }, d: { vi: "g", en: "r" }, l: 1,
    c: [
      { t: { vi: "A", en: "A" }, d: { vi: "định A", en: "def A" }, l: 2, c: [
        { t: { vi: "A1", en: "A1" }, l: 3 },
      ]},
      { t: { vi: "B", en: "B" }, d: { vi: "định B", en: "def B" }, l: 2 },
    ],
  },
};

function setup() {
  const st = parseMindmap(file);
  // A gets done/checkbox + image ref + attachment; B-A1 cross-link internal, A-root external-ish
  const img = { ref: "img-a.jpg", hash: "a".repeat(64), bytes: 100, w: 10, h: 10, mime: "image/jpeg" };
  const att = { id: "att-old1", ref: "att-oldref1", kind: "pdf", name: "x.pdf", mime: "application/pdf", bytes: 10, hash: "b".repeat(64) };
  const nodes = st.nodes.map((n) => {
    if (n.text.vi === "A") return { ...n, done: true, collapsed: true, image: img, attachments: [att] };
    if (n.text.vi === "B") return { ...n, done: false };
    return n;
  });
  const aId = nodes.find((n) => n.text.vi === "A").id;
  const a1Id = nodes.find((n) => n.text.vi === "A1").id;
  const bId = nodes.find((n) => n.text.vi === "B").id;
  return { ...st, nodes, links: [{ from: aId, to: a1Id }, { from: aId, to: bId }] };
}

test("copy branch keeps fields, drops external cross-link target on paste, remaps internal", () => {
  const st = setup();
  const text = serializeTopicBranch(st, [st.nodes.find((n) => n.text.vi === "A").id]);
  const payload = parseTopicClipboard(text);
  assert.equal(payload.topics.length, 1);
  assert.equal(payload.topics[0].done, true);
  assert.equal(payload.topics[0].collapsed, true);
  assert.equal(payload.topics[0].im?.r, "img-a.jpg", JSON.stringify(payload.topics[0]));
  let n = 0;
  const { state, firstId } = pasteTopicBranch(st, payload, 1, () => `att-new${n++}`);
  const pasted = getTopic(state, firstId);
  assert.equal(pasted.text.vi, "A");
  assert.equal(pasted.done, true);
  assert.equal(pasted.collapsed, true);
  assert.equal(pasted.parent, 1);
  assert.notEqual(pasted.id, st.nodes.find((x) => x.text.vi === "A").id);
  assert.equal(pasted.image?.ref, "img-a.jpg");
  assert.equal(pasted.attachments?.[0].id, "att-new0");
  assert.equal(pasted.attachments?.[0].ref, "att-oldref1");
  const pastedChild = state.nodes.find((x) => x.parent === pasted.id);
  assert.equal(state.links.filter((l) => l.from === pasted.id && l.to === pastedChild.id).length, 1);
  assert.equal(state.links.some((l) => l.from === pasted.id && l.to === st.nodes.find((x) => x.text.vi === "B").id), false);
});

test("root copy becomes children forest; multi roots dedupe descendants", () => {
  const st = setup();
  assert.deepEqual(clipboardRoots(st, [1]), st.nodes.filter((n) => n.parent === 1).map((n) => n.id));
  const a = st.nodes.find((n) => n.text.vi === "A").id;
  const a1 = st.nodes.find((n) => n.text.vi === "A1").id;
  assert.deepEqual(clipboardRoots(st, [a, a1]), [a]);
});

test("level recomputed from new parent, capped at 3", () => {
  const st = setup();
  const a1 = st.nodes.find((n) => n.text.vi === "A1");
  const payload = parseTopicClipboard(serializeTopicBranch(st, [a1.id]));
  const { state, firstId } = pasteTopicBranch(st, payload, a1.id, () => "att-x1");
  assert.equal(getTopic(state, firstId).level, 3);
});

test("paste is one undo step and selects first pasted root without editing", () => {
  const st = setup();
  const s0 = createSession(st);
  const payload = parseTopicClipboard(serializeTopicBranch(st, [st.nodes.find((n) => n.text.vi === "A").id]));
  const s1 = pasteTopicSession(s0, payload, 1);
  assert.equal(s1.undoStack.length, 1);
  assert.equal(s1.editing, null);
  assert.equal(getTopic(s1.map, s1.sel)?.text.vi, "A");
  assert.notEqual(s1.sel, 1);
  const s2 = undoSession(s1);
  assert.equal(s2.map.nodes.length, st.nodes.length);
});

test("locked paste refused; foreign clipboard ignored", () => {
  const st = setup();
  const payload = parseTopicClipboard(serializeTopicBranch(st, [2]));
  const s = { ...createSession(st), locked: true };
  assert.equal(pasteTopicSession(s, payload, 1), s);
  assert.equal(parseTopicClipboard("hello"), null);
  assert.equal(parseTopicClipboard(JSON.stringify({ app: "other", kind: "x", v: 1, topics: [] })), null);
});

test("paste as sibling inserts right after target under its parent, one undo", () => {
  const st = setup();
  const payload = parseTopicClipboard(serializeTopicBranch(st, [st.nodes.find((n) => n.text.vi === "A").id]));
  const aId = st.nodes.find((n) => n.text.vi === "A").id;
  const bId = st.nodes.find((n) => n.text.vi === "B").id;
  const s0 = createSession(st);
  const s1 = pasteTopicSession(s0, payload, getTopic(st, aId).parent, undefined, aId);
  const sibs = s1.map.nodes.filter((n) => n.parent === 1).map((n) => n.text.vi);
  assert.deepEqual(sibs, ["A", "A", "B"]);
  assert.equal(getTopic(s1.map, s1.sel).parent, 1);
  assert.equal(getTopic(s1.map, s1.sel).level, 2);
  const undone = undoSession(s1);
  assert.deepEqual(undone.map.nodes.map((n) => n.text.vi), st.nodes.map((n) => n.text.vi));
  assert.ok(bId);
});
