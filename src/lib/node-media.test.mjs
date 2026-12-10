import assert from "node:assert/strict";
import { test } from "node:test";
// ADR 0097 L4 (slice 4): node image/attachment sanitizers moved verbatim to
// ./node-media.ts; ./mindmap.ts re-exports them. This pins the direct path.
import {
  sanitizeAttachment,
  sanitizeAttachments,
  sanitizeNodeImage,
} from "./node-media.ts";
import {
  sanitizeAttachment as viaBarrelAttachment,
  sanitizeAttachments as viaBarrelAttachments,
  sanitizeNodeImage as viaBarrelNodeImage,
} from "./mindmap.ts";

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
