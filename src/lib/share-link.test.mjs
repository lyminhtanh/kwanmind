import assert from "node:assert/strict";
import { test } from "node:test";
import { buildSharePayload, decodeShareFragment, decodeShareFragmentMeta, encodeShareFragment, estimateShareLength, payloadToState, shareCreatedAt, SHARE_MAX_CHARS, ShareLinkError } from "./share-link.ts";

const node = (id, parent, level, text, extra = {}) => ({ id, parent, level, text, def: {}, done: true, icon: null, url: null, shape: null, x: id * 10, y: id * 5, collapsed: true, ...extra });
const state = {
  langs: ["vi", "en"], title: { vi: "Lộ trình" }, source: "secret-source", nextId: 4,
  nodes: [
    node(1, 0, 1, { vi: "Gốc", en: "Root" }),
    node(2, 1, 2, { vi: "Ong", en: "Bee" }, { def: { vi: "định nghĩa" } }),
    node(3, 1, 2, { vi: "Ba", en: "Cee" }),
  ],
  links: [{ from: 2, to: 3 }, { from: 2, to: 99 }],
};

test("payload carries text/def/parent/pos/edges but never progress or source", () => {
  const p = buildSharePayload(state);
  assert.equal(p.v, 1);
  assert.equal(p.nodes[1].parent, 1);
  assert.equal(p.nodes[1].x, 20);
  assert.deepEqual(p.nodes[1].d, { vi: "định nghĩa" });
  const text = JSON.stringify(p);
  assert.ok(!text.includes("done"));
  assert.ok(!text.includes("secret-source"));
  assert.ok(!text.includes('"collapsed"'));
});

test("round-trip preserves nodes/edges/title and resets done/collapsed", async () => {
  const frag = await encodeShareFragment(state);
  assert.ok(frag.length <= SHARE_MAX_CHARS);
  assert.match(frag, /^[A-Za-z0-9_-]+$/);
  const back = await decodeShareFragment(`#map=${frag}`);
  assert.equal(back.nodes.length, 3);
  assert.equal(back.nodes[1].text.en, "Bee");
  assert.equal(back.nodes[1].done, null);
  assert.equal(back.nodes[1].collapsed, false);
  assert.equal(back.title.vi, "Lộ trình");
  assert.deepEqual(back.links, [{ from: 2, to: 3 }]);
  assert.equal(back.nextId, 4);
});

test("oversized map throws too-large", async () => {
  const bigText = Array.from({ length: 4000 }, (_, i) => `chủ-đề-${i}-${Math.sin(i * 12.9898) * 43758.5453 % 1}`).join(" ");
  const big = { ...state, nodes: [state.nodes[0], node(2, 1, 2, { vi: bigText })], links: [] };
  await assert.rejects(encodeShareFragment(big), (e) => e instanceof ShareLinkError && e.code === "too-large");
});

test("estimateShareLength matches the real encoded length and fits", async () => {
  const est = await estimateShareLength(state, 1735689600000);
  const frag = await encodeShareFragment(state, 1735689600000);
  assert.equal(est.length, frag.length);
  assert.equal(est.max, SHARE_MAX_CHARS);
  assert.equal(est.overBy, 0);
  assert.equal(est.fits, true);
});

test("estimateShareLength reports the overage for an oversized map", async () => {
  const bigText = Array.from({ length: 4000 }, (_, i) => `chủ-đề-${i}-${Math.sin(i * 12.9898) * 43758.5453 % 1}`).join(" ");
  const big = { ...state, nodes: [state.nodes[0], node(2, 1, 2, { vi: bigText })], links: [] };
  const est = await estimateShareLength(big);
  assert.equal(est.fits, false);
  assert.ok(est.length > SHARE_MAX_CHARS);
  assert.equal(est.overBy, est.length - SHARE_MAX_CHARS);
});

test("createdAt: new links carry it, old links omit it and still decode", async () => {
  const at = 1735689600000;
  assert.equal(buildSharePayload(state, at).createdAt, at);
  assert.equal(buildSharePayload(state).createdAt, undefined);
  assert.equal(buildSharePayload(state, -1).createdAt, undefined);
  const frag = await encodeShareFragment(state, at);
  const meta = await decodeShareFragmentMeta(`#map=${frag}`);
  assert.equal(meta.createdAt, at);
  assert.equal(meta.state.nodes.length, 3);
  // Old-format payload (no createdAt) still opens, with no provenance date.
  const old = payloadToState({ ...buildSharePayload(state), createdAt: undefined });
  assert.equal(old.nodes.length, 3);
  assert.equal(shareCreatedAt({}), undefined);
  assert.equal(shareCreatedAt({ createdAt: "1735689600000" }), undefined);
  assert.equal(shareCreatedAt({ createdAt: -5 }), undefined);
  assert.equal(shareCreatedAt({ createdAt: at }), at);
});

test("garbage and wrong version are rejected", async () => {
  await assert.rejects(decodeShareFragment("#map=not!!base64"), (e) => e instanceof ShareLinkError && e.code === "invalid");
  assert.throws(() => payloadToState({ v: 99, langs: ["vi"], nodes: [{ id: 1, t: { vi: "x" }, parent: 0 }] }), (e) => e.code === "unsupported");
  assert.throws(() => payloadToState({ v: 1, langs: ["vi"], nodes: [{ id: 1, t: { vi: "x" }, parent: 0 }, { id: 1, t: { vi: "y" }, parent: 1 }] }), (e) => e.code === "invalid");
});

test("ADR 0093: no exp by default (old behaviour unchanged)", () => {
  const p = buildSharePayload(state);
  assert.equal("exp" in p, false);
  assert.equal(buildSharePayload(state, { expiryDays: 0 }).exp, undefined);
});

test("ADR 0093: expiryDays bakes exp = now + days, expiresAt passthrough", () => {
  const now = 1_700_000_000_000;
  assert.equal(buildSharePayload(state, { expiryDays: 1, now }).exp, now + 86_400_000);
  assert.equal(buildSharePayload(state, { expiryDays: 7, now }).exp, now + 7 * 86_400_000);
  assert.equal(buildSharePayload(state, { expiryDays: 30, now }).exp, now + 30 * 86_400_000);
  assert.equal(buildSharePayload(state, { expiresAt: now + 1234 }).exp, now + 1234);
  assert.throws(() => buildSharePayload(state, { expiryDays: 3 }), (e) => e.code === "invalid");
  assert.throws(() => buildSharePayload(state, { expiresAt: -5 }), (e) => e.code === "invalid");
});

test("ADR 0093: payloadToState rejects expired with distinct code, accepts before/at boundary", () => {
  const now = 1_700_000_000_000;
  const p = buildSharePayload(state, { expiryDays: 1, now });
  assert.equal(payloadToState(p, now + 86_400_000 - 1).nodes.length, 3);
  assert.throws(() => payloadToState(p, now + 86_400_000), (e) => e.code === "expired");
  assert.throws(() => payloadToState(p, now + 86_400_001), (e) => e.code === "expired");
  assert.throws(() => payloadToState({ ...p, exp: "soon" }, now), (e) => e.code === "invalid");
  assert.throws(() => payloadToState({ ...p, exp: 0 }, now), (e) => e.code === "invalid");
});

test("ADR 0093: round-trip with expiry opens before, expired after", async () => {
  const now = 1_700_000_000_000;
  const frag = await encodeShareFragment(state, { expiresAt: now + 60_000 });
  assert.equal((await decodeShareFragment(frag, now + 59_999)).nodes.length, 3);
  await assert.rejects(decodeShareFragment(frag, now + 60_000), (e) => e instanceof ShareLinkError && e.code === "expired");
  const never = await encodeShareFragment(state);
  assert.equal((await decodeShareFragment(never, now + 10 * 365 * 86_400_000)).nodes.length, 3);
});
