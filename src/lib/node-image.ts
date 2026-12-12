// Node image media store (ADR 0038): IndexedDB adapter + browser resize.
// The File bản đồ only carries the relative ref/hash/size (mindmap.ts);
// bytes live here, keyed by ref. Pure validation lives in mindmap.ts so it
// stays node-testable; everything below needs a browser.

import {sanitizeNodeImage, sanitizeAttachment, ATTACHMENT_MAX_BYTES, NODE_IMAGE_MAX_EDGE, NODE_IMAGE_MAX_BYTES, type AttachmentRef, type NodeImageRef} from "./node-media.ts";
import type { MapState } from "./types.ts";

export const MEDIA_BUDGET_BYTES = 50 * 1024 * 1024;

export function mediaOverBudget(state: MapState): boolean {
  return state.nodes.reduce((s, n) => s + (n.image?.bytes ?? 0) + (n.attachments ?? []).reduce((a, x) => a + x.bytes, 0), 0) > MEDIA_BUDGET_BYTES;
}

const DB = "kwanmind-media", STORE = "images";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then((db) => new Promise<T>((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const req = run(t.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    t.oncomplete = () => db.close();
  }));
}

/** Copy (never move) the resized blob into the device media store. */
export const putMedia = (ref: string, blob: Blob) => tx("readwrite", (s) => s.put(blob, ref));
export const getMedia = (ref: string) => tx<Blob | undefined>("readonly", (s) => s.get(ref) as IDBRequest<Blob | undefined>);
export const deleteMedia = (ref: string) => tx("readwrite", (s) => s.delete(ref));

export async function sha256Hex(buf: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export interface ResizedImage { blob: Blob; image: NodeImageRef }

/** Resize a local/camera file to ≤1600px longest edge, re-encode as JPEG
 *  (canvas strips EXIF/GPS by construction) and copy it into the store.
 *  Throws when the result still exceeds 2 MB. */
export async function resizeAndStoreImage(file: File): Promise<ResizedImage> {
  if (!file.type.startsWith("image/")) throw new Error("not-an-image");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, NODE_IMAGE_MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no-canvas");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.82));
  if (!blob) throw new Error("encode-failed");
  if (blob.size > NODE_IMAGE_MAX_BYTES) throw new Error("image-too-large");
  const buf = await blob.arrayBuffer();
  const hash = await sha256Hex(buf);
  const image = sanitizeNodeImage({ r: `img-${hash.slice(0, 16)}.jpg`, h: hash, b: blob.size, w, ht: h, m: "image/jpeg" });
  if (!image) throw new Error("invalid-image-ref");
  await putMedia(image.ref, blob);
  return { blob, image };
}

/** Load object URLs for every ref present in a map (screen thumbnails). */
export async function loadImageUrls(state: MapState): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  if (typeof indexedDB === "undefined") return out;
  for (const n of state.nodes) {
    if (!n.image || out[n.image.ref]) continue;
    try {
      const blob = await getMedia(n.image.ref);
      if (blob) out[n.image.ref] = URL.createObjectURL(blob);
    } catch { /* missing blob: node shows no thumbnail, map still loads */ }
  }
  return out;
}

/** Data URLs for PNG export (embedded resized images, ADR 0038). */
export async function loadImageDataUrls(state: MapState): Promise<Record<number, string>> {
  const out: Record<number, string> = {};
  if (typeof indexedDB === "undefined") return out;
  for (const n of state.nodes) {
    if (!n.image) continue;
    try {
      const blob = await getMedia(n.image.ref);
      if (!blob) continue;
      const buf = new Uint8Array(await blob.arrayBuffer());
      let bin = "";
      for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      out[n.id] = `data:${n.image.mime};base64,${btoa(bin)}`;
    } catch { /* skip missing */ }
  }
  return out;
}

/** Raw JPEG bytes per topic id for PDF embedding. */
export async function loadImageBytes(state: MapState): Promise<Record<number, ArrayBuffer>> {
  const out: Record<number, ArrayBuffer> = {};
  if (typeof indexedDB === "undefined") return out;
  for (const n of state.nodes) {
    if (!n.image) continue;
    try {
      const blob = await getMedia(n.image.ref);
      if (blob) out[n.id] = await blob.arrayBuffer();
    } catch { /* skip missing */ }
  }
  return out;
}

const EXT: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "application/pdf": "pdf" };
/** Copy an original picked file (image/PDF, ADR 0042) into the same device
 *  media store under an att- ref; no resize/re-encode (PDF cannot be). */
export async function storeAttachment(file: File): Promise<AttachmentRef> {
  const mime = (["image/png", "image/jpeg", "image/webp", "application/pdf"] as const).find((m) => m === file.type);
  if (!mime) throw new Error("unsupported-type");
  if (file.size > ATTACHMENT_MAX_BYTES) throw new Error("attachment-too-large");
  const buf = await file.arrayBuffer();
  const hash = await sha256Hex(buf);
  const id = `a-${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
  const att = sanitizeAttachment({ i: id, r: `att-${hash.slice(0, 16)}.${EXT[mime]}`, k: mime === "application/pdf" ? "pdf" : "image", n: file.name, m: mime, b: file.size, h: hash, c: new Date().toISOString() });
  if (!att) throw new Error("invalid-attachment");
  await putMedia(att.ref, file);
  return att;
}
export async function loadAttachmentUrls(state: MapState): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  if (typeof indexedDB === "undefined") return out;
  for (const n of state.nodes) for (const a of n.attachments ?? []) {
    if (out[a.ref]) continue;
    try { const blob = await getMedia(a.ref); if (blob) out[a.ref] = URL.createObjectURL(blob); } catch { /* missing blob: name still shows */ }
  }
  return out;
}
