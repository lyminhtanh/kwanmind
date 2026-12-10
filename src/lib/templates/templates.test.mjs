import { test } from "node:test";
import assert from "node:assert/strict";
import { TEMPLATE_INDEX, countTemplateNodes, flattenTemplatePreview, loadTemplateBody, templateIndexEntry } from "./templates.ts";
import { buildMapStateFromTemplate } from "./build.ts";
import { blankState } from "../mindmap.ts";

test("catalogue: 8 mẫu, mỗi ≤40 node, ≤3 cấp, nodeCount khớp thân", async () => {
  assert.equal(TEMPLATE_INDEX.length, 8);
  for (const e of TEMPLATE_INDEX) {
    assert.ok(e.name.vi && e.name.en, e.id);
    const body = await loadTemplateBody(e.id);
    assert.equal(countTemplateNodes(body.root), e.nodeCount, e.id);
    assert.ok(e.nodeCount <= 40, e.id);
    const depth = (n) => 1 + Math.max(0, ...(n.children ?? []).map(depth));
    assert.ok(depth(body.root) <= 3, e.id);
  }
});

test("loadTemplateBody: id lạ bị từ chối", async () => {
  await assert.rejects(() => loadTemplateBody("nope"), /Unknown map template/);
  assert.equal(templateIndexEntry("nope"), null);
});

test("áp mẫu: mint id mới, Bản đồ thường, không cờ template, gọi lại ra id như nhau trong state riêng", async () => {
  const body = await loadTemplateBody("checklist");
  const s1 = buildMapStateFromTemplate(body, "vi");
  const s2 = buildMapStateFromTemplate(body, "en");
  assert.equal(s1.nodes.length, s1.nextId - 1);
  assert.deepEqual(s1.nodes.map((n) => n.id), s1.nodes.map((_, i) => i + 1));
  assert.equal(s1.nodes[0].parent, 0);
  assert.ok(s1.nodes.every((n) => n.level >= 1 && n.level <= 3));
  assert.ok(!("template" in s1) && s1.nodes.every((n) => !("template" in n)));
  assert.notEqual(s1.nodes[1].text.vi, s2.nodes[1].text.en ?? "");
  // state đích độc lập với mẫu: sửa s1 không đụng body
  s1.nodes[0].text.vi = "Đã sửa";
  assert.notEqual(body.root.title.vi, "Đã sửa");
});

test("blank từ mẫu = đúng một node gốc như blankState", async () => {
  const body = await loadTemplateBody("blank");
  const s = buildMapStateFromTemplate(body, "vi");
  assert.equal(s.nodes.length, blankState("vi").nodes.length);
});

test("flattenTemplatePreview: depth-first, đúng ngôn ngữ + fallback, cap 20, total đủ", async () => {
  const body = await loadTemplateBody("weekly-plan");
  const full = flattenTemplatePreview(body.root, "vi", 100);
  assert.equal(full.total, countTemplateNodes(body.root));
  assert.equal(full.lines.length, full.total);
  assert.equal(full.lines[0].depth, 0);
  assert.equal(full.lines[0].text, body.root.title.vi);
  assert.ok(full.lines.some((l) => l.depth >= 1));
  const capped = flattenTemplatePreview(body.root, "en");
  assert.equal(capped.lines.length, Math.min(20, full.total));
  assert.equal(capped.total, full.total);
  assert.equal(capped.lines[0].text, body.root.title.en);
});
