import assert from "node:assert/strict";
import { test } from "node:test";
import { deriveNotePanelModel, topicDepth } from "./note-panel.ts";

const topic = (id, extra = {}) => ({
  id, text: { vi: `T${id}`, en: `E${id}` }, def: {}, done: null, parent: 0, level: 1,
  icon: null, x: 0, y: 0, collapsed: false, ...extra,
});
const map = {
  nodes: [
    topic(1, { level: 1 }),
    topic(2, { parent: 1, level: 2, icon: "star", shape: "pill", color: "red", url: "https://x.test",
               due: "2026-12-20", rpt: "weekly", done: false,
               image: { ref: "m1", bytes: 10 }, attachments: [{ id: "a1" }],
               def: { en: "English def" } }),
    topic(3, { parent: 2, level: 3 }),
  ],
  links: [], langs: ["vi", "en"], title: {}, source: "", nextId: 4,
};
const snap = (over = {}) => deriveNotePanelModel({
  map, displayMap: map, selectedId: 2, curLang: "vi", uiLang: "vi", maxLevel: 3,
  imageUrls: { m1: "blob:m1" }, attachmentUrls: { r1: "blob:r1" }, ...over,
});

test("crumbs walk parents with aligned ids, using curLang text", () => {
  const m = snap();
  assert.deepEqual(m.crumbs, ["T1", "T2"]);
  assert.deepEqual(m.crumbIds, [1, 2]);
  assert.deepEqual(snap({ curLang: "en" }).crumbs, ["E1", "E2"]);
});

test("levels: root flag, parent level, selected level", () => {
  const m = snap();
  assert.equal(m.selectedLevel, 2);
  assert.equal(m.selectedIsRoot, false);
  assert.equal(m.parentLevel, 1);
  assert.equal(snap({ selectedId: 1 }).selectedIsRoot, true);
  assert.equal(snap({ selectedId: 3 }).parentLevel, 2);
});

test("rows flatten displayMap at maxLevel with depth and active flag", () => {
  const m = snap();
  assert.deepEqual(m.rows, [
    { id: 1, text: "T1", level: 1, depth: 0, active: false },
    { id: 2, text: "T2", level: 2, depth: 1, active: true },
    { id: 3, text: "T3", level: 3, depth: 2, active: false },
  ]);
  assert.deepEqual(snap({ maxLevel: 2 }).rows.map((r) => r.id), [1, 2]);
  assert.equal(topicDepth(map, 1), 0);
});

test("per-field values come off the selected topic", () => {
  const m = snap();
  assert.equal(m.iconValue, "star");
  assert.equal(m.shapeValue, "pill");
  assert.equal(m.colorValue, "red");
  assert.equal(m.externalUrl, "https://x.test");
  assert.equal(m.dueValue, "2026-12-20");
  assert.equal(m.rptValue, "weekly");
  assert.equal(m.dueIsMilestone, false);
  assert.equal(m.canEditRecurrence, true);
  assert.equal(m.imageUrl, "blob:m1");
  assert.deepEqual(m.attachments, [{ id: "a1" }]);
  assert.deepEqual(m.langs, ["vi", "en"]);
  assert.equal(m.definition, "");
});

test("plain topic: milestone due, recurrence not editable", () => {
  const m = snap({ selectedId: 3 });
  assert.equal(m.dueIsMilestone, true);
  assert.equal(m.canEditRecurrence, false);
  assert.equal(m.dueValue, null);
});

test("other-language definition hint mirrors studio rule incl. UI-locale name", () => {
  const m = snap();
  assert.equal(m.definitionOtherLang, "en");
  assert.equal(m.definitionOtherLangName, "tiếng Anh");
  assert.equal(snap({ uiLang: "en" }).definitionOtherLangName, "English");
  assert.equal(snap({ curLang: "en" }).definitionOtherLang, null);
});

test("missing selection falls back to root (old studio behaviour)", () => {
  const m = snap({ selectedId: 999 });
  assert.equal(m.selectedIsRoot, true);
  assert.deepEqual(m.crumbIds, [1]);
});

test("image over budget flag", () => {
  const big = { ...map, nodes: map.nodes.map((n) => n.id === 2 ? { ...n, image: { ref: "m1", bytes: 60 * 1024 * 1024 } } : n) };
  assert.equal(snap({ map: big, displayMap: big }).imageOverBudget, true);
  assert.equal(snap().imageOverBudget, false);
});
