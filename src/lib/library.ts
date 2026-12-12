// ADR 0097 slice 11: library folders + trash extracted verbatim from ./mindmap.ts
// (LibraryFolder, trash lifecycle, folder CRUD). Behaviour unchanged; ./mindmap.ts
// imports and re-exports them temporarily until the barrel-removal slice.

import type { MapState } from "./types.ts";
import type { LayoutMode } from "./layout-mode.ts";

/** Many maps in one place (Thư viện): entries + folders + active entry id. */
export interface LibraryState {
  entries: LibraryEntry[];
  activeId: string;
  folders: LibraryFolder[];
}

export interface LibraryFolder {
  id: string;
  name: string;
  seq: number;
}

export const MAX_LIBRARY_FOLDERS = 50;

export interface LibraryEntry {
  id: string;
  name: string;
  updatedAt: number;
  state: MapState;
  /** Folder id, or null for the root group ("Chưa vào thư mục"). */
  folderId: string | null;
  /** Per-device editing lock (PO-LK); never written into the File bản đồ. */
  locked?: boolean;
  /** Per-device arrangement choice (PO-LAY); never written into the File bản đồ. */
  layout?: LayoutMode;
  /** Soft-delete timestamp (ADR 0053): set = in Thùng rác, hidden from normal lists. */
  trashedAt?: number;
}

export const TRASH_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

/** Maps with at most this much retention left (ADR 0053 expiring-soon, EU v5 flow 10): 7 days. */
export const TRASH_EXPIRING_SOON_MS = 7 * 24 * 60 * 60 * 1000;

export function liveEntries(lib: LibraryState): LibraryEntry[] {
  return lib.entries.filter((e) => e.trashedAt == null);
}

export function trashedEntries(lib: LibraryState): LibraryEntry[] {
  return lib.entries.filter((e) => e.trashedAt != null);
}

/** Set one entry's arrangement choice (view metadata; no map change). */
export function setLibraryEntryLayout(lib: LibraryState, id: string, layout: LayoutMode): LibraryState {
  if (!lib.entries.some((e) => e.id === id)) return lib;
  return {
    ...lib,
    entries: lib.entries.map((e) => (e.id === id ? { ...e, layout } : e)),
  };
}

/** Soft-delete (ADR 0053): move to Thùng rác, keep id/folder/cloud link/history. */
export function trashLibraryEntry(lib: LibraryState, id: string, now: number): LibraryState {
  const target = lib.entries.find((e) => e.id === id);
  if (!target || target.trashedAt != null) return lib;
  const entries = lib.entries.map((e) => (e.id === id ? { ...e, trashedAt: now } : e));
  const live = entries.filter((e) => e.trashedAt == null);
  const activeId = live.some((e) => e.id === lib.activeId) ? lib.activeId : (live[0]?.id ?? lib.activeId);
  return { ...lib, entries, activeId };
}

/** Restore from Thùng rác (ADR 0053): same id; folder kept if it still exists. */
export function restoreLibraryEntry(lib: LibraryState, id: string): LibraryState {
  const target = lib.entries.find((e) => e.id === id);
  if (target?.trashedAt == null) return lib;
  const folderIds = new Set(lib.folders.map((f) => f.id));
  return {
    ...lib,
    entries: lib.entries.map((e) =>
      e.id === id ? { ...e, trashedAt: undefined, folderId: e.folderId && folderIds.has(e.folderId) ? e.folderId : null } : e,
    ),
  };
}

/** Trashed entries expiring within TRASH_EXPIRING_SOON_MS of `now` (soonest first). */
export function expiringTrashEntries(lib: LibraryState, now: number): LibraryEntry[] {
  return lib.entries
    .filter((e) => e.trashedAt != null && e.trashedAt + TRASH_RETENTION_MS - now <= TRASH_EXPIRING_SOON_MS)
    .sort((a, b) => (a.trashedAt ?? 0) - (b.trashedAt ?? 0));
}

/** Restore every expiring-soon trashed entry in ONE LibraryState pass (one persisted commit),
 * reusing restoreLibraryEntry's per-entry rule (folder kept if it exists, else root; id/name/history/cloud kept). */
export function restoreExpiringTrash(lib: LibraryState, now: number): { lib: LibraryState; restoredIds: string[] } {
  const restoredIds = expiringTrashEntries(lib, now).map((e) => e.id);
  if (!restoredIds.length) return { lib, restoredIds };
  const folderIds = new Set(lib.folders.map((f) => f.id));
  const restored = new Set(restoredIds);
  return {
    lib: {
      ...lib,
      entries: lib.entries.map((e) =>
        restored.has(e.id) ? { ...e, trashedAt: undefined, folderId: e.folderId && folderIds.has(e.folderId) ? e.folderId : null } : e,
      ),
    },
    restoredIds,
  };
}

/** Empty the whole Trash now (ADR 0082 #4): hard-purge every trashed entry. */
export function purgeAllTrash(lib: LibraryState): { lib: LibraryState; purgedIds: string[] } {
  const purgedIds = lib.entries.filter((e) => e.trashedAt != null).map((e) => e.id);
  if (!purgedIds.length) return { lib, purgedIds };
  const entries = lib.entries.filter((e) => e.trashedAt == null);
  if (!entries.length) return { lib, purgedIds: [] };
  const activeId = entries.some((e) => e.id === lib.activeId) ? lib.activeId : entries[0].id;
  return { lib: { ...lib, entries, activeId }, purgedIds };
}

/** Purge every trashed entry older than the retention window (ADR 0053). */
export function purgeExpiredTrash(lib: LibraryState, now: number): { lib: LibraryState; purgedIds: string[] } {
  const purgedIds = lib.entries.filter((e) => e.trashedAt != null && now - e.trashedAt >= TRASH_RETENTION_MS).map((e) => e.id);
  if (!purgedIds.length) return { lib, purgedIds };
  const entries = lib.entries.filter((e) => !purgedIds.includes(e.id));
  const live = entries.filter((e) => e.trashedAt == null);
  const activeId = live.some((e) => e.id === lib.activeId) ? lib.activeId : (live[0] ?? entries[0])?.id ?? lib.activeId;
  return { lib: { ...lib, entries, activeId }, purgedIds };
}


function cleanFolderName(name: string): string {
  return name.trim().slice(0, 60);
}

export function createLibraryFolder(lib: LibraryState, id: string, name: string): LibraryState {
  if (lib.folders.length >= MAX_LIBRARY_FOLDERS || lib.folders.some((f) => f.id === id)) return lib;
  const seq = lib.folders.reduce((m, f) => Math.max(m, f.seq), -1) + 1;
  return {
    ...lib,
    folders: [...lib.folders, { id, name: cleanFolderName(name), seq }],
  };
}

export function renameLibraryFolder(lib: LibraryState, id: string, name: string): LibraryState {
  const trimmed = cleanFolderName(name);
  if (!trimmed || !lib.folders.some((f) => f.id === id)) return lib;
  return {
    ...lib,
    folders: lib.folders.map((f) => (f.id === id ? { ...f, name: trimmed } : f)),
  };
}

/** Deleting a folder returns its maps to the root; it never deletes a map. */
export function removeLibraryFolder(lib: LibraryState, id: string): LibraryState {
  if (!lib.folders.some((f) => f.id === id)) return lib;
  return {
    ...lib,
    folders: lib.folders.filter((f) => f.id !== id),
    entries: lib.entries.map((e) => (e.folderId === id ? { ...e, folderId: null } : e)),
  };
}

export function moveLibraryEntry(
  lib: LibraryState,
  entryId: string,
  folderId: string | null,
): LibraryState {
  if (!lib.entries.some((e) => e.id === entryId)) return lib;
  if (folderId !== null && !lib.folders.some((f) => f.id === folderId)) return lib;
  return {
    ...lib,
    entries: lib.entries.map((e) => (e.id === entryId ? { ...e, folderId } : e)),
  };
}

export function setActiveLibraryEntry(lib: LibraryState, id: string): LibraryState {
  const target = lib.entries.find((e) => e.id === id);
  if (!target || target.trashedAt != null || lib.activeId === id) return lib;
  return { ...lib, activeId: id };
}
