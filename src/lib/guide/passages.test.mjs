import assert from "node:assert/strict";
import { test } from "node:test";
import { GUIDE_PASSAGES, searchGuide } from "./passages.ts";
import { KEY_CONTRACT, MAP_EDIT_HINT_VI } from "../key-contract.ts";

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

test("ADR0072: guide passages match the key contract (generated, not hand-stated)", () => {
  const byId = Object.fromEntries(GUIDE_PASSAGES.map((p) => [p.id, p]));
  assert.ok(byId["edit-name"].bodyVi.includes(MAP_EDIT_HINT_VI));
  assert.match(byId["edit-name"].bodyVi, /Esc hủy/);
  assert.match(byId["edit-name"].bodyEn, /Esc discards/);
  assert.ok(!byId["edit-name"].bodyVi.includes("Shift+Tab để tách"));
  assert.ok(!byId["add-child"].bodyVi.includes("không đang sửa chữ"));
  assert.match(byId["add-child"].bodyVi, /Tab: thụt cấp/);
  assert.ok(KEY_CONTRACT.some((r) => r.id === "alt-enter-split" && r.surface === "map"));
  assert.ok(KEY_CONTRACT.some((r) => r.id === "enter-filtered" && r.surface === "outline"));
});

test("results are capped at 3 and unknown questions return nothing", () => {
  const hits = searchGuide("chủ đề bản đồ lưu mở thêm sửa", "vi");
  assert.ok(hits.length >= 1 && hits.length <= 3);
  assert.deepEqual(searchGuide("nấu phở như thế nào", "vi"), []);
  assert.deepEqual(searchGuide("", "en"), []);
});
