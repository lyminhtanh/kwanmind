// Kwanmind telemetry Worker (ADR 0099, batch 1: errors only).
// Thin Cloudflare Worker + D1. No analytics SDK, no Google. The client is
// consent-first (default OFF) and hand-rolled; this Worker is the server
// fence: allowlist validation, per-errorKey daily caps, kill-switch config.
//
// Bindings: DB (D1, see schema.sql). Secret: TELEMETRY_INGEST_TOKEN
// (set via `npx wrangler secret put TELEMETRY_INGEST_TOKEN`; the name only
// ever appears in code/docs, never a value). Var: TELEMETRY_ENABLED
// ("false" flips the kill-switch off instantly). Var: ALLOWED_ORIGINS
// (comma-separated, added to the built-in app origins; never "*").
//
// Endpoints:
//   GET  /v1/config   kill-switch + schema info the client caches (1h). Public
//                     (no token): it carries no data, only on/off.
//   POST /v1/errors   ingest a batch (<=20 events). Requires the ingest token
//                     as Bearer. Unknown errorKey / oversized / forbidden
//                     fields are dropped, never stored. At a per-errorKey
//                     daily cap: 429 + Cache-Control: no-store.
//   GET  /v1/summary  counts per errorKey for the last 7 days (token required;
//                     used by the weekly GitHub Action). Never returns raw rows.
//
// Retention: raw rows 90 days (see schema.sql notes + the weekly Action's
// prune). An IP hash is kept <=7 days ONLY if abuse control requires it and
// is never joined to events; batch 1 does not store any IP hash.

const VERSION = 1;
const SCHEMA_VERSION = 1;
const DEFAULT_ORIGINS = ["https://kwanmind.vercel.app", "https://lyminhtanh.github.io"];
const MAX_BATCH = 20;
const MAX_EVENT_BYTES = 2048;
const DAILY_CAP_PER_ERROR_KEY = 1000;

const ERROR_KEYS = new Set(["render", "chunk-load", "sync", "audio", "storage", "network", "unknown"]);
const ALLOWED_FIELDS = new Set([
  "schemaVersion", "app", "kind", "errorKey", "digest",
  "routeTemplate", "buildId", "release", "lang", "consentTier",
]);

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, content-type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length || !a.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function isValidEvent(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  for (const k of Object.keys(value)) if (!ALLOWED_FIELDS.has(k)) return false;
  if (value.schemaVersion !== SCHEMA_VERSION) return false;
  if (value.app !== "kwanmind" || value.kind !== "error") return false;
  if (typeof value.errorKey !== "string" || !ERROR_KEYS.has(value.errorKey)) return false;
  if (typeof value.digest !== "string" || !/^[a-f0-9]{1,64}$/i.test(value.digest)) return false;
  if (
    typeof value.routeTemplate !== "string" || value.routeTemplate.length > 80 ||
    /[?#@]/.test(value.routeTemplate)
  ) return false;
  if (typeof value.buildId !== "string" || value.buildId.length > 64) return false;
  if (typeof value.release !== "string" || value.release.length > 64) return false;
  if (value.lang !== "vi" && value.lang !== "en") return false;
  if (value.consentTier !== "errors") return false;
  try {
    if (JSON.stringify(value).length > MAX_EVENT_BYTES) return false;
  } catch {
    return false;
  }
  return true;
}

function isEnabled(env) {
  return env.TELEMETRY_ENABLED !== "false";
}

async function ingest(request, env, cors) {
  if (!isEnabled(env)) return json({ error: "disabled" }, 503, { ...cors, "Cache-Control": "no-store" });
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400, cors);
  }
  const events = Array.isArray(body?.events) ? body.events : null;
  if (!events || events.length === 0 || events.length > MAX_BATCH) {
    return json({ error: "invalid_batch", maxBatch: MAX_BATCH }, 400, cors);
  }
  const valid = events.filter(isValidEvent);
  const dropped = events.length - valid.length;
  if (!valid.length) return json({ accepted: 0, dropped }, 200, cors);
  if (!env.DB) return json({ error: "storage_not_configured" }, 503, cors);

  const day = new Date().toISOString().slice(0, 10);
  const byKey = new Map();
  for (const ev of valid) byKey.set(ev.errorKey, (byKey.get(ev.errorKey) ?? 0) + 1);

  // Per-errorKey daily caps, counted in D1. At cap: 429 + no-store, nothing stored.
  for (const [errorKey, count] of byKey) {
    const row = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM error_events WHERE error_key = ? AND day = ?",
    ).bind(errorKey, day).first();
    if ((row?.n ?? 0) + count > DAILY_CAP_PER_ERROR_KEY) {
      return json(
        { error: "cap_exceeded", errorKey, dailyCap: DAILY_CAP_PER_ERROR_KEY },
        429,
        { ...cors, "Cache-Control": "no-store" },
      );
    }
  }

  const now = new Date().toISOString();
  const stmts = valid.map((ev) =>
    env.DB.prepare(
      "INSERT INTO error_events (schema_version, error_key, digest, route_template, build_id, release, lang, consent_tier, day, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ).bind(
      ev.schemaVersion, ev.errorKey, ev.digest, ev.routeTemplate,
      ev.buildId, ev.release, ev.lang, ev.consentTier, day, now,
    ),
  );
  await env.DB.batch(stmts);
  return json({ accepted: valid.length, dropped }, 200, cors);
}

async function summary(env, cors) {
  if (!env.DB) return json({ error: "storage_not_configured" }, 503, cors);
  const since = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const { results } = await env.DB.prepare(
    "SELECT error_key, digest, COUNT(*) AS n, MAX(day) AS last_day FROM error_events WHERE day >= ? GROUP BY error_key, digest ORDER BY n DESC LIMIT 200",
  ).bind(since).all();
  return json({ since, rows: results ?? [] }, 200, { ...cors, "Cache-Control": "no-store" });
}

const worker = {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") ?? "";
    const url = new URL(request.url);
    const allowed = [
      ...DEFAULT_ORIGINS,
      ...(env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean),
    ];
    // Server-to-server callers (the weekly Action) send no Origin; /v1/summary
    // is token-gated below, so an absent Origin is allowed there only. Browsers
    // always send Origin and must match the allowlist.
    const serverToServer = !origin && url.pathname === "/v1/summary" && request.method === "GET";
    if ((!origin && !serverToServer) || (origin && !allowed.includes(origin))) {
      return json({ error: "origin_not_allowed" }, 403, {});
    }
    const cors = origin ? corsHeaders(origin) : {};
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

    // Kill-switch config is public: on/off only, no data.
    if (request.method === "GET" && url.pathname === "/v1/config") {
      return json(
        { enabled: isEnabled(env), schemaVersion: SCHEMA_VERSION, version: VERSION, maxBatch: MAX_BATCH },
        200,
        { ...cors, "Cache-Control": "public, max-age=3600" },
      );
    }

    const token = (request.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
    if (!env.TELEMETRY_INGEST_TOKEN || !safeEqual(token, env.TELEMETRY_INGEST_TOKEN)) {
      return json({ error: "unauthorized" }, 401, cors);
    }
    if (request.method === "GET" && url.pathname === "/health") {
      return json({ ok: true, version: VERSION, enabled: isEnabled(env), hasDb: Boolean(env.DB) }, 200, cors);
    }
    if (request.method === "POST" && url.pathname === "/v1/errors") return ingest(request, env, cors);
    if (request.method === "GET" && url.pathname === "/v1/summary") return summary(env, cors);
    return json({ error: "not_found" }, 404, cors);
  },
};

export default worker;
