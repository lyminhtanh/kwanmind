# Kwanmind telemetry — batch 1: errors only (ADR 0099)

Consent-first, errors-only telemetry. No analytics SDK, no Google. The app
sends **nothing** until the person opts in on-device (default OFF,
no-answer = OFF, Do-Not-Track respected, withdrawal clears the local buffer).

## What the owner provisions (PO-Q1 / PO-Q3 — code cannot do this)

**PO-Q1 is resolved:** you already have and actively use a Cloudflare account
(the Kwantalk cloud-voice/feed workers run on it), so no account provisioning
is needed. Run the one-time wizard — it assumes `wrangler login` may already
be done, checks `wrangler whoami`, and only prompts login if that fails:

```sh
bash scripts/telemetry-setup.sh
```

It is idempotent: confirms the wrangler session, creates/reuses the D1
database and applies `schema.sql`, writes the public `database_id` into
`telemetry/worker/wrangler.toml`, sets the `TELEMETRY_INGEST_TOKEN` Worker
secret (generated if absent, hidden entry only, never printed), sets the
GitHub secrets the weekly Action reads, deploys the Worker, and verifies
unknown-`errorKey` rejection plus the kill-switch off-state. Manual
equivalent, if you prefer:

1. **Cloudflare account** (owner's own account; nothing here invents one).
2. **D1 database**:
   `npx wrangler d1 create kwanmind-telemetry`, then
   `npx wrangler d1 execute kwanmind-telemetry --file=telemetry/worker/schema.sql`,
   and put the returned database id into `telemetry/worker/wrangler.toml`
   (`database_id`, currently `REPLACE_WITH_D1_DATABASE_ID`).
3. **Worker**: from `telemetry/worker/`, `npx wrangler deploy`. Then set the
   ingest secret: `npx wrangler secret put TELEMETRY_INGEST_TOKEN`
   (name only in this repo; the value lives in Cloudflare + GitHub secrets).
4. **App config**: set `NEXT_PUBLIC_TELEMETRY_URL` to the deployed Worker URL
   (e.g. `https://kwanmind-telemetry.<subdomain>.workers.dev`) in the app's
   environment. Unset = reporting disabled.
5. **GitHub secrets for the weekly Action** (Settings → Secrets → Actions):
   `TELEMETRY_WORKER_URL`, `TELEMETRY_INGEST_TOKEN` (same value as the
   Worker secret), and optionally `GH_TELEMETRY_REPO_TOKEN` (falls back to
   the workflow `GITHUB_TOKEN`).
6. **Issue-repo visibility (PO-Q3)**: by default the weekly Action files
   telemetry issues in **this** repo. If the owner wants a private/separate
   issue repo, point `GH_TELEMETRY_REPO_TOKEN` at a token with access there
   and adjust `--repo` in `.github/workflows/telemetry-weekly.yml`. Until
   step 5 is done the Action exits cleanly with a "not provisioned" note.

## Kill-switch

`TELEMETRY_ENABLED=false` (Worker var) stops ingest immediately; the client
checks `GET /v1/config` (cached 1h) before sending and sends nothing when
disabled or unreachable. Free-limit failure mode = lost samples, never a bill.

## Retention

Raw error rows: 90 days. Prune:
`DELETE FROM error_events WHERE day < date('now', '-90 days');` via
`npx wrangler d1 execute kwanmind-telemetry --command="..."`.

## Schema (errors tier, the only tier in batch 1)

Allowed: `schemaVersion`, `app:"kwanmind"`, `kind:"error"`, `errorKey`
(`render | chunk-load | sync | audio | storage | network | unknown`),
`digest` (≤64 hex), `routeTemplate` (pattern only), `buildId`, `release`,
`lang`, `consentTier`. Everything else is rejected server-side and never
sent client-side (no map/node text, no free text, no file names, no query
strings, no email/ids/tokens/stacks/UA/geo). Details: `docs/adr/0099-*.md`.
