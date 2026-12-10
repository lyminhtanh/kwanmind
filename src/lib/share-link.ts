// Read-only share links (ADR 0037; expiry per ADR 0093 Decision 1/2):
// `#map=<base64url(deflate(JSON))>`. Payload is text only: title, langs,
// nodes (text/def/parent/level/pos/icon/url/shape) and cross-links. Never
// progress (done), voice, or app keys. An optional in-payload `exp` (epoch ms)
// is honoured by the receiving app only — there is no server, so it is NOT
// revocation/access control; the UI must say so plainly.
import type { CrossLink, LangMap, MapState, Topic } from "./mindmap.ts";
import { normalizeExternalUrl } from "./mindmap.ts";

export const SHARE_FORMAT_VERSION = 1;
/** Max fragment payload chars; beyond this the UI suggests exporting a file. */
export const SHARE_MAX_CHARS = 8000;
export const SHARE_HASH_PREFIX = "#map=";

export class ShareLinkError extends Error {
  code: "too-large" | "invalid" | "unsupported" | "expired";
  constructor(code: ShareLinkError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

interface ShareNode {
  id: number; t: LangMap; d?: LangMap; parent: number; l: number;
  x: number; y: number; i?: string; u?: string; s?: string;
}
interface SharePayload {
  v: number; title: LangMap; langs: string[];
  nodes: ShareNode[]; links: CrossLink[];
  /** ADR 0093: optional expiry, epoch ms. Absent = never expires (old links). */
  exp?: number;
  /** Optional epoch ms when the link was created (recipient provenance line only; no sender identity). */
  createdAt?: number;
}

/** Sender-chosen expiry choices (days). 0 = never expires (default). */
export const SHARE_EXPIRY_DAYS = [0, 1, 7, 30] as const;
export type ShareExpiryDays = (typeof SHARE_EXPIRY_DAYS)[number];

export interface SharePayloadOptions {
  /** Epoch ms expiry to bake into the payload; null/undefined = never. */
  expiresAt?: number | null;
  /** Convenience alternative: 0/1/7/30 days from `now`. Wins over expiresAt. */
  expiryDays?: ShareExpiryDays;
  /** Clock override (tests). Defaults to Date.now(). */
  now?: number;
  /** Epoch ms creation time to bake in (provenance only). Defaults to now in encode paths. */
  createdAt?: number;
}

/** Valid optional `createdAt` from a decoded payload, or undefined for old links / bad values. */
export function shareCreatedAt(raw: unknown): number | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const c = (raw as SharePayload).createdAt;
  return typeof c === "number" && Number.isFinite(c) && c > 0 ? c : undefined;
}

function normalizeOpts(arg?: SharePayloadOptions | number): SharePayloadOptions {
  if (typeof arg === "number") return { createdAt: arg };
  return arg ?? {};
}

/** Epoch-ms expiry for a sender choice; 0 days = null (never expires). */
export function shareExpiryFromDays(days: ShareExpiryDays, now: number = Date.now()): number | null {
  if (!(SHARE_EXPIRY_DAYS as readonly number[]).includes(days)) {
    throw new ShareLinkError("invalid", `Unsupported share expiry ${String(days)} days.`);
  }
  if (days === 0) return null;
  return now + days * 86_400_000;
}

function resolveExpiry(opts?: SharePayloadOptions): number | undefined {
  if (!opts) return undefined;
  const exp = opts.expiryDays !== undefined
    ? shareExpiryFromDays(opts.expiryDays, opts.now ?? Date.now())
    : (opts.expiresAt ?? null);
  if (exp === null) return undefined;
  if (typeof exp !== "number" || !Number.isFinite(exp) || exp <= 0) {
    throw new ShareLinkError("invalid", "Share expiry must be a positive epoch-ms timestamp.");
  }
  return exp;
}

export function buildSharePayload(state: MapState, optsOrCreatedAt?: SharePayloadOptions | number): SharePayload {
  const opts = normalizeOpts(optsOrCreatedAt);
  const exp = resolveExpiry(opts);
  const createdAt = opts.createdAt;
  return {
    v: SHARE_FORMAT_VERSION,
    title: state.title,
    langs: state.langs,
    ...(exp !== undefined ? { exp } : {}),
    nodes: state.nodes.map((n) => {
      const sn: ShareNode = { id: n.id, t: n.text, parent: n.parent, l: n.level, x: n.x, y: n.y };
      if (Object.keys(n.def).length) sn.d = n.def;
      if (n.icon) sn.i = n.icon;
      if (n.url) sn.u = n.url;
      if (n.shape && n.shape !== "rounded") sn.s = n.shape;
      return sn;
    }),
    links: state.links,
    ...(typeof createdAt === "number" && Number.isFinite(createdAt) && createdAt > 0 ? { createdAt } : {}),
  };
}

function isLangMap(v: unknown): v is LangMap {
  return !!v && typeof v === "object" && !Array.isArray(v) && Object.values(v as Record<string, unknown>).every((x) => typeof x === "string");
}

export function payloadToState(raw: unknown, now: number = Date.now()): MapState {
  if (!raw || typeof raw !== "object") throw new ShareLinkError("invalid", "Share payload is not an object.");
  const p = raw as SharePayload;
  if (p.v !== SHARE_FORMAT_VERSION) throw new ShareLinkError("unsupported", `Unsupported share formatVersion ${String(p.v)}.`);
  // ADR 0093 Decision 1: an expired payload is rejected distinctly, before any
  // node validation, so the read-only view shows "expired" instead of the map.
  // Absent `exp` (links sent before this change) opens as before.
  if (p.exp !== undefined) {
    if (typeof p.exp !== "number" || !Number.isFinite(p.exp) || p.exp <= 0) throw new ShareLinkError("invalid", "Share payload has a malformed expiry.");
    if (p.exp <= now) throw new ShareLinkError("expired", "This share link has expired.");
  }
  if (!Array.isArray(p.langs) || !p.langs.length || !p.langs.every((l) => typeof l === "string")) throw new ShareLinkError("invalid", "Share payload has no languages.");
  if (!Array.isArray(p.nodes) || !p.nodes.length) throw new ShareLinkError("invalid", "Share payload has no topics.");
  const ids = new Set<number>();
  const nodes: Topic[] = p.nodes.map((n) => {
    if (!n || typeof n !== "object" || typeof n.id !== "number" || !isLangMap(n.t)) throw new ShareLinkError("invalid", "Share payload has a malformed topic.");
    if (ids.has(n.id)) throw new ShareLinkError("invalid", "Share payload repeats a topic id.");
    ids.add(n.id);
    return {
      id: n.id, text: n.t, def: isLangMap(n.d) ? n.d : {}, done: null,
      parent: typeof n.parent === "number" ? n.parent : 0,
      level: typeof n.l === "number" ? Math.min(3, Math.max(1, n.l)) : 1,
      icon: (typeof n.i === "string" ? n.i : null) as Topic["icon"],
      url: n.u ? normalizeExternalUrl(n.u) : null,
      shape: (n.s === "rect" || n.s === "pill" ? n.s : null) as Topic["shape"],
      x: typeof n.x === "number" && Number.isFinite(n.x) ? n.x : 0,
      y: typeof n.y === "number" && Number.isFinite(n.y) ? n.y : 0,
      collapsed: false,
    };
  });
  if (!nodes.some((n) => n.parent === 0)) throw new ShareLinkError("invalid", "Share payload has no root topic.");
  const links = (Array.isArray(p.links) ? p.links : []).filter(
    (l): l is CrossLink => !!l && ids.has(l.from) && ids.has(l.to) && l.from !== l.to,
  );
  return {
    nodes, links, langs: p.langs,
    title: isLangMap(p.title) ? p.title : {},
    source: "", nextId: Math.max(...ids) + 1,
  };
}

function bytesToBase64url(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
function base64urlToBytes(text: string): Uint8Array {
  if (!/^[A-Za-z0-9_-]+$/.test(text)) throw new ShareLinkError("invalid", "Share link is not base64url.");
  const b64 = text.replaceAll("-", "+").replaceAll("_", "/");
  const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
  const bin = atob(padded);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function deflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function inflate(bytes: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** Encode a map as a `#map=` fragment value. Throws ShareLinkError("too-large") past the cap. */
export async function encodeShareFragment(state: MapState, optsOrCreatedAt?: SharePayloadOptions | number): Promise<string> {
  if (typeof CompressionStream === "undefined") throw new ShareLinkError("unsupported", "CompressionStream is unavailable in this browser.");
  const opts = normalizeOpts(optsOrCreatedAt);
  if (opts.createdAt === undefined) opts.createdAt = opts.now ?? Date.now();
  const json = new TextEncoder().encode(JSON.stringify(buildSharePayload(state, opts)));
  const encoded = bytesToBase64url(await deflate(json));
  if (encoded.length > SHARE_MAX_CHARS) throw new ShareLinkError("too-large", `Share link is ${encoded.length} characters (max ${SHARE_MAX_CHARS}). Export a file instead.`);
  return encoded;
}

export interface ShareLengthEstimate {
  /** Exact encoded fragment length (chars) the link would have. */
  length: number;
  max: number;
  /** Characters over the cap; 0 when it fits. */
  overBy: number;
  fits: boolean;
}

/**
 * Exact pre-flight estimate of the encoded fragment length, so the Share tab
 * can warn (with the overage) BEFORE the privacy confirm instead of after it.
 * Pure w.r.t. `state`: same payload/encoding as `encodeShareFragment`, no
 * side effects. Throws ShareLinkError("unsupported") without CompressionStream.
 */
export async function estimateShareLength(state: MapState, optsOrCreatedAt?: SharePayloadOptions | number): Promise<ShareLengthEstimate> {
  if (typeof CompressionStream === "undefined") throw new ShareLinkError("unsupported", "CompressionStream is unavailable in this browser.");
  const opts = normalizeOpts(optsOrCreatedAt);
  if (opts.createdAt === undefined) opts.createdAt = opts.now ?? Date.now();
  const json = new TextEncoder().encode(JSON.stringify(buildSharePayload(state, opts)));
  const length = bytesToBase64url(await deflate(json)).length;
  return { length, max: SHARE_MAX_CHARS, overBy: Math.max(0, length - SHARE_MAX_CHARS), fits: length <= SHARE_MAX_CHARS };
}

export async function decodeShareFragment(fragment: string, now: number = Date.now()): Promise<MapState> {
  return (await decodeShareFragmentMeta(fragment, now)).state;
}

export interface DecodedShare { state: MapState; createdAt?: number; }

export async function decodeShareFragmentMeta(fragment: string, now: number = Date.now()): Promise<DecodedShare> {
  if (typeof DecompressionStream === "undefined") throw new ShareLinkError("unsupported", "DecompressionStream is unavailable in this browser.");
  const value = fragment.startsWith(SHARE_HASH_PREFIX) ? fragment.slice(SHARE_HASH_PREFIX.length) : fragment;
  if (!value || value.length > SHARE_MAX_CHARS * 2) throw new ShareLinkError("invalid", "Share link is empty or too long.");
  let json: unknown;
  try {
    json = JSON.parse(new TextDecoder().decode(await inflate(base64urlToBytes(value))));
  } catch (e) {
    if (e instanceof ShareLinkError) throw e;
    throw new ShareLinkError("invalid", "Share link could not be decoded.");
  }
  return { state: payloadToState(json, now), createdAt: shareCreatedAt(json) };
}

/** Extract a `#map=` fragment from a hash string, or null. */
export function shareFragmentFromHash(hash: string): string | null {
  return hash.startsWith(SHARE_HASH_PREFIX) && hash.length > SHARE_HASH_PREFIX.length ? hash.slice(SHARE_HASH_PREFIX.length) : null;
}
