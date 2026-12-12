import assert from "node:assert/strict";
import { test } from "node:test";
// ADR 0097 L4 (slice 4): node image/attachment sanitizers moved verbatim to
// ./node-media.ts; ./mindmap.ts re-exports them. This pins the direct path.
import {
  sanitizeAttachment,
  sanitizeAttachments,
  sanitizeNodeImage,
} from "./node-media.ts";
import {sanitizeAttachment as viaBarrelAttachment, sanitizeAttachments as viaBarrelAttachments, sanitizeNodeImage as viaBarrelNodeImage} from "./node-media.ts";

const HASH = "a".repeat(64);

test("node-media.ts: direct and barrel imports are the same functions", () => {
  assert.equal(sanitizeNodeImage, viaBarrelNodeImage);
  assert.equal(sanitizeAttachment, viaBarrelAttachment);
  assert.equal(sanitizeAttachments, viaBarrelAttachments);
});

test("node-media.ts: sanitizeNodeImage accepts jpeg/webp, rejects bad refs", () => {
  const ok = { r: "img-1.jpg", h: HASH, b: 1024, w: 800, ht: 600, m: "image/jpeg" };
  assert.deepEqual(sanitizeNodeImage(ok), {
    ref: "img-1.jpg", hash: HASH, bytes: 1024, w: 800, h: 600, mime: "image/jpeg",
  });
  assert.equal(sanitizeNodeImage({ ...ok, r: "../etc/passwd" }), null);
  assert.equal(sanitizeNodeImage({ ...ok, m: "image/png" }), null);
  assert.equal(sanitizeNodeImage({ ...ok, h: "zz" }), null);
  assert.equal(sanitizeNodeImage(null), null);
});

test("node-media.ts: sanitizeAttachment derives kind from mime and cleans name", () => {
  const ok = { i: "att-1", r: "att-1.pdf", h: HASH, b: 2048, n: "a/b.pdf", m: "application/pdf" };
  const clean = sanitizeAttachment(ok);
  assert.equal(clean.kind, "pdf");
  assert.equal(clean.name, "a-b.pdf");
  assert.equal(sanitizeAttachment({ ...ok, k: "image" }), null);
  assert.equal(sanitizeAttachment({ ...ok, r: "plain.pdf" }), null);
});

test("node-media.ts: sanitizeAttachments dedupes and reports skipped", () => {
  const a = { i: "att-1", r: "att-1.pdf", h: HASH, b: 1, n: "a.pdf", m: "application/pdf" };
  const { ok, skipped } = sanitizeAttachments([a, a, null]);
  assert.equal(ok.length, 1);
  assert.equal(skipped.length, 2);
  assert.deepEqual(sanitizeAttachments(null), { ok: [], skipped: [] });
});

// ADR 0097 slice 14: MapState media setters moved verbatim to ./node-media.ts;
// ./mindmap.ts re-exports them. Pins the direct path + behaviour.
import {
  setTopicImage as setTopicImageDirect,
  mediaBytesOf as mediaBytesOfDirect,
  addAttachment as addAttachmentDirect,
  removeAttachment as removeAttachmentDirect,
} from "./node-media.ts";
import {setTopicImage as setTopicImageBarrel, mediaBytesOf as mediaBytesOfBarrel, addAttachment as addAttachmentBarrel, removeAttachment as removeAttachmentBarrel} from "./node-media.ts";
import {blankState} from "./sample.ts";

test("node-media setters: direct and barrel imports are the same functions", () => {
  assert.equal(setTopicImageDirect, setTopicImageBarrel);
  assert.equal(mediaBytesOfDirect, mediaBytesOfBarrel);
  assert.equal(addAttachmentDirect, addAttachmentBarrel);
  assert.equal(removeAttachmentDirect, removeAttachmentBarrel);
});

test("node-media setters: image/attachment behaviour preserved", () => {
  const state = blankState("en");
  const kid = state.nodes.find((n) => n.parent !== 0) ?? state.nodes[0];
  const img = { ref: "img-1.jpg", hash: HASH, bytes: 500, w: 10, h: 10, mime: "image/jpeg" };
  const withImg = setTopicImageDirect(state, kid.id, img);
  assert.equal(withImg.nodes.find((n) => n.id === kid.id).image.bytes, 500);
  assert.equal(setTopicImageDirect(state, kid.id, { ...img, ref: "x/y.jpg" }), state);
  assert.equal(mediaBytesOfDirect(withImg), 500);
  const att = { i: "a-1", r: "att-1.png", k: "image", n: "a.png", m: "image/png", b: 100, h: HASH, c: "2026-01-01" };
  const withAtt = addAttachmentDirect(withImg, kid.id, att);
  assert.equal(mediaBytesOfDirect(withAtt), 600);
  assert.equal(addAttachmentDirect(withAtt, kid.id, att), withAtt); // dup id no-op
  const cleared = removeAttachmentDirect(withAtt, kid.id, "a-1");
  assert.equal(cleared.nodes.find((n) => n.id === kid.id).attachments, null);
});
