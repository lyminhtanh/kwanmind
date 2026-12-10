// ADR 0090 slices 1-2: pure matching for Drive discovery. Identity today is
// the 8-char suffix of entryId in the file name (`{slug}-{id8}.json`); files
// saved by this slice also carry the full entryId in Drive `appProperties`
// (`kwanmindEntryId`, Decision 2). A candidate whose full entryId is already
// local is excluded (Decision 3: no silent import/merge). A candidate whose
// id8 matches exactly one local entry is a MANUAL-link candidate: it is
// listed for the person to choose, never auto-linked. Ambiguous id8 (more
// than one local entry) likewise stays listed as manual-only.
import type { DriveFileInfo } from "./drive.ts";

export function id8OfEntryId(entryId: string): string {
  return (entryId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "00000000").padEnd(8, "0").slice(0, 8);
}

export function id8FromDriveFileName(name: string): string | null {
  const m = /-([A-Za-z0-9]{8})\.json$/i.exec(name);
  return m ? m[1] : null;
}

export type DriveCandidateMatch = "entryId" | "id8-new" | "id8-local" | "id8-ambiguous" | "none";

export interface DriveCandidate {
  id: string;
  name: string;
  modifiedTime: string;
  /** Full entryId from Drive appProperties (ADR 0090 Decision 2), when present. */
  entryId?: string;
  match: DriveCandidateMatch;
  /** The single local entry a manual link would attach to (`id8-local` only). */
  localEntryId?: string;
}

export function findUnlinkedDriveFiles(
  files: DriveFileInfo[],
  localEntryIds: readonly string[],
  linkedFileIds: ReadonlySet<string>,
): DriveCandidate[] {
  const localSet = new Set(localEntryIds);
  const byId8 = new Map<string, string[]>();
  for (const id of localEntryIds) {
    const k = id8OfEntryId(id);
    byId8.set(k, [...(byId8.get(k) ?? []), id]);
  }
  const seen = new Set<string>();
  const out: DriveCandidate[] = [];
  for (const f of files) {
    if (!f.name.toLowerCase().endsWith(".json")) continue;
    if (linkedFileIds.has(f.id) || seen.has(f.id)) continue;
    seen.add(f.id);
    const base = { id: f.id, name: f.name, modifiedTime: f.modifiedTime };
    const declared = f.appProperties?.kwanmindEntryId;
    if (declared) {
      if (localSet.has(declared)) continue; // same map already here (Dec.3 last clause)
      out.push({ ...base, entryId: declared, match: "entryId" });
      continue;
    }
    const id8 = id8FromDriveFileName(f.name);
    if (!id8) { out.push({ ...base, match: "none" }); continue; }
    const hits = byId8.get(id8) ?? [];
    if (hits.length === 0) out.push({ ...base, match: "id8-new" });
    else if (hits.length === 1) out.push({ ...base, match: "id8-local", localEntryId: hits[0] });
    else out.push({ ...base, match: "id8-ambiguous" });
  }
  return out.sort((a, b) => b.modifiedTime.localeCompare(a.modifiedTime));
}
