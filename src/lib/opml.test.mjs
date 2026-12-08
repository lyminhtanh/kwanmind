import assert from "node:assert/strict";
import { test } from "node:test";
import { buildOpml, OPML_MAX_BYTES, OPML_MAX_DEPTH, OPML_MAX_OUTLINES, OpmlError, parseOpml } from "./opml.ts";

const node = (id, parent, level, text, def = {}) => ({
  id,
  parent,
  level,
  text,
  def,
  done: null,
  icon: null,
  x: 0,
  y: 0,
  collapsed: false,
});
const fileState = {
  langs: ["en", "vi"],
  title: { en: "Roadmap", vi: "Lộ trình" },
  links: [],
  source: "",
  nextId: 5,
  nodes: [
    node(1, 0, 1, { en: "Root <&>", vi: "Gốc & <mạnh>" }, { en: "root def", vi: "dòng một\ndòng hai\tcó tab" }),
    node(2, 1, 2, { en: "Only English" }, { en: "english only def" }),
    node(3, 2, 3, { en: "Deep \"quoted\" 'single'", vi: "Sâu \"trích\" 'đơn'" }),
    node(4, 1, 2, { en: "Bee", vi: "Ong" }),
  ],
};
const parseMindmap = () => fileState;

test("export escapes markup and control characters and omits empty notes", () => {
  const state = parseMindmap();
  const { xml, topicCount } = buildOpml(state, { uiLang: "vi", title: "Lộ trình" });
  assert.equal(topicCount, 4);
  assert.match(xml, /<title>Lộ trình<\/title>/);
  assert.match(xml, /text="Gốc &amp; &lt;mạnh&gt;"/);
  assert.match(xml, /_note="dòng một&#10;dòng hai&#9;có tab"/);
  assert.match(xml, /text="Sâu &quot;trích&quot; &apos;đơn&apos;"/);
  // Exactly one root outline, nested children in order.
  assert.equal((xml.match(/<outline /g) ?? []).length, 4);
  assert.ok(xml.indexOf("Gốc") < xml.indexOf("Only English"));
  assert.ok(xml.indexOf("Only English") < xml.indexOf("Sâu"));
  assert.ok(xml.indexOf("Sâu") < xml.indexOf("Ong"));
  // Empty definitions are omitted, never exported empty.
  assert.equal(xml.includes('_note=""'), false);
});

test("export fills missing export-language text from the primary language and counts it", () => {
  const state = parseMindmap();
  const { xml, filled } = buildOpml(state, { uiLang: "vi", title: "Lộ trình" });
  // Only the "Only English" topic lacks Vietnamese text.
  assert.equal(filled, 1);
  assert.match(xml, /text="Only English"/);
  // Its definition falls back the same way without counting as filled text.
  assert.match(xml, /_note="english only def"/);
});

test("import rejects entity declarations and internal DTD subsets before parsing", () => {
  const opts = { lang: "vi", fileName: "x.opml", rootFallback: "Chưa đặt tên" };
  const entity = `<?xml version="1.0"?><!DOCTYPE opml [<!ENTITY x "y">]><opml><body><outline text="A"/></body></opml>`;
  assert.throws(() => parseOpml(entity, opts), (err) => err instanceof OpmlError && err.code === "invalid");
  const subset = `<?xml version="1.0"?><!DOCTYPE opml [<!ELEMENT opml ANY>]><opml><body><outline text="A"/></body></opml>`;
  assert.throws(() => parseOpml(subset, opts), (err) => err instanceof OpmlError && err.code === "invalid");
});

test("hard limits are the PO-OP values", () => {
  assert.equal(OPML_MAX_BYTES, 2 * 1024 * 1024);
  assert.equal(OPML_MAX_OUTLINES, 5000);
  assert.equal(OPML_MAX_DEPTH, 32);
});
