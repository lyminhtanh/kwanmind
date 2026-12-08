// Per-map cloud file links (ADR 0010/0012, Drive backend ADR 0026): each
// Bản đồ links to at most one cloud file, either through a
// FileSystemFileHandle (FSA picker, unchanged) or a file this app created
// in the person's Google Drive (`Kwanmind/` folder). The normalized content
// trace (opened/last-saved) is persisted in IndexedDB per Bản đồ on this
// device for both backends. Handles that cannot be structured-cloned (test
// fakes) fall back to the in-memory cache for the session. Records stored
// before backends existed have no `backend` field and normalize to FSA.

export interface CloudWritable {
  write(data: string): Promise<void>;
  close(): Promise<void>;
}

export interface CloudHandleLike {
  kind: "file";
  name: string;
  getFile(): Promise<{ text(): Promise<string> }>;
  createWritable(): Promise<CloudWritable>;
  queryPermission?(descriptor?: { mode?: string }): Promise<PermissionState>;
  requestPermission?(descriptor?: { mode?: string }): Promise<PermissionState>;
  isSameEntry?(other: unknown): Promise<boolean>;
}

interface CloudLinkBase {
  entryId: string;
  fileName: string;
  /** Normalized (parse→serialize) content at open/last-save, for conflict checks. */
  content: string;
}

export interface FsaCloudLinkRecord extends CloudLinkBase {
  backend: "fsa";
  handle: CloudHandleLike;
}

export interface DriveCloudLinkRecord extends CloudLinkBase {
  backend: "drive";
  fileId: string;
}

export type CloudLinkRecord = FsaCloudLinkRecord | DriveCloudLinkRecord;

/** Normalize a stored record; pre-backend blobs (no `backend`) are FSA. */
export function normalizeCloudLinkRecord(raw: unknown): CloudLinkRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Partial<CloudLinkRecord> & { handle?: unknown };
  if (typeof value.entryId !== "string" || typeof value.fileName !== "string" || typeof value.content !== "string") return null;
  const base = { entryId: value.entryId, fileName: value.fileName, content: value.content };
  if (value.backend === "drive") {
    return typeof value.fileId === "string" && value.fileId ? { ...base, backend: "drive", fileId: value.fileId } : null;
  }
  if (!value.handle || typeof value.handle !== "object") return null;
  return { ...base, backend: "fsa", handle: value.handle as CloudHandleLike };
}

const DB_NAME = "kwanmind-cloud-links";
const STORE = "links";
const cache = new Map<string, CloudLinkRecord>();

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") {
      resolve(null);
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore(STORE, { keyPath: "entryId" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

async function idbGet(entryId: string): Promise<CloudLinkRecord | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).get(entryId);
    req.onsuccess = () => resolve(normalizeCloudLinkRecord(req.result));
    req.onerror = () => resolve(null);
  });
}

async function idbPut(record: CloudLinkRecord): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
    try {
      tx.objectStore(STORE).put(record);
    } catch {
      resolve();
    }
  });
}

async function idbDelete(entryId: string): Promise<void> {
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onerror = () => resolve();
    tx.objectStore(STORE).delete(entryId);
  });
}

async function idbAll(): Promise<CloudLinkRecord[]> {
  const db = await openDb();
  if (!db) return [];
  return new Promise((resolve) => {
    const tx = db.transaction(STORE, "readonly");
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve(((req.result as unknown[]) ?? []).map(normalizeCloudLinkRecord).filter((r): r is CloudLinkRecord => r !== null));
    req.onerror = () => resolve([]);
  });
}

export async function getCloudLink(entryId: string): Promise<CloudLinkRecord | null> {
  const hit = cache.get(entryId);
  if (hit) return hit;
  const stored = await idbGet(entryId);
  if (stored) cache.set(entryId, stored);
  return stored;
}

export async function listCloudLinks(): Promise<CloudLinkRecord[]> {
  const stored = await idbAll();
  for (const r of stored) cache.set(r.entryId, r);
  return [...cache.values()];
}

export async function putCloudLink(record: CloudLinkRecord): Promise<void> {
  cache.set(record.entryId, record);
  await idbPut(record);
}

export async function deleteCloudLink(entryId: string): Promise<void> {
  cache.delete(entryId);
  await idbDelete(entryId);
}

/** Test/session helper: forget all in-memory links. */
export function clearCloudLinkCache(): void {
  cache.clear();
}
