import assert from "node:assert/strict";
import { test } from "node:test";
import {
  CONSENT_KEY,
  buildErrorEvent,
  consentAllows,
  defaultConsent,
  digestOf,
  enqueue,
  isValidErrorEvent,
  parseConsent,
  parseQueue,
  reportError,
  routeTemplateOf,
  serializeConsent,
  serializeQueue,
  setConsentTier,
  takeBatch,
  MAX_QUEUE_ERRORS,
} from "./telemetry.ts";

function fakeStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
    removeItem: (k) => map.delete(k),
    map,
  };
}

test("consent defaults OFF; no answer = off; corrupt/version-mismatch = off", () => {
  assert.equal(defaultConsent().tiers.errors, false);
  assert.equal(parseConsent(null).tiers.errors, false);
  assert.equal(parseConsent("not json").tiers.errors, false);
  assert.equal(parseConsent(JSON.stringify({ version: 99, tiers: { errors: true } })).tiers.errors, false);
  assert.equal(parseConsent(serializeConsent(setConsentTier(defaultConsent(), "errors", true, "2026-12-11T00:00:00Z"))).tiers.errors, true);
});

test("consentAllows respects the tier and Do-Not-Track always wins", () => {
  const on = setConsentTier(defaultConsent(), "errors", true, "x");
  assert.equal(consentAllows(on, "errors", { doNotTrack: "0" }), true);
  assert.equal(consentAllows(on, "errors", { doNotTrack: "1" }), false);
  assert.equal(consentAllows(defaultConsent(), "errors", { doNotTrack: "0" }), false);
});

test("buildErrorEvent carries no raw message, stack, ids, or query string", () => {
  const ev = buildErrorEvent({
    error: new Error("Node text SECRET MAP TITLE at https://x/?email=a@b.c"),
    route: "/maps/12345678-aaaa-bbbb-cccc-dddddddddddd?token=zzz",
    lang: "vi",
  });
  assert.equal(isValidErrorEvent(ev), true);
  const json = JSON.stringify(ev);
  assert.ok(!json.includes("SECRET"), json);
  assert.ok(!json.includes("a@b.c"), json);
  assert.ok(!json.includes("token"), json);
  assert.equal(ev.routeTemplate.includes("12345678"), false);
  assert.ok(ev.digest.length <= 64 && /^[a-f0-9]+$/.test(ev.digest));
  assert.equal(digestOf("a"), digestOf("a"));
  assert.notEqual(digestOf("a"), digestOf("b"));
});

test("routeTemplateOf turns numeric/uuid/long segments into placeholders", () => {
  assert.equal(routeTemplateOf("/"), "/");
  assert.equal(routeTemplateOf("/maps/42/topics/7?x=1"), "/maps/:id/topics/:id");
  assert.equal(routeTemplateOf(`/m/${"g".repeat(50)}`), "/m/:slug");
});

test("isValidErrorEvent rejects unknown fields, bad keys, oversized and query routes", () => {
  const good = buildErrorEvent({ error: new Error("boom"), route: "/" });
  assert.equal(isValidErrorEvent(good), true);
  assert.equal(isValidErrorEvent({ ...good, extra: "x" }), false);
  assert.equal(isValidErrorEvent({ ...good, mindmapText: "hi" }), false);
  assert.equal(isValidErrorEvent({ ...good, errorKey: "whatever" }), false);
  assert.equal(isValidErrorEvent({ ...good, digest: "z".repeat(65) }), false);
  assert.equal(isValidErrorEvent({ ...good, routeTemplate: "/a?token=1" }), false);
  assert.equal(isValidErrorEvent({ ...good, app: "other" }), false);
  assert.equal(isValidErrorEvent(null), false);
});

test("queue is FIFO, batches at <=20, discards beyond the error cap", () => {
  let q = { events: [] };
  for (let i = 0; i < MAX_QUEUE_ERRORS + 10; i += 1) {
    q = enqueue(q, buildErrorEvent({ error: new Error(`e${i}`), route: `/r${i}` }));
  }
  assert.equal(q.events.length, MAX_QUEUE_ERRORS);
  assert.equal(q.events[0].routeTemplate, "/r10"); // oldest dropped
  const { batch, rest } = takeBatch(q);
  assert.equal(batch.length, 20);
  assert.equal(rest.events.length, MAX_QUEUE_ERRORS - 20);
  assert.deepEqual(parseQueue(serializeQueue(rest)).events, rest.events);
  assert.deepEqual(parseQueue("junk"), { events: [] });
});

test("reportError sends nothing without consent, endpoint, or kill-switch allow", async () => {
  const ev = buildErrorEvent({ error: new Error("boom"), route: "/" });
  let calls = 0;
  const fetchFn = async () => {
    calls += 1;
    return { ok: true, status: 200, json: async () => ({ enabled: true }) };
  };
  // No consent on device.
  assert.equal(await reportError(ev, { endpoint: "https://t.dev", storage: fakeStorage(), nav: null, fetchFn }), false);
  assert.equal(calls, 0);
  // Consent on but no endpoint configured.
  const on = fakeStorage({ [CONSENT_KEY]: serializeConsent(setConsentTier(defaultConsent(), "errors", true, "x")) });
  assert.equal(await reportError(ev, { endpoint: "", storage: on, nav: null, fetchFn }), false);
  assert.equal(calls, 0);
  // Consent on, kill-switch disabled.
  const off = fakeStorage({
    [CONSENT_KEY]: serializeConsent(setConsentTier(defaultConsent(), "errors", true, "x")),
  });
  const killOff = async () => ({ ok: true, status: 200, json: async () => ({ enabled: false }) });
  assert.equal(await reportError(ev, { endpoint: "https://t.dev", storage: off, nav: null, fetchFn: killOff }), false);
  assert.equal(off.map.has("kwanmind.telemetry.queue.v1"), false);
});

test("reportError posts a batch when consent + kill-switch allow", async () => {
  const ev = buildErrorEvent({ error: new Error("boom"), route: "/" });
  const storage = fakeStorage({
    [CONSENT_KEY]: serializeConsent(setConsentTier(defaultConsent(), "errors", true, "x")),
  });
  const seen = [];
  const fetchFn = async (url, init) => {
    seen.push([url, init?.method ?? "GET"]);
    if (String(url).endsWith("/v1/config")) return { ok: true, status: 200, json: async () => ({ enabled: true }) };
    const body = JSON.parse(init.body);
    assert.equal(body.events.length, 1);
    assert.equal(body.events[0].kind, "error");
    return { ok: true, status: 200, json: async () => ({}) };
  };
  assert.equal(await reportError(ev, { endpoint: "https://t.dev", storage, nav: null, fetchFn }), true);
  assert.deepEqual(seen.map((s) => s[0]), ["https://t.dev/v1/config", "https://t.dev/v1/errors"]);
});
