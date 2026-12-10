import assert from "node:assert/strict";
import { test } from "node:test";
import { nearestGuideTitles, searchGuide } from "./passages.ts";

const topId = (q, lang) => searchGuide(q, lang)[0]?.passage.id;

test("required VI questions land on the right passage in top-3", () => {
  assert.equal(topId("làm sao thêm chủ đề con", "vi"), "add-child");
  assert.equal(topId("sửa tên chủ đề như thế nào", "vi"), "edit-name");
  assert.equal(topId("lưu bản đồ lên mây", "vi"), "save-map");
  assert.equal(topId("mở thư viện ở đâu", "vi"), "open-library");
  assert.equal(topId("file bản đồ là gì", "vi"), "map-file");
});

test("required EN questions land on the right passage in top-3", () => {
  assert.equal(topId("how do I add a child topic", "en"), "add-child");
  assert.equal(topId("how to rename a topic", "en"), "edit-name");
  assert.equal(topId("save my map to the cloud", "en"), "save-map");
  assert.equal(topId("open the library", "en"), "open-library");
  assert.equal(topId("what is a map file", "en"), "map-file");
});

test("results are capped at 3 and unknown questions return nothing", () => {
  const hits = searchGuide("chủ đề bản đồ lưu mở thêm sửa", "vi");
  assert.ok(hits.length >= 1 && hits.length <= 3);
  assert.deepEqual(searchGuide("xyzzy plover quux", "vi"), []);
  assert.deepEqual(searchGuide("", "en"), []);
});

test("ADR 0075 refreshed topics land on their passages (VI+EN)", () => {
  assert.ok(searchGuide("thùng rác khôi phục bản đồ", "vi").some((h) => h.passage.id === "trash-restore"));
  assert.equal(topId("opml", "vi"), "opml");
  assert.equal(topId("restore trashed map", "en"), "trash-restore");
  assert.equal(topId("external ai import", "en"), "external-ai");
  assert.equal(topId("phím tắt", "vi"), "shortcuts");
});

test("one-term query can return a passage (ADR 0075 retrieval rule)", () => {
  assert.ok(searchGuide("opml", "en").some((h) => h.passage.id === "opml"));
});

test("nearestGuideTitles returns 3 titles for no-match questions", () => {
  const titles = nearestGuideTitles("xyzzy plover", "en", 3);
  assert.equal(titles.length, 3);
});
