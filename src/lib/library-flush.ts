// ADR 0149: the flush-then-mutate protocol behind ONE seam.
// Pure MapState/LibraryState in -> LibraryState out. Callers express intent
// (rename an entry, add an entry); they never hand-assemble withActiveState
// + a lib setter. The active session map is always flushed first, so an
// in-flight edit can never be dropped by a library mutation.
// updatedAt rule (preserved verbatim from the hand-assembled sites):
//  - default: flush with the active entry's own updatedAt (no bump);
//  - `now` sites opt in explicitly via opts.updatedAt / opts.flushAtNow.

import {
  addLibraryEntry,
  removeLibraryEntry,
  renameLibraryEntry,
  withActiveState,
} from "./mindmap.ts";
import {
  createLibraryFolder,
  liveEntries,
  moveLibraryEntry,
  purgeAllTrash,
  removeLibraryFolder,
  renameLibraryFolder,
  restoreExpiringTrash,
  restoreLibraryEntry,
  setActiveLibraryEntry,
  setLibraryEntryLayout,
  trashLibraryEntry,
  MAX_LIBRARY_FOLDERS,
  type LibraryEntry,
  type LibraryState,
} from "./library.ts";
import type { LayoutMode } from "./layout-mode.ts";
import type { MapState } from "./types.ts";

/** Everything the seam needs about the live session: the persisted library,
 *  the in-flight session map, and the active entry's stored updatedAt. */
export interface FlushContext {
  lib: LibraryState;
  map: MapState;
  activeUpdatedAt: number;
}

export interface FlushOptions {
  /** Flush timestamp; defaults to ctx.activeUpdatedAt (no bump). */
  updatedAt?: number;
}

/** Flush the in-flight session map into the library. The one place the
 *  flush happens; every intent below goes through it. */
export function flushActive(ctx: FlushContext, opts?: FlushOptions): LibraryState {
  return withActiveState(ctx.lib, ctx.map, opts?.updatedAt ?? ctx.activeUpdatedAt);
}

/** Flush, then apply a mutation. The protocol, once. */
export function mutateLibrary(
  ctx: FlushContext,
  mutate: (lib: LibraryState) => LibraryState,
  opts?: FlushOptions,
): LibraryState {
  return mutate(flushActive(ctx, opts));
}

// --- Entry intent ---

export function switchActiveEntry(ctx: FlushContext, id: string): LibraryState {
  return mutateLibrary(ctx, (lib) => setActiveLibraryEntry(lib, id));
}

export function addEntry(ctx: FlushContext, entry: LibraryEntry, opts?: FlushOptions): LibraryState {
  return mutateLibrary(ctx, (lib) => addLibraryEntry(lib, entry), opts);
}

export function renameEntry(ctx: FlushContext, id: string, name: string): LibraryState {
  return mutateLibrary(ctx, (lib) => renameLibraryEntry(lib, id, name));
}

export function restoreEntry(ctx: FlushContext, id: string): LibraryState {
  return mutateLibrary(ctx, (lib) => restoreLibraryEntry(lib, id));
}

/** Hard purge (Xóa hẳn) of one entry. */
export function purgeEntry(ctx: FlushContext, id: string): LibraryState {
  return mutateLibrary(ctx, (lib) => removeLibraryEntry(lib, id));
}

export function moveEntry(ctx: FlushContext, entryId: string, folderId: string | null): LibraryState {
  return mutateLibrary(ctx, (lib) => moveLibraryEntry(lib, entryId, folderId));
}

export function toggleActiveLock(ctx: FlushContext): LibraryState {
  return mutateLibrary(ctx, (lib) => ({
    ...lib,
    entries: lib.entries.map((e) => (e.id === lib.activeId ? { ...e, locked: !(e.locked === true) } : e)),
  }));
}

export function setActiveLayout(ctx: FlushContext, layout: LayoutMode): LibraryState {
  return mutateLibrary(ctx, (lib) => setLibraryEntryLayout(lib, lib.activeId, layout));
}

// --- Folder intent ---

/** Returns null when the folder cap is reached (caller shows nothing, no write). */
export function createFolder(ctx: FlushContext, id: string, name: string): LibraryState | null {
  if (ctx.lib.folders.length >= MAX_LIBRARY_FOLDERS) return null;
  return mutateLibrary(ctx, (lib) => createLibraryFolder(lib, id, name));
}

export function renameFolder(ctx: FlushContext, id: string, name: string): LibraryState {
  return mutateLibrary(ctx, (lib) => renameLibraryFolder(lib, id, name));
}

export function deleteFolder(ctx: FlushContext, id: string): LibraryState {
  return mutateLibrary(ctx, (lib) => removeLibraryFolder(lib, id));
}

// --- Trash intent ---

export function restoreExpiring(ctx: FlushContext, now: number): { lib: LibraryState; restoredIds: string[] } {
  return restoreExpiringTrash(flushActive(ctx), now);
}

export function purgeAllTrashEntries(ctx: FlushContext): { lib: LibraryState; purgedIds: string[] } {
  return purgeAllTrash(flushActive(ctx));
}

/**
 * Soft-delete (Thùng rác) one entry behind the flush. Preserved updatedAt
 * rule: deleting the ACTIVE entry flushes at `now`; deleting another entry
 * flushes at the stored active updatedAt. When `makeBlank` is given and no
 * live entry would remain, a fresh blank is added (≥1 live floor).
 */
export function trashEntry(
  ctx: FlushContext,
  id: string,
  now: number,
  makeBlank?: (now: number) => LibraryEntry,
): LibraryState {
  const flushed = flushActive(ctx, { updatedAt: id === ctx.lib.activeId ? now : ctx.activeUpdatedAt });
  let next = trashLibraryEntry(flushed, id, now);
  if (makeBlank && liveEntries(next).length === 0) next = addLibraryEntry(next, makeBlank(now));
  return next;
}
