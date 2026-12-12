import assert from "node:assert/strict";
import { test } from "node:test";
// ADR 0097 slice 11: folders/trash moved verbatim to ./library.ts;
// ./mindmap.ts imports + re-exports them. Pin the direct import path.
import { liveEntries, trashedEntries, createLibraryFolder, removeLibraryFolder, moveLibraryEntry, trashLibraryEntry, restoreLibraryEntry, purgeExpiredTrash, TRASH_RETENTION_MS } from "./library.ts";
import { liveEntries as bLive, trashedEntries as bTrashed, createLibraryFolder as bCreate, removeLibraryFolder as bRemove, moveLibraryEntry as bMove, trashLibraryEntry as bTrash, restoreLibraryEntry as bRestore, purgeExpiredTrash as bPurge } from "./library.ts";

const entry = (id, folderId = null, trashedAt = undefined) => ({ id, name: id, updatedAt: 1, state: {}, folderId, trashedAt });
const lib = () => ({ entries: [entry("a"), entry("b")], activeId: "a", folders: [] });

test("library.ts: direct and barrel imports are the same function", () => {
  assert.equal(liveEntries, bLive); assert.equal(trashedEntries, bTrashed);
  assert.equal(createLibraryFolder, bCreate); assert.equal(removeLibraryFolder, bRemove);
  assert.equal(moveLibraryEntry, bMove); assert.equal(trashLibraryEntry, bTrash);
  assert.equal(restoreLibraryEntry, bRestore); assert.equal(purgeExpiredTrash, bPurge);
});

test("folders: create/move/remove returns maps to root, never deletes a map", () => {
  let l = createLibraryFolder(lib(), "f1", "  Học  ");
  assert.deepEqual(l.folders, [{ id: "f1", name: "Học", seq: 0 }]);
  l = moveLibraryEntry(l, "a", "f1");
  assert.equal(l.entries[0].folderId, "f1");
  assert.equal(moveLibraryEntry(l, "a", "missing"), l);
  l = removeLibraryFolder(l, "f1");
  assert.equal(l.folders.length, 0); assert.equal(l.entries[0].folderId, null); assert.equal(l.entries.length, 2);
});

test("trash: trash/restore keep id and folder rule; expired purge respects retention", () => {
  let l = createLibraryFolder(lib(), "f1", "F"); l = moveLibraryEntry(l, "a", "f1");
  const now = 1_000_000_000;
  l = trashLibraryEntry(l, "a", now);
  assert.equal(trashedEntries(l).length, 1); assert.equal(liveEntries(l)[0].id, "b"); assert.equal(l.activeId, "b");
  const restored = restoreLibraryEntry(l, "a");
  assert.equal(restored.entries[0].trashedAt, undefined); assert.equal(restored.entries[0].folderId, "f1");
  const { lib: purged, purgedIds } = purgeExpiredTrash(l, now + TRASH_RETENTION_MS);
  assert.deepEqual(purgedIds, ["a"]); assert.equal(purged.entries.length, 1);
  assert.equal(purgeExpiredTrash(l, now).purgedIds.length, 0);
});
