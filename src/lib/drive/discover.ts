// ADR 0090 first slice: pure matching for Drive discovery. Identity on disk
// today is only the 8-char suffix of entryId in the file name
// (`{slug}-{id8}.json`); full entryId via `appProperties` is a later slice,
// so a candidate is any Kwanmind/ Drive file whose fileId is not already
// linked and whose id8 suffix matches no local entry. Ambiguous id8 (two
// local entries sharing it) never matches — those files stay candidates for
// manual choice, never auto-linked.
import type { DriveFileInfo } from "./drive.ts";

export function id8OfEntryId(entryId: string): string {
  return (entryId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "00000000").padEnd(8, "0").slice(0, 8);
}

export function id8FromDriveFileName(name: string): string | null {
  const m = /-([A-Za-z0-9]{8})\.json$/i.exec(name);
  return m ? m[1] : null;
}

export interface DriveCandidate { id: string; name: string; modifiedTime: string }

export function findUnlinkedDriveFiles(
  files: DriveFileInfo[],
  localEntryIds: readonly string[],
  linkedFileIds: ReadonlySet<string>,
): DriveCandidate[] {
  const localId8 = new Set(localEntryIds.map(id8OfEntryId));
  const seen = new Set<string>();
  const out: DriveCandidate[] = [];
  for (const f of files) {
    if (!f.name.toLowerCase().endsWith(".json")) continue;
    if (linkedFileIds.has(f.id) || seen.has(f.id)) continue;
    const id8 = id8FromDriveFileName(f.name);
    if (id8 && localId8.has(id8)) continue;
    seen.add(f.id);
    out.push({ id: f.id, name: f.name, modifiedTime: f.modifiedTime });
  }
  return out.sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime));
}
