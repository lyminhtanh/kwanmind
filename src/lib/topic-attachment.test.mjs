import assert from "node:assert/strict";
import { test } from "node:test";
import {sanitizeAttachment, addAttachment, removeAttachment, ATTACHMENT_MAX_BYTES, ATTACHMENTS_MAX_PER_TOPIC} from "./node-media.ts";
import {parseMindmapDetailed} from "./parse.ts";
import {serializeMindmap} from "./serialize.ts";
import { buildOpml } from "./opml.ts";
const goodAt = { i: "a-1", r: "att-0123456789abcdef.pdf", k: "pdf", n: "report.pdf", m: "application/pdf", b: 12345, h: "b".repeat(64), c: "2026-01-01T00:00:00.000Z" };
const imgAt = { i: "a-2", r: "att-0123456789abcdef.png", k: "image", n: "photo.png", m: "image/png", b: 999, h: "c".repeat(64) };
const file = (at) => ({ langs: ["en"], root: { t: { en: "R" }, d: { en: "rd" }, c: [{ t: { en: "K" }, d: { en: "kd" }, l: 2, at }] } });
test("sanitize accepts image/pdf, rejects unsafe", () => {
  assert.ok(sanitizeAttachment(goodAt)); assert.ok(sanitizeAttachment(imgAt));
  assert.equal(sanitizeAttachment({ ...goodAt, r: "report.pdf" }), null);
  assert.equal(sanitizeAttachment({ ...goodAt, r: "att-x.pdf", m: "application/zip", k: "pdf" }), null);
  assert.equal(sanitizeAttachment({ ...goodAt, b: ATTACHMENT_MAX_BYTES + 1 }), null);
  assert.equal(sanitizeAttachment({ ...goodAt, h: "zz" }), null);
  assert.equal(sanitizeAttachment({ ...goodAt, k: "image" }), null);
  assert.equal(sanitizeAttachment({ ...goodAt, n: "  " }), null);
});
test("attachments round-trip as at, cap 10/topic, invalid dropped+reported", () => {
  const { state, skippedAttachments } = parseMindmapDetailed(file([goodAt, imgAt, { ...goodAt, i: "bad", r: "x.pdf" }]));
  assert.deepEqual(skippedAttachments, [{ path: "R/K", ref: "x.pdf" }]);
  const kid = state.nodes.find((n) => n.text.en === "K");
  assert.equal(kid.attachments.length, 2);
  const out = serializeMindmap(state, "en").file.root.c[0];
  assert.deepEqual(out.at, [goodAt, imgAt]);
  assert.ok(!JSON.stringify(out).includes("base64"));
  const many = Array.from({ length: ATTACHMENTS_MAX_PER_TOPIC + 2 }, (_, i) => ({ ...goodAt, i: `a-${i}`, r: `att-00000000000000${i}.pdf`, h: "b".repeat(64) }));
  const r2 = parseMindmapDetailed(file(many));
  assert.equal(r2.state.nodes.find((n) => n.text.en === "K").attachments.length, ATTACHMENTS_MAX_PER_TOPIC);
  assert.deepEqual(r2.skippedAttachments, many.slice(ATTACHMENTS_MAX_PER_TOPIC).map((a) => ({ path: "R/K", ref: a.r })));
});
test("add/removeAttachment enforce cap and dedupe ids", () => {
  const { state } = parseMindmapDetailed(file([goodAt]));
  const kid = state.nodes.find((n) => n.text.en === "K");
  assert.equal(addAttachment(state, kid.id, goodAt), state); // dup id
  const s2 = addAttachment(state, kid.id, imgAt);
  assert.equal(s2.nodes.find((n) => n.id === kid.id).attachments.length, 2);
  const s3 = removeAttachment(s2, kid.id, "a-1");
  assert.deepEqual(s3.nodes.find((n) => n.id === kid.id).attachments.map((a) => a.id), ["a-2"]);
  assert.equal(removeAttachment(s3, kid.id, "nope"), s3);
});
test("OPML carries only attachmentRefs names, never bytes", () => {
  const { state } = parseMindmapDetailed(file([goodAt]));
  const xml = buildOpml(state, { uiLang: "en", title: "T" }).xml;
  assert.ok(xml.includes(`attachmentRefs="att-0123456789abcdef.pdf"`));
  assert.ok(!xml.includes("base64"));
});
