// Per-map cloud file links (ADR 0010/0012): FileSystemFileHandle plus the
// normalized content trace (opened/last-saved) persisted in IndexedDB per
// Bản đồ on this device. Handles that cannot be structured-cloned (test
// fakes) fall back to the in-memory cache for the session.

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

export interface CloudLinkRecord {
  entryId: string;
  fileName: string;
  /** Normalized (parse→serialize) content at open/last-save, for conflict checks. */
  content: string;
  handle: CloudHandleLike;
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
    req.onsuccess = () => resolve((req.result as CloudLinkRecord | undefined) ?? null);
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
    req.onsuccess = () => resolve((req.result as CloudLinkRecord[]) ?? []);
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
