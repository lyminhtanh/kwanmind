# Telemetry batch 1: consent-first, errors only (PO-T1/T2/T8/T9)

Status: Accepted (PO decisions PO-T1..T9, PO-Q1/Q3 parked as owner steps).

## Decision

Batch 1 ships exactly one telemetry tier — **errors** — behind explicit,
per-tier, on-device consent, collected by a thin Cloudflare Worker into D1.
No Google, no analytics SDK, no session replay. Behavior events (batch 2)
and a diagnostics tier (batch 3) are parked and are **not** built here.

Owner-side provisioning (PO-Q1 Cloudflare account/resources, PO-Q3 issue-repo
visibility) is a deploy step, not code: `telemetry/README.md` states exactly
what the owner creates. Secret **names** only ever appear in code/docs:
`TELEMETRY_INGEST_TOKEN`, `GH_TELEMETRY_REPO_TOKEN` (plus
`TELEMETRY_WORKER_URL` for the weekly Action). No credential value and no
account id is committed.

PO-Q1 update: the owner already has and actively uses a Cloudflare account
(Kwantalk cloud-voice/feed workers run on it); no account provisioning is
needed. One-time setup is `scripts/telemetry-setup.sh` (owner runs it once):
it confirms `wrangler whoami` (prompting `wrangler login` only if that
fails), creates/reuses the D1 database and applies `schema.sql`, writes the
public `database_id` into `telemetry/worker/wrangler.toml`, sets the Worker
secret `TELEMETRY_INGEST_TOKEN` (generated if absent; never printed), sets
the GitHub secrets the weekly Action reads, deploys the Worker, and verifies
that an unknown `errorKey` is dropped and the kill-switch off-state drops
sends. The wizard is idempotent and built on the repo's existing wizard
library (`scripts/vercel-setup.sh` above the STAGES marker, verbatim).

## Portable core (`src/lib/telemetry.ts`, no platform imports)

Migration-ready: this module is the part that survives a platform change.
Everything else in this PR is an adapter.

- **Consent store.** Versioned record on-device
  (`kwanmind.telemetry.consent.v1`): `{ version, tiers: { errors }, updatedAt }`.
  States: *absent* (no answer) → **OFF**; *granted* / *withdrawn* per tier.
  Default is OFF and no-answer is OFF. Transitions: `setConsentTier(record,
  tier, on, now)` (pure); withdrawing also clears the local queue buffer
  (`clearBuffer`). Do-Not-Track (`navigator.doNotTrack === "1"|"yes"`)
  always wins over a stored grant (`consentAllows`).
- **Error schema.** Allowed fields only: `schemaVersion`, `app: "kwanmind"`,
  `kind: "error"`, `errorKey`, `digest` (≤64 hex chars), `routeTemplate`
  (pattern only), `buildId`/`release`, `lang`, `consentTier`.
  `errorKey` allowlist (kept small, documented here and in the Worker):
  `render`, `chunk-load`, `sync`, `audio`, `storage`, `network`, `unknown`.
  Forbidden — never sent by the client, rejected by the Worker: mindmap/node
  text, free-text input, file names, URLs with query strings, email,
  user/account id, tokens, stack traces with user content, localStorage
  keys/values, full user-agent, precise geo.
- **Redactor.** `digestOf` hashes name+message to a short hex digest (raw
  text never leaves the device); `routeTemplateOf` maps numeric/UUID/long
  path segments to `:id`/`:slug` and strips query/fragment;
  `classifyErrorKey` buckets by coarse patterns. `isValidErrorEvent` is the
  shared validation rule mirrored server-side: unknown field, unknown
  errorKey, oversized event (>2048 bytes), or a route containing `?`, `#`,
  `@` → dropped, never stored.
- **Queue.** FIFO, on-device (`kwanmind.telemetry.queue.v1`). Caps: batch
  ≤20/request, queue ≤200 events / ≤50 errors; beyond cap the oldest are
  discarded. Hand-rolled `fetch` sender with `keepalive`; on 429 the buffer
  is dropped (lost samples, never a bill); on other failures the batch stays
  buffered for the next report.
- **Retention.** Raw D1 rows: 90 days. An IP hash (≤7 days, never joined to
  events) is permitted only if abuse control later requires it; batch 1
  stores none.

### Consent copy (exact, PO-locked)

- errors (vi): "Khi app bị lỗi, gửi thông báo lỗi (không kèm nội dung bản đồ
  của bạn) để chúng tôi sửa nhanh hơn."
- framing (vi): "Bạn chọn từng mục. Không chọn thì app không gửi gì -- bạn
  vẫn dùng bình thường."

EN mirrors live beside them in `src/components/studio/strings.ts`
(`telemetryErrors`, `telemetryFraming`, `telemetryTitle`, on/off labels).
The consent UI is a per-tier toggle in the existing settings/display surface
(`mindmap-studio.tsx`), default OFF. Error-page UI text reuses glossary
terms (Bản đồ, Thư viện) and design tokens only — no hardcoded colors.

## Platform adapters (this PR only)

- **Next error boundaries.** `src/app/error.tsx` + `src/app/global-error.tsx`
  (none existed before) feed the client module via
  `src/lib/telemetry-client.ts` (`NEXT_PUBLIC_TELEMETRY_URL`; unset disables
  reporting). Global-error renders its own `<html>/<body>` as Next requires.
- **Worker shell.** `telemetry/worker/index.js` (+ `wrangler.toml`,
  `schema.sql`), following the existing `cloud-guide/worker` pattern:
  origin allowlist before token; `GET /v1/config` (public kill-switch),
  `POST /v1/errors` (token-gated ingest), `GET /v1/summary` (token-gated
  counts for the weekly Action), `GET /health`.
- **D1 schema.** `error_events` per `telemetry/worker/schema.sql`; daily-cap
  counting is a `COUNT(*)` by `(error_key, day)` at ingest.
- **Weekly GitHub Action.** `.github/workflows/telemetry-weekly.yml` reads
  `/v1/summary`, files/updates **one Issue per errorKey** ("telemetry:
  \<errorKey\>"), and closes an issue after 4 consecutive absent weeks.
- **One-time setup wizard.** `scripts/telemetry-setup.sh` (platform adapter;
  owner runs it once — see the PO-Q1 update above).

## Self-throttling (PO-T8) and the free-limit binding point

- **Kill-switch.** `GET /v1/config` returns `{ enabled }`; the client caches
  it 1 hour (`kwanmind.telemetry.killswitch.v1`) and checks it **before**
  sending. Unreachable config = do not send. Owner flips it instantly with
  `TELEMETRY_ENABLED=false` on the Worker (ingest then 503s as well) — the
  binding point between "stop collecting" and the app.
- **Server caps.** Per-errorKey daily cap (1000/day) enforced in D1 at
  ingest; at cap the Worker returns `429` + `Cache-Control: no-store` and
  stores nothing. Batch ≤20; oversized/unknown events dropped unstored.
- **Free-limit failure mode = lost samples, never a bill.** If Cloudflare
  free-tier limits are hit (requests/day, D1 rows), ingest fails closed:
  events are dropped client-side after 429/unreachable, nothing is queued
  unboundedly (50-error cap), and the app keeps working. There is no
  metered component in this design.
