// ADR 0093 Decision 3: local list of read-only share links created on this
// device. Device-only (localStorage): never syncs, records nothing about who
// opened a link. Removing an entry only tidies this list — it never
// invalidates copies already sent. `expiresAt` is optional: set only when the
// payload-expiry slice (Decision 1) created the link with one.

export const SHARE_LIST_KEY = "kwanmind.shareList.v1";
export const SHARE_LIST_MAX = 50;

export interface ShareListEntry {
  id: string;
  title: string;
  createdAt: number;
  /** Epoch ms chosen at creation (ADR 0093 Decision 1), when present. */
  expiresAt?: number;
  url: string;
}

const isPosNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;

export function parseShareList(raw: string | null): ShareListEntry[] {
  if (!raw) return [];
  let data: unknown;
  try { data = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(data)) return [];
  const out: ShareListEntry[] = [];
  for (const item of data) {
    if (!item || typeof item !== "object") continue;
    const e = item as Record<string, unknown>;
    if (typeof e.id !== "string" || !e.id) continue;
    if (typeof e.title !== "string" || !e.title.trim()) continue;
    if (!isPosNum(e.createdAt)) continue;
    if (typeof e.url !== "string" || !e.url.includes("#map=")) continue;
    out.push({
      id: e.id, title: e.title, createdAt: e.createdAt,
      ...(isPosNum(e.expiresAt) ? { expiresAt: e.expiresAt } : {}),
      url: e.url,
    });
  }
  return out.slice(0, SHARE_LIST_MAX);
}

/** Newest first. Duplicate URLs are collapsed (re-creating bumps the entry). */
export function addShareEntry(list: ShareListEntry[], entry: ShareListEntry): ShareListEntry[] {
  const rest = list.filter((e) => e.url !== entry.url);
  return [entry, ...rest].slice(0, SHARE_LIST_MAX);
}

export function removeShareEntry(list: ShareListEntry[], id: string): ShareListEntry[] {
  return list.filter((e) => e.id !== id);
}

export function isShareEntryExpired(entry: ShareListEntry, now: number): boolean {
  return entry.expiresAt !== undefined && entry.expiresAt <= now;
}

export function makeShareEntryId(now: number, rand: () => number = Math.random): string {
  return `${now.toString(36)}-${Math.floor(rand() * 0xffffffff).toString(36)}`;
}

export function loadShareList(storage: Pick<Storage, "getItem"> = window.localStorage): ShareListEntry[] {
  try { return parseShareList(storage.getItem(SHARE_LIST_KEY)); } catch { return []; }
}

export function saveShareList(list: ShareListEntry[], storage: Pick<Storage, "setItem"> = window.localStorage): void {
  try { storage.setItem(SHARE_LIST_KEY, JSON.stringify(list)); } catch { /* private mode: list just won't persist */ }
}

export function recordCreatedShareLink(
  entry: Omit<ShareListEntry, "id"> & { id?: string },
  storage: Storage = window.localStorage,
): ShareListEntry[] {
  const full: ShareListEntry = { ...entry, id: entry.id ?? makeShareEntryId(entry.createdAt) };
  const next = addShareEntry(loadShareList(storage), full);
  saveShareList(next, storage);
  return next;
}

export function forgetShareLink(id: string, storage: Storage = window.localStorage): ShareListEntry[] {
  const next = removeShareEntry(loadShareList(storage), id);
  saveShareList(next, storage);
  return next;
}
