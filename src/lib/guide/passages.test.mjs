import assert from "node:assert/strict";
import { test } from "node:test";
import { GUIDE_PASSAGES, nearestGuideTitles, searchGuide } from "./passages.ts";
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
  assert.match(byId["shortcuts"].bodyVi, /Esc hủy chữ đang sửa và giữ chữ cũ/);
  assert.match(byId["shortcuts"].bodyEn, /Esc cancels the draft and keeps the previous text/);
  assert.ok(!/xong: Esc|Esc or Ctrl/i.test(byId["shortcuts"].bodyVi + byId["shortcuts"].bodyEn));
  assert.ok(!byId["edit-name"].bodyVi.includes("Shift+Tab để tách"));
  assert.ok(!byId["add-child"].bodyVi.includes("không đang sửa chữ"));
  assert.match(byId["add-child"].bodyVi, /Tab: thụt cấp/);
  assert.ok(KEY_CONTRACT.some((r) => r.id === "alt-enter-split" && r.surface === undefined));
  assert.ok(KEY_CONTRACT.some((r) => r.id === "enter-filtered" && r.surface === "outline"));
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

test("EU vòng 4: khóa/mở khóa Bản đồ lands on lock-map, before the Library passage (VI+EN)", () => {
  assert.equal(topId("khóa bản đồ rồi mở khóa sao", "vi"), "lock-map");
  assert.equal(topId("đang khóa mở khóa ở đâu", "vi"), "lock-map");
  assert.equal(topId("mở khóa bản đồ", "vi"), "lock-map");
  assert.equal(topId("khóa", "vi"), "lock-map");
  assert.equal(topId("how do I lock and unlock a map", "en"), "lock-map");
  assert.equal(topId("locked unlock map", "en"), "lock-map");
  const byId = Object.fromEntries(GUIDE_PASSAGES.map((p) => [p.id, p]));
  assert.match(byId["lock-map"].bodyVi, /Đang khóa/);
  assert.match(byId["lock-map"].bodyVi, /Mở khóa/);
  assert.match(byId["lock-map"].bodyVi, /vẫn xem, cuộn, phóng to và chọn/);
  assert.match(byId["lock-map"].bodyEn, /Unlock editing/);
});

test("EU vòng 6 luồng 2: familiar tag/metadata words expand to Nhãn màu passage (query-only)", () => {
  assert.equal(topId("tag màu cho chủ đề", "vi"), "style-sheets");
  assert.equal(topId("metadata trên bản đồ là gì", "vi"), "style-sheets");
  assert.equal(topId("gán nhãn cho chủ đề", "vi"), "style-sheets");
  assert.equal(topId("lọc theo nhãn màu", "vi"), "style-sheets");
  assert.ok(searchGuide("tag", "en").some((h) => h.passage.id === "style-sheets"));
  // Expansion must not mutate passage content.
  const byId = Object.fromEntries(GUIDE_PASSAGES.map((p) => [p.id, p]));
  assert.match(byId["style-sheets"].bodyVi, /Nhãn màu/);
  assert.ok(!/tag|metadata/i.test(byId["style-sheets"].bodyVi));
});

test("ADR 0050: guide says static hosts use the device Drive folder, not in-app sign-in (VI+EN)", () => {
  const byId = Object.fromEntries(GUIDE_PASSAGES.map((p) => [p.id, p]));
  for (const id of ["save-map", "cloud-panel"]) {
    assert.match(byId[id].bodyVi, /pages\.dev/);
    assert.match(byId[id].bodyVi, /thư mục Google Drive trên máy này/);
    assert.match(byId[id].bodyVi, /tự đồng bộ khi bạn sửa/);
    assert.match(byId[id].bodyEn, /pages\.dev/);
    assert.match(byId[id].bodyEn, /Google Drive folder on this device/);
    assert.match(byId[id].bodyEn, /syncs itself when you edit/);
    // The device folder is never the API-created Thư mục Kwanmind trên Drive.
    assert.ok(!byId[id].bodyVi.includes("thư mục Kwanmind trên Drive ("));
  }
  // Manual-save wording stays scoped to the non-folder link types.
  assert.match(byId["save-map"].bodyVi, /Ở các cách liên kết khác, bấm Lưu lên mây mới ghi/);
  assert.match(byId["cloud-panel"].bodyEn, /With the other types of link, Save to cloud writes only when you press Save/);
  assert.ok(searchGuide("đồng bộ google drive thư mục trên máy", "vi").some((h) => h.passage.id === "cloud-panel" || h.passage.id === "save-map"));
});

test("nearestGuideTitles returns 3 titles for no-match questions", () => {
  const titles = nearestGuideTitles("xyzzy plover", "en", 3);
  assert.equal(titles.length, 3);
});
