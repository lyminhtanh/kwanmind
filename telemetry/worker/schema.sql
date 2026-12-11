-- Kwanmind telemetry, batch 1 (ADR 0099): errors tier only.
-- Apply once in D1:  npx wrangler d1 execute kwanmind-telemetry --file=schema.sql
-- Raw rows are kept 90 days; prune with the weekly Action (see
-- .github/workflows/telemetry-weekly.yml) or manually:
--   DELETE FROM error_events WHERE day < date('now', '-90 days');
-- No IP hash is stored in batch 1.

CREATE TABLE IF NOT EXISTS error_events (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  schema_version INTEGER NOT NULL,
  error_key     TEXT NOT NULL,
  digest        TEXT NOT NULL,
  route_template TEXT NOT NULL,
  build_id      TEXT NOT NULL DEFAULT '',
  release       TEXT NOT NULL DEFAULT '',
  lang          TEXT NOT NULL,
  consent_tier  TEXT NOT NULL,
  day           TEXT NOT NULL,
  created_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_error_events_key_day
  ON error_events (error_key, day);
CREATE INDEX IF NOT EXISTS idx_error_events_digest_day
  ON error_events (error_key, digest, day);
