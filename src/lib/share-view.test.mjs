import assert from "node:assert/strict";
import { test } from "node:test";
import { buildStandaloneShareHtml } from "./share-view.ts";

const node = (id, parent, level, text, extra = {}) => ({ id, parent, level, text, def: {}, done: true, icon: null, url: "https://example.com/x", shape: null, x: id * 10, y: id * 5, collapsed: true, ...extra });
const state = {
  langs: ["vi", "en"], title: { vi: "Lộ trình <b>xấu</b>" }, source: "secret-source", nextId: 5,
  nodes: [
    node(1, 0, 1, { vi: "Gốc", en: "Root" }),
    node(2, 1, 2, { vi: "Ong <script>alert(1)</script>", en: "Bee" }, { def: { vi: "định nghĩa" } }),
    node(3, 1, 2, { vi: "Ba", en: "Cee" }),
    node(4, 99, 2, { vi: "Mồ côi", en: "Orphan" }),
  ],
  links: [{ from: 2, to: 3 }, { from: 2, to: 99 }],
};

test("standalone page is self-contained, script-free and escaped", () => {
  const html = buildStandaloneShareHtml(state, { lang: "vi" });
  assert.ok(html.startsWith("<!doctype html>"));
  assert.ok(!/<script/i.test(html));
  assert.ok(!/<link|src=|href=/i.test(html));
  assert.ok(!html.includes("<script>alert(1)</script>"));
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(html.includes("Lộ trình &lt;b&gt;xấu&lt;/b&gt;"));
  assert.ok(html.includes("Ong"));
  assert.ok(html.includes("định nghĩa"));
  assert.ok(html.includes("Mồ côi")); // orphan parent falls back to root list
});

test("never carries progress, source or app keys", () => {
  const html = buildStandaloneShareHtml(state);
  assert.ok(!html.includes("secret-source"));
  assert.ok(!html.includes("done"));
});

test("cross-links only between known topics; lang picks text", () => {
  const html = buildStandaloneShareHtml(state, { lang: "en" });
  assert.ok(html.includes("Bee"));
  assert.ok(html.includes("Bee → Cee"));
  assert.ok(!html.includes("→ Orphan"));
});
