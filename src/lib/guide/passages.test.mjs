import assert from "node:assert/strict";
import { test } from "node:test";
import { searchGuide } from "./passages.ts";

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
  assert.deepEqual(searchGuide("nấu phở như thế nào", "vi"), []);
  assert.deepEqual(searchGuide("", "en"), []);
});
