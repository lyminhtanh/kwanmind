import assert from "node:assert/strict";
import { test } from "node:test";
import worker from "./index.js";

const ORIGIN = "https://kwanmind.vercel.app";
const TOKEN = "test-ingest-token";

// Minimal in-memory D1 stand-in implementing only the statements the Worker uses.
function fakeDb() {
  const rows = [];
  const match = (sql, args) => {
    if (sql.startsWith("SELECT COUNT(*)")) {
      const [key, day] = args;
      return { n: rows.filter((r) => r.error_key === key && r.day === day).length };
    }
    if (sql.startsWith("SELECT error_key, digest")) {
      const [since] = args;
      const groups = new Map();
      for (const r of rows) {
        if (r.day < since) continue;
        const k = `${r.error_key} ${r.digest}`;
        const g = groups.get(k) ?? { error_key: r.error_key, digest: r.digest, n: 0, last_day: r.day };
        g.n += 1;
        if (r.day > g.last_day) g.last_day = r.day;
        groups.set(k, g);
      }
      return { results: [...groups.values()] };
    }
    return {};
  };
  const prepare = (sql) => ({
    bind(...args) {
      this.args = args;
      return this;
    },
    async first() {
      return match(sql, this.args ?? []);
    },
    async all() {
      return match(sql, this.args ?? []);
    },
    async run() {
      const [, key, digest, route, build, release, lang, tier, day, at] = this.args;
      rows.push({ schema_version: this.args[0], error_key: key, digest, route_template: route, build_id: build, release, lang, consent_tier: tier, day, created_at: at });
      return { success: true };
    },
  });
  return {
    rows,
    prepare,
    async batch(stmts) {
      // Statements were bound via prepare(...).bind(...); run them in order.
      const out = [];
      for (const s of stmts) out.push(await s.run());
      return out;
    },
  };
}

function env(over = {}) {
  return { TELEMETRY_INGEST_TOKEN: TOKEN, DB: fakeDb(), ...over };
}

function req(path, { method = "GET", origin = ORIGIN, token = TOKEN, body } = {}) {
  const headers = {};
  if (origin !== null) headers.Origin = origin;
  if (token !== null) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return new Request(`https://worker.dev${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
}

const ev = (over = {}) => ({
  schemaVersion: 1,
  app: "kwanmind",
  kind: "error",
  errorKey: "render",
  digest: "abcd1234",
  routeTemplate: "/",
  buildId: "test",
  release: "test",
  lang: "vi",
  consentTier: "errors",
  ...over,
});

test("origin allowlist runs first; /v1/config is public on/off only", async () => {
  const bad = await worker.fetch(req("/v1/config", { origin: "https://evil.example.com", token: null }), env());
  assert.equal(bad.status, 403);
  const ok = await worker.fetch(req("/v1/config", { token: null }), env());
  assert.equal(ok.status, 200);
  const body = await ok.json();
  assert.equal(body.enabled, true);
  assert.equal(body.schemaVersion, 1);
  const off = await worker.fetch(req("/v1/config", { token: null }), env({ TELEMETRY_ENABLED: "false" }));
  assert.equal((await off.json()).enabled, false);
});

test("ingest requires the token; wrong/absent token -> 401", async () => {
  const e = env();
  const wrong = await worker.fetch(req("/v1/errors", { method: "POST", token: "nope", body: { events: [ev()] } }), e);
  assert.equal(wrong.status, 401);
  const none = await worker.fetch(req("/v1/errors", { method: "POST", token: null, body: { events: [ev()] } }), e);
  assert.equal(none.status, 401);
  assert.equal(e.DB.rows.length, 0);
});

test("valid events are stored; unknown keys and forbidden fields are dropped, never stored", async () => {
  const e = env();
  const res = await worker.fetch(
    req("/v1/errors", {
      method: "POST",
      body: {
        events: [
          ev(),
          ev({ errorKey: "not-a-key" }),
          ev({ mindmapText: "secret bản đồ" }),
          ev({ routeTemplate: "/a?token=zzz" }),
          ev({ digest: "z".repeat(40) }),
          "junk",
        ],
      },
    }),
    e,
  );
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { accepted: 1, dropped: 5 });
  assert.equal(e.DB.rows.length, 1);
  assert.equal(e.DB.rows[0].error_key, "render");
});

test("batch over 20 and empty batch -> 400", async () => {
  const e = env();
  const big = await worker.fetch(req("/v1/errors", { method: "POST", body: { events: Array.from({ length: 21 }, () => ev()) } }), e);
  assert.equal(big.status, 400);
  const empty = await worker.fetch(req("/v1/errors", { method: "POST", body: { events: [] } }), e);
  assert.equal(empty.status, 400);
});

test("kill-switch off -> 503 disabled, nothing stored", async () => {
  const e = env({ TELEMETRY_ENABLED: "false" });
  const res = await worker.fetch(req("/v1/errors", { method: "POST", body: { events: [ev()] } }), e);
  assert.equal(res.status, 503);
  assert.equal(e.DB.rows.length, 0);
});

test("per-errorKey daily cap -> 429 no-store, nothing stored beyond cap", async () => {
  const e = env();
  const day = new Date().toISOString().slice(0, 10);
  for (let i = 0; i < 1000; i += 1) e.DB.rows.push({ error_key: "render", digest: "x", day });
  const res = await worker.fetch(req("/v1/errors", { method: "POST", body: { events: [ev()] } }), e);
  assert.equal(res.status, 429);
  assert.equal(res.headers.get("Cache-Control"), "no-store");
  assert.equal(e.DB.rows.length, 1000);
  // A different errorKey under its own cap still lands.
  const ok = await worker.fetch(req("/v1/errors", { method: "POST", body: { events: [ev({ errorKey: "sync" })] } }), e);
  assert.equal(ok.status, 200);
});

test("summary returns counts only (no raw rows), token required", async () => {
  const e = env();
  await worker.fetch(req("/v1/errors", { method: "POST", body: { events: [ev(), ev()] } }), e);
  const denied = await worker.fetch(req("/v1/summary", { token: "bad" }), e);
  assert.equal(denied.status, 401);
  const res = await worker.fetch(req("/v1/summary"), e);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.rows.length, 1);
  assert.equal(body.rows[0].n, 2);
  assert.ok(!("route_template" in body.rows[0]));
});
