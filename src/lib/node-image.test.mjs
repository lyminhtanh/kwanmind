import assert from "node:assert/strict";
import { test } from "node:test";
import {sanitizeNodeImage, setTopicImage, mediaBytesOf, NODE_IMAGE_H, NODE_IMAGE_MAX_BYTES} from "./node-media.ts";
import {parseMindmapDetailed} from "./mindmap.ts";
import {serializeMindmap} from "./serialize.ts";
import {topicSize} from "./layout-mode.ts";
import { buildOpml } from "./opml.ts";

// node-image.ts browser adapter is exercised via sanitizeNodeImage (shared
// pure core). IDB/resize need a browser and are covered by e2e/live check.
const good = { r: "img-0123456789abcdef.jpg", h: "a".repeat(64), b: 120000, w: 800, ht: 600, m: "image/jpeg" };

test("sanitize accepts a valid resized ref and rejects unsafe ones", () => {
  assert.ok(sanitizeNodeImage(good));
  assert.equal(sanitizeNodeImage({ ...good, r: "../etc/passwd" }), null);
  assert.equal(sanitizeNodeImage({ ...good, r: "https://x/y.jpg" }), null);
  assert.equal(sanitizeNodeImage({ ...good, r: "a/b.jpg" }), null);
  assert.equal(sanitizeNodeImage({ ...good, h: "zz" }), null);
  assert.equal(sanitizeNodeImage({ ...good, b: NODE_IMAGE_MAX_BYTES + 1 }), null);
  assert.equal(sanitizeNodeImage({ ...good, w: 4000 }), null);
  assert.equal(sanitizeNodeImage({ ...good, m: "image/png" }), null);
  assert.equal(sanitizeNodeImage({ ...good, m: "data:image/jpeg;base64,AAAA" }), null);
});

test("image survives File serialize/parse round-trip as im, never base64", () => {
  const file = {
    langs: ["en"],
    root: { t: { en: "Root" }, d: { en: "rd" }, c: [{ t: { en: "Kid" }, d: { en: "kd" }, l: 2, im: good }] },
  };
  const { state, skippedImages } = parseMindmapDetailed(file);
  assert.equal(skippedImages.length, 0);
  const kid = state.nodes.find((n) => n.text.en === "Kid");
  assert.equal(kid.image.ref, good.r);
  assert.equal(mediaBytesOf(state), good.b);
  const out = serializeMindmap(state, "en");
  const kidOut = out.file.root.c[0];
  assert.deepEqual(kidOut.im, good);
  assert.ok(!JSON.stringify(out.file).includes("base64"));
});

test("invalid im is dropped and reported, map still loads", () => {
  const file = { langs: ["en"], root: { t: { en: "Root" }, d: { en: "rd" }, c: [{ t: { en: "Kid" }, d: { en: "kd" }, l: 2, im: { ...good, r: "http://evil/x.jpg" } }] } };
  const { state, skippedImages } = parseMindmapDetailed(file);
  assert.equal(skippedImages.length, 1);
  assert.equal(state.nodes.find((n) => n.text.en === "Kid").image, null);
});

test("setTopicImage validates and adds the image strip height", () => {
  const { state } = { state: parseMindmapDetailed({ langs: ["en"], root: { t: { en: "R" }, d: { en: "rd" }, c: [{ t: { en: "K" }, d: { en: "kd" }, l: 2 }] } }).state };
  const kid = state.nodes.find((n) => n.text.en === "K");
  const before = topicSize(kid, "free").height;
  const next = setTopicImage(state, kid.id, { ref: good.r, hash: good.h, bytes: good.b, w: 800, h: 600, mime: "image/jpeg" });
  const after = topicSize(next.nodes.find((n) => n.id === kid.id), "free");
  assert.equal(after.height - before, NODE_IMAGE_H);
  assert.equal(after.imageHeight, NODE_IMAGE_H);
  const rejected = setTopicImage(state, kid.id, { ref: "x/y.jpg", hash: good.h, bytes: 1, w: 1, h: 1, mime: "image/jpeg" });
  assert.equal(rejected, state);
});

test("OPML carries only the optional imageRef attribute, never bytes", () => {
  const { state } = parseMindmapDetailed({ langs: ["en"], root: { t: { en: "Root" }, d: { en: "rd" }, c: [{ t: { en: "Kid" }, d: { en: "kd" }, l: 2, im: good }] } });
  const { xml } = buildOpml(state, { uiLang: "en", title: "T" });
  assert.match(xml, new RegExp(`imageRef="${good.r}"`));
  assert.ok(!xml.includes(good.h), "hash/bytes must not leak into OPML");
  assert.ok(!xml.includes("base64"));
});
