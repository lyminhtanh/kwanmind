import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildMapStateFromUserTemplate,
  checkUserTemplateSave,
  parseUserTemplates,
  serializeUserTemplates,
  snapshotAsUserTemplate,
  MAX_USER_TEMPLATE_TOPICS,
} from "./user-templates.ts";
import { blankState } from "../mindmap.ts";

function sampleState() {
  const s = blankState("vi");
  s.title = { vi: "Bản đồ mẫu" };
  s.nodes = [
    { id: 10, text: { vi: "Gốc" }, def: { vi: "đn" }, done: null, parent: 0, level: 1, icon: null, color: "mint", shape: "pill", url: "https://example.com", due: "2026-09-15", x: 5, y: 6, collapsed: true, image: { ref: "a.jpg", hash: "a".repeat(64), bytes: 10, w: 10, h: 10, mime: "image/jpeg" }, attachments: [{ id: "f1", ref: "f.pdf", kind: "pdf", name: "f.pdf", mime: "application/pdf", bytes: 1, hash: "b".repeat(64) }] },
    { id: 20, text: { vi: "Việc A" }, def: {}, done: true, parent: 10, level: 2, icon: "star", color: "blush", shape: "rect", url: "javascript:alert(1)", due: "2026-01-01", x: 99, y: 99, collapsed: true },
    { id: 30, text: { vi: "Nhánh B" }, def: {}, done: null, parent: 10, level: 2, icon: "flag", color: null, shape: null, x: 1, y: 2, collapsed: false },
  ];
  s.links = [{ from: 20, to: 30 }, { from: 20, to: 999 }];
  s.nextId = 31;
  return s;
}

test("snapshot: giữ text/def/màu/dạng/icon/link ngoài hợp lệ; bỏ due/ảnh/file, link ngoài cây", () => {
  const tpl = snapshotAsUserTemplate(sampleState(), "  Mẫu của tôi ", "t1", 123);
  assert.equal(tpl.name, "Mẫu của tôi");
  assert.equal(tpl.nodes[0].color, "mint");
  assert.equal(tpl.nodes[0].shape, "pill");
  assert.equal(tpl.nodes[0].url, "https://example.com");
  assert.equal(tpl.nodes[1].icon, "star");
  assert.equal(tpl.nodes[1].url, null);
  assert.ok(!("due" in tpl.nodes[0]) && !("image" in tpl.nodes[0]) && !("attachments" in tpl.nodes[0]));
  assert.ok(!("x" in tpl.nodes[0]) && !("collapsed" in tpl.nodes[0]));
  assert.deepEqual(tpl.links, [{ from: 20, to: 30 }]);
});

test("áp mẫu: id mới liên tục, remap parent/link, Việc về chưa làm, không collapsed/due", () => {
  const tpl = snapshotAsUserTemplate(sampleState(), "M", "t1", 1);
  const applied = buildMapStateFromUserTemplate(tpl, "vi");
  assert.deepEqual(applied.nodes.map((n) => n.id), [1, 2, 3]);
  assert.equal(applied.nodes[1].parent, 1);
  assert.deepEqual(applied.links, [{ from: 2, to: 3 }]);
  assert.equal(applied.nodes[1].done, false);
  assert.equal(applied.nodes[0].done, null);
  assert.ok(applied.nodes.every((n) => !n.collapsed && !n.due && !n.image && !n.attachments));
  assert.equal(applied.nodes[1].color, "blush");
  assert.equal(applied.nodes[1].shape, "rect");
  assert.equal(applied.nodes[1].icon, "star");
  assert.equal(applied.nextId, 4);
  // sửa bản đã áp không đụng mẫu
  applied.nodes[0].text.vi = "Đổi";
  assert.equal(tpl.nodes[0].text.vi, "Gốc");
});

test("giới hạn: tên trống, >500 chủ đề, đủ 50 mẫu bị từ chối rõ ràng, không cắt", () => {
  const tpl = snapshotAsUserTemplate(sampleState(), "M", "t1", 1);
  assert.deepEqual(checkUserTemplateSave([], { ...tpl, name: " " }), { ok: false, reason: "name" });
  const big = { ...tpl, nodes: Array.from({ length: MAX_USER_TEMPLATE_TOPICS + 1 }, (_, i) => ({ ...tpl.nodes[0], id: i + 1 })) };
  assert.deepEqual(checkUserTemplateSave([], big), { ok: false, reason: "topics" });
  const full = Array.from({ length: 50 }, (_, i) => ({ ...tpl, id: `id${i}` }));
  assert.deepEqual(checkUserTemplateSave(full, { ...tpl, id: "new" }), { ok: false, reason: "count" });
  assert.equal(checkUserTemplateSave(full, { ...tpl, id: "id0" }).ok, true);
});

test("parse/sanitize: mẫu cũ hỏng bị hạ cấp bằng bỏ trang trí lạ, không lỗi", () => {
  const raw = serializeUserTemplates([
    { v: 1, id: "x", name: "Cũ", createdAt: 1, title: {}, langs: ["vi"], nodes: [{ id: 5, text: { vi: "A" }, def: {}, done: true, parent: 0, level: 1, icon: "nope", url: "ftp://x", shape: "weird", color: "pink" }], links: [{ from: 5, to: 42 }] },
    { bogus: true },
  ]);
  const parsed = parseUserTemplates(raw);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].nodes[0].icon, null);
  assert.equal(parsed[0].nodes[0].url, null);
  assert.equal(parsed[0].nodes[0].shape, null);
  assert.equal(parsed[0].nodes[0].color, "neutral");
  assert.deepEqual(parsed[0].links, []);
  assert.deepEqual(parseUserTemplates("{bad json"), []);
  assert.deepEqual(parseUserTemplates(null), []);
});
