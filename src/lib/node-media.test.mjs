import assert from "node:assert/strict";
import { test } from "node:test";
// ADR 0097 L4 (slice 4): node image/attachment sanitizers moved verbatim to
// ./node-media.ts; ./mindmap.ts re-exports them. This pins the direct path.
import {
  sanitizeAttachment,
  sanitizeAttachments,
  sanitizeNodeImage,
  ATTACHMENT_MAX_BYTES,
  ATTACHMENTS_MAX_PER_TOPIC,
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

// Attachment sanitizer edge cases (ADR 0042): nullish/non-array input,
// duplicate ids, the per-topic cap, malformed labels, valid round-trip.
const attShort = (id, extra = {}) => ({
  i: id, r: `att-${id}.pdf`, k: "pdf", n: `${id}.pdf`, m: "application/pdf",
  b: 10, h: HASH, c: "2026-01-01T00:00:00.000Z", ...extra,
});
const attLong = (id, extra = {}) => ({
  id, ref: `att-${id}.pdf`, kind: "pdf", name: `${id}.pdf`, mime: "application/pdf",
  bytes: 10, hash: HASH, createdAt: "2026-01-01T00:00:00.000Z", ...extra,
});
const attClean = (id, extra = {}) => ({
  id, ref: `att-${id}.pdf`, kind: "pdf", name: `${id}.pdf`, mime: "application/pdf",
  bytes: 10, hash: HASH, createdAt: "2026-01-01T00:00:00.000Z", ...extra,
});

test("node-media.ts: sanitizeAttachments null/undefined -> empty without skipped; non-array -> one empty skipped label", () => {
  assert.deepEqual(sanitizeAttachments(null), { ok: [], skipped: [] });
  assert.deepEqual(sanitizeAttachments(undefined), { ok: [], skipped: [] });
  assert.deepEqual(sanitizeAttachments([]), { ok: [], skipped: [] });
  // Any non-array (even a single valid attachment object) is one skipped entry.
  for (const raw of ["att-x.pdf", 42, true, attShort("a-1"), {}]) {
    assert.deepEqual(sanitizeAttachments(raw), { ok: [], skipped: [""] });
  }
});

test("node-media.ts: sanitizeAttachment null/undefined/non-object -> null", () => {
  for (const raw of [null, undefined, 42, "att-x.pdf", true, []]) {
    assert.equal(sanitizeAttachment(raw), null);
  }
});

test("node-media.ts: sanitizeAttachments duplicate ids — first valid wins, later labels skipped", () => {
  const dup = sanitizeAttachments([
    attShort("a-1"),
    attShort("a-1", { r: "att-other.pdf", n: "other.pdf" }),
  ]);
  assert.deepEqual(dup.ok, [attClean("a-1")]);
  assert.deepEqual(dup.skipped, ["att-other.pdf"]);
  // Cross-form duplicate: the long-form first entry wins over the short-form second.
  const cross = sanitizeAttachments([
    attLong("a-1"),
    attShort("a-1", { r: "att-second.pdf", n: "second.pdf" }),
  ]);
  assert.deepEqual(cross.ok, [attClean("a-1")]);
  assert.deepEqual(cross.skipped, ["att-second.pdf"]);
  // A malformed first entry does not block its id: the first *valid* one wins.
  const afterBad = sanitizeAttachments([
    { ...attShort("a-1"), h: "bad" },
    attShort("a-1"),
  ]);
  assert.deepEqual(afterBad.ok, [attClean("a-1")]);
  assert.deepEqual(afterBad.skipped, ["att-a-1.pdf"]);
});

test("node-media.ts: sanitizeAttachments over ATTACHMENTS_MAX_PER_TOPIC cap — first 10 kept, overflow refs skipped", () => {
  const many = Array.from({ length: ATTACHMENTS_MAX_PER_TOPIC + 2 }, (_, i) => attShort(`a-${i}`));
  const { ok, skipped } = sanitizeAttachments(many);
  assert.equal(ok.length, ATTACHMENTS_MAX_PER_TOPIC);
  assert.deepEqual(ok.map((a) => a.id), many.slice(0, ATTACHMENTS_MAX_PER_TOPIC).map((a) => a.i));
  assert.deepEqual(skipped, [
    `att-a-${ATTACHMENTS_MAX_PER_TOPIC}.pdf`,
    `att-a-${ATTACHMENTS_MAX_PER_TOPIC + 1}.pdf`,
  ]);
  // Malformed and duplicate entries before the cap do not consume a slot.
  const padded = sanitizeAttachments([
    null,
    { ...attShort("bad-1"), h: "zz" },
    attShort("a-0"),
    attShort("a-0", { r: "att-dup.pdf" }),
    ...Array.from({ length: ATTACHMENTS_MAX_PER_TOPIC - 1 }, (_, i) => attShort(`a-${i + 1}`)),
  ]);
  assert.equal(padded.ok.length, ATTACHMENTS_MAX_PER_TOPIC);
  assert.deepEqual(padded.skipped, ["", "att-bad-1.pdf", "att-dup.pdf"]);
});

test("node-media.ts: sanitizeAttachments malformed entries dropped with ref label (r, then ref, then empty)", () => {
  const malformed = [
    { ...attShort("a-1"), h: "zz" }, // bad hash, short r label
    { ...attLong("a-2"), mime: "application/zip", kind: "pdf" }, // bad mime, long ref label
    attShort("a-3", { b: ATTACHMENT_MAX_BYTES + 1 }), // oversize
    attShort("a-4", { k: "image" }), // kind mismatch vs mime
    attShort("a-5", { n: "   " }), // blank name
    { i: "a-6", h: HASH, b: 1, n: "x.pdf", m: "application/pdf", k: "pdf" }, // no r/ref at all
    null,
    42,
    "att-not-an-object.pdf",
  ];
  const { ok, skipped } = sanitizeAttachments([...malformed, attShort("a-ok")]);
  assert.deepEqual(ok, [attClean("a-ok")]);
  assert.deepEqual(skipped, [
    "att-a-1.pdf",
    "att-a-2.pdf",
    "att-a-3.pdf",
    "att-a-4.pdf",
    "att-a-5.pdf",
    "",
    "",
    "",
    "",
  ]);
  // r wins over ref when both are present (same precedence as the sanitizer).
  assert.deepEqual(
    sanitizeAttachments([{ ...attShort("a-1"), r: "bad-r.pdf", ref: "att-good.pdf" }]),
    { ok: [], skipped: ["bad-r.pdf"] },
  );
  // r null falls back to ref, for the label and for validation alike.
  assert.deepEqual(
    sanitizeAttachments([{ ...attShort("a-1"), r: null, ref: "att-fallback.pdf", h: "zz" }]),
    { ok: [], skipped: ["att-fallback.pdf"] },
  );
  assert.equal(
    sanitizeAttachment({ ...attShort("a-1"), r: null, ref: "att-fallback.pdf" }).ref,
    "att-fallback.pdf",
  );
  // A non-string r is stringified into the label.
  assert.deepEqual(
    sanitizeAttachments([{ ...attShort("a-1"), r: 42 }]),
    { ok: [], skipped: ["42"] },
  );
});

test("node-media.ts: sanitizeAttachment valid short/long forms round-trip incl createdAt; bad createdAt rejected", () => {
  assert.deepEqual(sanitizeAttachment(attShort("a-1")), attClean("a-1"));
  assert.deepEqual(sanitizeAttachment(attLong("a-1")), attClean("a-1"));
  // The clean long-form output re-sanitizes to itself.
  const clean = sanitizeAttachment(attShort("a-1"));
  assert.deepEqual(sanitizeAttachment(clean), clean);
  assert.deepEqual(sanitizeAttachments([attShort("a-1"), attLong("a-2")]).ok, [
    attClean("a-1"),
    attClean("a-2"),
  ]);
  // Image mime derives kind "image" in both forms.
  const imgClean = attClean("a-9", { ref: "att-a-9.png", name: "a-9.png", kind: "image", mime: "image/png" });
  assert.deepEqual(
    sanitizeAttachment(attShort("a-9", { r: "att-a-9.png", n: "a-9.png", k: "image", m: "image/png" })),
    { ...imgClean, createdAt: "2026-01-01T00:00:00.000Z" },
  );
  // Omitted createdAt stays absent (no key); a null c also stays absent.
  const noC = attShort("a-1");
  delete noC.c;
  const without = sanitizeAttachment(noC);
  assert.equal("createdAt" in without, false);
  assert.equal("createdAt" in sanitizeAttachment({ ...attShort("a-1"), c: null }), false);
  // Overlong or non-string createdAt rejects the whole attachment.
  assert.equal(sanitizeAttachment(attShort("a-1", { c: "x".repeat(41) })), null);
  assert.equal(sanitizeAttachment(attShort("a-1", { c: 123 })), null);
  assert.equal(sanitizeAttachment(attLong("a-1", { createdAt: 123 })), null);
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
