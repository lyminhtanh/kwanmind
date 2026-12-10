// ADR 0097 L4 (slice 4): extracted verbatim from ./mindmap.ts (node image +
// attachment constants, types and sanitizers). Behaviour unchanged;
// ./mindmap.ts re-exports these from here until the L3 barrel removal.
// ADR 0097 slice 14: MapState setters (setTopicImage/mediaBytesOf/
// addAttachment/removeAttachment) moved verbatim from ./mindmap.ts below;
// ./mindmap.ts re-exports them temporarily until the barrel-removal slice.

import { getTopic } from "./tree.ts";
import type { MapState, Topic } from "./mindmap.ts";

export interface TopicInputImage {
  r: string; h: string; b: number; w: number; ht: number; m: string;
}

export const NODE_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const NODE_IMAGE_MAX_EDGE = 1600;
export const NODE_IMAGE_H = 64;
/** ref must be a bare relative file name: no path separators, no URL. */
export const NODE_IMAGE_REF_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;

export function sanitizeNodeImage(raw: unknown): NodeImageRef | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const ref = o.r ?? o.ref, hash = o.h ?? o.hash, bytes = o.b ?? o.bytes;
  const w = o.w, h = o.ht ?? o.h2 ?? o.height;
  const mime = o.m ?? o.mime;
  if (typeof ref !== "string" || !NODE_IMAGE_REF_RE.test(ref)) return null;
  if (typeof hash !== "string" || !/^[a-f0-9]{64}$/.test(hash)) return null;
  if (typeof bytes !== "number" || !(bytes > 0) || bytes > NODE_IMAGE_MAX_BYTES) return null;
  if (typeof w !== "number" || typeof h !== "number" || !(w > 0) || !(h > 0)) return null;
  if (Math.max(w, h) > NODE_IMAGE_MAX_EDGE) return null;
  if (mime !== "image/jpeg" && mime !== "image/webp") return null;
  return { ref, hash, bytes, w: Math.round(w), h: Math.round(h), mime };
}

export interface NodeImageRef {
  /** Tên file tương đối trong media store (không path, không URL). */
  ref: string;
  /** SHA-256 hex của blob đã resize. */
  hash: string;
  /** Kích thước blob sau resize (bytes), ≤ 2 MB. */
  bytes: number;
  w: number;
  h: number;
  mime: "image/jpeg" | "image/webp";
}

export const ATTACHMENT_MAX_BYTES = 10 * 1024 * 1024;
export const ATTACHMENTS_MAX_PER_TOPIC = 10;
export const ATTACHMENT_MIMES = ["image/png", "image/jpeg", "image/webp", "application/pdf"] as const;
export type AttachmentMime = (typeof ATTACHMENT_MIMES)[number];
export type AttachmentKind = "image" | "pdf";
export interface AttachmentRef {
  id: string; ref: string; kind: AttachmentKind; name: string; mime: AttachmentMime;
  bytes: number; hash: string; createdAt?: string;
}
export function sanitizeAttachment(raw: unknown): AttachmentRef | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const id = o.i ?? o.id, ref = o.r ?? o.ref, hash = o.h ?? o.hash, bytes = o.b ?? o.bytes;
  const name = o.n ?? o.name, mime = o.m ?? o.mime, kindRaw = o.k ?? o.kind, createdAt = o.c ?? o.createdAt;
  if (typeof id !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/.test(id)) return null;
  if (typeof ref !== "string" || !/^att-[A-Za-z0-9][A-Za-z0-9._-]{0,123}$/.test(ref)) return null;
  if (typeof hash !== "string" || !/^[a-f0-9]{64}$/.test(hash)) return null;
  if (typeof bytes !== "number" || !(bytes > 0) || bytes > ATTACHMENT_MAX_BYTES) return null;
  if (typeof name !== "string") return null;
  const cleanName = name.trim().replace(/[\\/]+/g, "-").slice(0, 200);
  if (!cleanName) return null;
  if (!(ATTACHMENT_MIMES as readonly string[]).includes(String(mime))) return null;
  const kind: AttachmentKind = mime === "application/pdf" ? "pdf" : "image";
  if (kindRaw !== undefined && kindRaw !== kind) return null;
  if (createdAt !== undefined && (typeof createdAt !== "string" || createdAt.length > 40)) return null;
  return { id, ref, kind, name: cleanName, mime: mime as AttachmentMime, bytes, hash, ...(typeof createdAt === "string" ? { createdAt } : {}) };
}
export function sanitizeAttachments(raw: unknown): { ok: AttachmentRef[]; skipped: string[] } {
  if (raw === null || raw === undefined) return { ok: [], skipped: [] };
  if (!Array.isArray(raw)) return { ok: [], skipped: [""] };
  const ok: AttachmentRef[] = []; const skipped: string[] = []; const ids = new Set<string>();
  for (const item of raw) {
    const a = sanitizeAttachment(item);
    const label = String(((item as { r?: unknown })?.r) ?? ((item as { ref?: unknown })?.ref) ?? "");
    if (!a || ids.has(a.id) || ok.length >= ATTACHMENTS_MAX_PER_TOPIC) { skipped.push(label); continue; }
    ids.add(a.id); ok.push(a);
  }
  return { ok, skipped };
}


function patchTopic(state: MapState, id: number, changes: Partial<Topic>): MapState {
  return {
    ...state,
    nodes: state.nodes.map((n) => (n.id === id ? { ...n, ...changes } : n)),
  };
}

/** Set (or clear) a topic's Hình dạng. Unknown shapes are a no-op; root allowed. */
export function setTopicImage(state: MapState, id: number, image: NodeImageRef | null): MapState {
  if (!getTopic(state, id)) return state;
  const clean = image ? sanitizeNodeImage({ r: image.ref, h: image.hash, b: image.bytes, w: image.w, ht: image.h, m: image.mime }) : null;
  if (image && !clean) return state;
  return patchTopic(state, id, { image: clean });
}

export function mediaBytesOf(state: MapState): number {
  return state.nodes.reduce((sum, n) => sum + (n.image?.bytes ?? 0) + (n.attachments ?? []).reduce((a, x) => a + x.bytes, 0), 0);
}
export function addAttachment(state: MapState, id: number, raw: unknown): MapState {
  const topic = getTopic(state, id); if (!topic) return state;
  const clean = sanitizeAttachment(raw); if (!clean) return state;
  const cur = topic.attachments ?? [];
  if (cur.length >= ATTACHMENTS_MAX_PER_TOPIC || cur.some((a) => a.id === clean.id)) return state;
  return patchTopic(state, id, { attachments: [...cur, clean] });
}
export function removeAttachment(state: MapState, id: number, attachmentId: string): MapState {
  const topic = getTopic(state, id); if (!topic?.attachments?.length) return state;
  const next = topic.attachments.filter((a) => a.id !== attachmentId);
  if (next.length === topic.attachments.length) return state;
  return patchTopic(state, id, { attachments: next.length ? next : null });
}

