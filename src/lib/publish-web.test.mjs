import assert from "node:assert/strict";
import { test } from "node:test";
import { buildPublishedHtml, buildPublishBatch, buildZip, crc32, enabledWhen, PUBLISH_FORMAT_VERSION, slugifyPublishName } from "./publish-web.ts";
import { getFeatureManifest } from "./features/registry.ts";

const node = (id, parent, text, extra = {}) => ({ id, parent, level: 1, text, def: {}, done: true, icon: null, url: null, shape: null, x: id, y: id, collapsed: false, ...extra });
const state = {
  langs: ["vi", "en"], title: { vi: "Bài <b>đặc biệt</b>" }, source: "APP_KEY=secret", nextId: 4,
  nodes: [
    node(1, 0, { vi: "Gốc", en: "Root" }),
    node(2, 1, { vi: "Ong <script>alert(1)</script>", en: "Bee" }, { def: { vi: "con ong" } }),
    node(3, 1, { vi: "Ba", en: "Cee" }),
  ],
  links: [{ from: 2, to: 3 }],
};

test("published page is a full interactive self-contained snapshot", () => {
  const { html, fileName } = buildPublishedHtml(state, { id: "map-test-1" });
  assert.match(fileName, /\.html$/);
  assert.ok(html.includes(`kwanmind:publish-format v${PUBLISH_FORMAT_VERSION}`));
  assert.ok(html.includes('<meta name="kwanmind:map-id" content="map-test-1">'));
  assert.ok(html.includes("<details")); // reveal definition interactively
  assert.ok(html.includes('type="checkbox"')); // in-page check
  assert.ok(html.includes("speechSynthesis")); // browser TTS, no cloud voice
  assert.ok(html.includes("data-speak"));
  assert.ok(html.includes("Liên kết chéo"));
});

test("escapes user text and exports no progress, source, or secrets", () => {
  const { html } = buildPublishedHtml(state);
  assert.ok(!html.includes("<script>alert(1)</script>"));
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(!html.includes("APP_KEY"));
  assert.ok(!html.includes("secret-source"));
  assert.ok(!html.includes('data:audio'));
  assert.ok(!/http-equiv|src="http|href="http/.test(html));
});

test("images/audio embed only as validated data URIs; audio is opt-in", () => {
  const img = "data:image/png;base64,iVBORw0KGgo=";
  const aud = "data:audio/mpeg;base64,//uQZAAAAAAAAAAAAAAAAAAAA";
  const off = buildPublishedHtml(state, { images: { 2: img }, audio: { 2: aud } });
  assert.ok(off.html.includes(`src="${img}"`));
  assert.ok(!off.html.includes("data:audio"));
  const on = buildPublishedHtml(state, { audio: { 2: aud }, audioOpts: { includeAudio: true } });
  assert.ok(on.html.includes(`src="${aud}"`));
  const evil = buildPublishedHtml(state, { images: { 2: "https://x.test/a.png" } });
  assert.ok(!evil.html.includes("x.test"));
});

test("batch ZIP carries index.html, per-map pages and manifest.json", () => {
  const a = buildPublishedHtml(state, { id: "m1", title: "Một" });
  const b = buildPublishedHtml(state, { id: "m2", title: "Hai" });
  const batch = buildPublishBatch([a, b], "2026-12-09T00:00:00.000Z");
  assert.deepEqual(batch.files.map((f) => f.name), ["index.html", a.fileName, b.fileName, "manifest.json"]);
  assert.ok(batch.files[0].content.includes(a.fileName));
  const manifest = JSON.parse(batch.files.at(-1).content);
  assert.equal(manifest.version, PUBLISH_FORMAT_VERSION);
  assert.equal(manifest.exportedAt, "2026-12-09T00:00:00.000Z");
  assert.equal(manifest.pages.length, 2); assert.equal(manifest.pages[0].id, 'm1');
  const zip = buildZip(batch.files);
  assert.equal(new TextDecoder().decode(zip.slice(0, 4)), "PK\x03\x04");
  assert.ok(new TextDecoder().decode(zip).includes("manifest.json"));
  assert.equal(crc32(new TextEncoder().encode("123456789")), 0xcbf43926);
});

test("publish-web is a gated lazy manifest; slug is stable", () => {
  const m = getFeatureManifest("publish-web");
  assert.ok(m);
  assert.equal(m.enabledWhen(), true);
  assert.equal(enabledWhen(), true);
  assert.equal(slugifyPublishName("Bản đồ đặc biệt!"), "ban-do-dac-biet");
  assert.equal(slugifyPublishName(""), "kwanmind");
});
