// Telemetry batch 1 (ADR 0099): portable, consent-first, errors-only core.
// No SDK, no dependency. Platform adapters (Next error boundaries, the
// Cloudflare Worker, D1, the weekly GitHub Action) live outside this module;
// everything here is pure data/rules plus a tiny hand-rolled sender.
//
// Schema (errors tier, the ONLY tier in batch 1):
//   allowed: schemaVersion, app:"kwanmind", kind:"error", errorKey (allowlist),
//            digest (<=64 hex chars), routeTemplate (pattern only, never raw
//            ids/content paths), buildId/release, lang, consentTier.
//   forbidden (never sent by the client, rejected by the Worker):
//            mindmap/node text, free-text input, file names, URLs with query
//            strings, email, user/account id, tokens, stack traces with user
//            content, localStorage keys/values, full UA, precise geo.

export const TELEMETRY_SCHEMA_VERSION = 1;
export const TELEMETRY_APP = "kwanmind";
export const CONSENT_KEY = "kwanmind.telemetry.consent.v1";
export const QUEUE_KEY = "kwanmind.telemetry.queue.v1";
export const KILLSWITCH_CACHE_KEY = "kwanmind.telemetry.killswitch.v1";
export const CONSENT_VERSION = 1;

// Caps (PO-T8): client batches <=20 per request, backs off on failure, and
// discards beyond 200 queued events / 50 queued errors. At the free-tier
// limits the failure mode is lost samples, never a bill.
export const MAX_BATCH = 20;
export const MAX_QUEUE_EVENTS = 200;
export const MAX_QUEUE_ERRORS = 50;
export const MAX_DIGEST_LEN = 64;
export const MAX_ROUTE_TEMPLATE_LEN = 80;
export const MAX_EVENT_BYTES = 2048;
export const KILLSWITCH_TTL_MS = 60 * 60 * 1000; // cached config, 1 hour

export const ERROR_KEYS = [
  "render",
  "chunk-load",
  "sync",
  "audio",
  "storage",
  "network",
  "unknown",
] as const;
export type ErrorKey = (typeof ERROR_KEYS)[number];

export type ConsentTier = "errors";
export interface ConsentRecord {
  version: number;
  tiers: Partial<Record<ConsentTier, boolean>>;
  updatedAt: string;
}

export interface ErrorTelemetryEvent {
  schemaVersion: number;
  app: typeof TELEMETRY_APP;
  kind: "error";
  errorKey: ErrorKey;
  digest: string;
  routeTemplate: string;
  buildId: string;
  release: string;
  lang: "vi" | "en";
  consentTier: ConsentTier;
}

const ERROR_KEY_SET = new Set<string>(ERROR_KEYS);
export const ALLOWED_EVENT_FIELDS = new Set([
  "schemaVersion",
  "app",
  "kind",
  "errorKey",
  "digest",
  "routeTemplate",
  "buildId",
  "release",
  "lang",
  "consentTier",
]);

export function defaultConsent(): ConsentRecord {
  // Default OFF. No answer = off.
  return { version: CONSENT_VERSION, tiers: { errors: false }, updatedAt: "" };
}

export function parseConsent(raw: string | null): ConsentRecord {
  if (!raw) return defaultConsent();
  try {
    const parsed = JSON.parse(raw) as Partial<ConsentRecord>;
    if (parsed.version !== CONSENT_VERSION) return defaultConsent();
    return {
      version: CONSENT_VERSION,
      tiers: { errors: parsed.tiers?.errors === true },
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
    };
  } catch {
    return defaultConsent();
  }
}

export function serializeConsent(record: ConsentRecord): string {
  return JSON.stringify({
    version: CONSENT_VERSION,
    tiers: { errors: record.tiers.errors === true },
    updatedAt: record.updatedAt,
  });
}

export function setConsentTier(
  record: ConsentRecord,
  tier: ConsentTier,
  on: boolean,
  nowIso: string,
): ConsentRecord {
  return {
    version: CONSENT_VERSION,
    tiers: { ...record.tiers, [tier]: on === true },
    updatedAt: nowIso,
  };
}

/** Do Not Track always wins, whatever consent says. */
export function consentAllows(record: ConsentRecord, tier: ConsentTier, nav: { doNotTrack?: string | null } | null | undefined): boolean {
  if (nav?.doNotTrack === "1" || nav?.doNotTrack === "yes") return false;
  return record.tiers[tier] === true;
}

// --- Redactor -------------------------------------------------------------

/** Stable short digest of an error message/name: hex, <=64 chars. Never the raw text. */
export function digestOf(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193 ^ 0x9e3779b9;
  const s = String(input ?? "");
  for (let i = 0; i < s.length; i += 1) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return (h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0")).slice(0, MAX_DIGEST_LEN);
}

/** Map a raw pathname to a route *template*: ids and content segments become ":id"/":slug". */
export function routeTemplateOf(pathname: string): string {
  const clean = String(pathname ?? "/").split(/[?#]/)[0] || "/";
  const parts = clean.split("/").map((seg) => {
    if (!seg) return seg;
    if (/^\d+$/.test(seg)) return ":id";
    if (/^[0-9a-f]{8}-[0-9a-f-]{20,}$/i.test(seg)) return ":id";
    if (/^[0-9a-f]{16,}$/i.test(seg)) return ":id";
    if (seg.length > 40) return ":slug";
    return seg;
  });
  const joined = parts.join("/");
  return (joined.length > MAX_ROUTE_TEMPLATE_LEN ? joined.slice(0, MAX_ROUTE_TEMPLATE_LEN) : joined) || "/";
}

export function classifyErrorKey(error: unknown): ErrorKey {
  const text = `${(error as { name?: string } | null)?.name ?? ""} ${(error as { message?: string } | null)?.message ?? String(error ?? "")}`;
  if (/chunk|loading.*script|dynamically imported|module.*load/i.test(text)) return "chunk-load";
  if (/network|fetch|failed to fetch|load failed/i.test(text)) return "network";
  if (/quota|storage|indexeddb|localstorage/i.test(text)) return "storage";
  if (/audio|media|speech|tts/i.test(text)) return "audio";
  if (/sync|drive|cloud/i.test(text)) return "sync";
  if (/render|hydration|react|minified react/i.test(text)) return "render";
  return "unknown";
}

/** Build a schema-valid event. Raw error text/stack/URL/content never leaves this function. */
export function buildErrorEvent(input: {
  error?: unknown;
  errorKey?: string;
  route?: string;
  buildId?: string;
  release?: string;
  lang?: string;
}): ErrorTelemetryEvent {
  const key: ErrorKey = ERROR_KEY_SET.has(input.errorKey ?? "") ? (input.errorKey as ErrorKey) : classifyErrorKey(input.error);
  const name = (input.error as { name?: string } | null)?.name ?? "";
  const message = (input.error as { message?: string } | null)?.message ?? String(input.error ?? key);
  return {
    schemaVersion: TELEMETRY_SCHEMA_VERSION,
    app: TELEMETRY_APP,
    kind: "error",
    errorKey: key,
    digest: digestOf(`${name}:${message}`),
    routeTemplate: routeTemplateOf(input.route ?? "/"),
    buildId: String(input.buildId ?? "").slice(0, 64),
    release: String(input.release ?? "").slice(0, 64),
    lang: input.lang === "en" ? "en" : "vi",
    consentTier: "errors",
  };
}

/** Server-mirrored validation: allowed fields only, sizes capped. Returns true iff storable. */
export function isValidErrorEvent(value: unknown): value is ErrorTelemetryEvent {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  for (const k of Object.keys(obj)) if (!ALLOWED_EVENT_FIELDS.has(k)) return false;
  if (obj.schemaVersion !== TELEMETRY_SCHEMA_VERSION) return false;
  if (obj.app !== TELEMETRY_APP || obj.kind !== "error") return false;
  if (typeof obj.errorKey !== "string" || !ERROR_KEY_SET.has(obj.errorKey)) return false;
  if (typeof obj.digest !== "string" || !/^[a-f0-9]{1,64}$/i.test(obj.digest)) return false;
  if (typeof obj.routeTemplate !== "string" || obj.routeTemplate.length > MAX_ROUTE_TEMPLATE_LEN) return false;
  if (/[?#]/.test(obj.routeTemplate) || obj.routeTemplate.includes("@")) return false;
  if (typeof obj.buildId !== "string" || obj.buildId.length > 64) return false;
  if (typeof obj.release !== "string" || obj.release.length > 64) return false;
  if (obj.lang !== "vi" && obj.lang !== "en") return false;
  if (obj.consentTier !== "errors") return false;
  try {
    if (JSON.stringify(obj).length > MAX_EVENT_BYTES) return false;
  } catch {
    return false;
  }
  return true;
}

// --- FIFO queue -----------------------------------------------------------

export interface TelemetryQueue {
  events: ErrorTelemetryEvent[];
}

/** Append FIFO; beyond caps the oldest are discarded (never grow unboundedly). */
export function enqueue(queue: TelemetryQueue, event: ErrorTelemetryEvent): TelemetryQueue {
  const errors = queue.events.filter((e) => e.kind === "error");
  let next = [...queue.events, event];
  if (next.length > MAX_QUEUE_EVENTS) next = next.slice(next.length - MAX_QUEUE_EVENTS);
  const nextErrors = next.filter((e) => e.kind === "error");
  if (nextErrors.length > MAX_QUEUE_ERRORS) {
    const drop = nextErrors.length - MAX_QUEUE_ERRORS;
    let dropped = 0;
    next = next.filter((e) => {
      if (e.kind === "error" && dropped < drop) {
        dropped += 1;
        return false;
      }
      return true;
    });
  }
  void errors;
  return { events: next };
}

export function takeBatch(queue: TelemetryQueue, size = MAX_BATCH): { batch: ErrorTelemetryEvent[]; rest: TelemetryQueue } {
  const n = Math.max(1, Math.min(size, MAX_BATCH));
  return { batch: queue.events.slice(0, n), rest: { events: queue.events.slice(n) } };
}

export function parseQueue(raw: string | null): TelemetryQueue {
  if (!raw) return { events: [] };
  try {
    const parsed = JSON.parse(raw) as { events?: unknown };
    const events = Array.isArray(parsed.events) ? parsed.events.filter(isValidErrorEvent) : [];
    return { events: events.slice(-MAX_QUEUE_ERRORS) };
  } catch {
    return { events: [] };
  }
}

export function serializeQueue(queue: TelemetryQueue): string {
  return JSON.stringify({ events: queue.events.slice(-MAX_QUEUE_ERRORS) });
}

// --- Browser sender (hand-rolled, no SDK) ---------------------------------

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function browserStorage(): StorageLike | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

function readKillSwitchCached(storage: StorageLike | null): boolean | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem(KILLSWITCH_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { enabled?: unknown; at?: unknown };
    if (typeof parsed.at !== "number" || Date.now() - parsed.at > KILLSWITCH_TTL_MS) return null;
    return parsed.enabled === true;
  } catch {
    return null;
  }
}

/**
 * Report one error event. No-ops unless: endpoint configured, consent ON for
 * the errors tier, Do-Not-Track unset, and the kill-switch allows sending.
 * Withdrawing consent (setConsentTier ... false) must also call clearBuffer.
 */
export async function reportError(
  event: ErrorTelemetryEvent,
  opts: { endpoint?: string; storage?: StorageLike | null; nav?: { doNotTrack?: string | null } | null; fetchFn?: typeof fetch } = {},
): Promise<boolean> {
  const endpoint = (opts.endpoint ?? "").replace(/\/$/, "");
  if (!endpoint || !isValidErrorEvent(event)) return false;
  const storage = opts.storage !== undefined ? opts.storage : browserStorage();
  const nav = opts.nav !== undefined ? opts.nav : typeof navigator !== "undefined" ? navigator : null;
  const record = parseConsent(storage?.getItem(CONSENT_KEY) ?? null);
  if (!consentAllows(record, "errors", nav)) return false;

  const doFetch = opts.fetchFn ?? (typeof fetch !== "undefined" ? fetch : null);
  if (!doFetch) return false;

  // Kill-switch: cached static config on the Worker; checked before sending.
  let enabled = readKillSwitchCached(storage);
  if (enabled === null) {
    try {
      const res = await doFetch(`${endpoint}/v1/config`, { headers: { Accept: "application/json" } });
      const body = (await res.json().catch(() => null)) as { enabled?: unknown } | null;
      enabled = res.ok && body?.enabled === true;
      try {
        storage?.setItem(KILLSWITCH_CACHE_KEY, JSON.stringify({ enabled, at: Date.now() }));
      } catch {
        /* storage may refuse; sending stays gated by the in-flight answer */
      }
    } catch {
      return false; // unreachable kill-switch = do not send
    }
  }
  if (!enabled) return false;

  const queue = enqueue(parseQueue(storage?.getItem(QUEUE_KEY) ?? null), event);
  try {
    storage?.setItem(QUEUE_KEY, serializeQueue(queue));
  } catch {
    /* in-memory only this session */
  }
  const { batch, rest } = takeBatch(queue);
  try {
    const res = await doFetch(`${endpoint}/v1/errors`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ events: batch }),
      keepalive: true,
    });
    if (res.status === 429) {
      try {
        storage?.setItem(QUEUE_KEY, serializeQueue({ events: [] }));
      } catch {
        /* dropped samples at caps are acceptable (PO-T8) */
      }
      return false;
    }
    if (!res.ok) return false; // keep buffered, next report retries (backoff is the caller's throttle)
    try {
      storage?.setItem(QUEUE_KEY, serializeQueue(rest));
    } catch {
      /* ignore */
    }
    return true;
  } catch {
    return false;
  }
}

/** Withdrawal clears the local buffer, always. */
export function clearBuffer(storage: StorageLike | null = browserStorage()): void {
  try {
    storage?.removeItem(QUEUE_KEY);
  } catch {
    /* ignore */
  }
}
