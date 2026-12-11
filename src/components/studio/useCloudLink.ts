"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { deleteCloudLink, listCloudLinks, putCloudLink, type CloudLinkRecord } from "@/lib/cloud-link";
import { DriveReloginError, getDriveToken } from "@/lib/drive/auth";
import { downloadDriveFileText, ensureKwanmindDriveFolder, listDriveFiles } from "@/lib/drive/drive";
import { findUnlinkedDriveFiles, type DriveCandidate } from "@/lib/drive/discover";
import {
  addLibraryEntry, mapTitle, parseMindmapTextDetailed, withActiveState,
  type LibraryState, type MapState,
} from "@/lib/mindmap";
import type { CloudLastErrorKind } from "@/lib/cloud-status";
import type { StudioStrings } from "./strings";

/**
 * Cloud-link state (L6 slice 1, ADR/plain extraction — no behavior change):
 * the initial records load, the discover/saving/confirm/error status state,
 * and the record apply/remove/prune helpers, plus (slice 3) the discover
 * scan/import handlers, which take their studio state as a per-call args
 * object. The remaining persist/handlers (saveToCloud, openFromCloud, the
 * panel-open newer-check, purge flows) stay in mindmap-studio.tsx for a
 * later slice because they entangle session/serialize/ioFeedback state.
 */
export function useCloudLink() {
  const [cloudRecords, setCloudRecords] = useState<Record<string, CloudLinkRecord>>({});
  const [cloudDiscover, setCloudDiscover] = useState<{ candidates: DriveCandidate[]; scanned: boolean }>({ candidates: [], scanned: false });
  const [cloudDiscoverScanning, setCloudDiscoverScanning] = useState(false);
  const [cloudConfirm, setCloudConfirm] = useState<{
    fileName: string;
    resolve: (ok: boolean) => void;
  } | null>(null);
  const [cloudSaving, setCloudSaving] = useState(false);
  const cloudSavingRef = useRef(false);
  const [cloudLastErrorKind, setCloudLastErrorKind] = useState<CloudLastErrorKind>(null);
  // ADR 0090 Dec.5: panel-open Drive check result, keyed by entry/file/trace
  // so switching maps or re-saving never applies a stale verdict.
  const [cloudNewerCheck, setCloudNewerCheck] = useState<{ key: string; value: boolean } | null>(null);

  useEffect(() => {
    let alive = true;
    listCloudLinks().then((rs) => {
      if (alive) setCloudRecords(Object.fromEntries(rs.map((r) => [r.entryId, r])));
    });
    return () => {
      alive = false;
    };
  }, []);

  const applyCloudRecord = async (rec: CloudLinkRecord) => {
    await putCloudLink(rec);
    setCloudNewerCheck(null);
    setCloudRecords((prev) => ({ ...prev, [rec.entryId]: rec }));
  };

  const removeCloudRecord = async (entryId: string) => {
    await deleteCloudLink(entryId);
    setCloudRecords((prev) => {
      const next = { ...prev };
      delete next[entryId];
      return next;
    });
  };

  /** Purge-time prune: drop records from memory and IndexedDB, fire-and-forget (as the inline call sites did). */
  const forgetCloudRecords = (entryIds: readonly string[]) => {
    for (const entryId of entryIds) void deleteCloudLink(entryId);
    setCloudRecords((prev) => {
      const next = { ...prev };
      for (const entryId of entryIds) delete next[entryId];
      return next;
    });
  };


  const scanCloudDiscover = async (args: {
    t: StudioStrings;
    entryIds: string[];
    ioFeedback: (msg: string, err: boolean) => void;
    setDriveRelogin: Dispatch<SetStateAction<boolean>>;
  }) => {
    const { t, entryIds, ioFeedback, setDriveRelogin } = args;
    setCloudDiscoverScanning(true);
    try {
      const token = await getDriveToken();
      const folder = await ensureKwanmindDriveFolder(token);
      const files = await listDriveFiles(token, `'${folder.id}' in parents and trashed = false`);
      const linked = new Set(Object.values(cloudRecords).flatMap((r) => (r.backend === "drive" ? [r.fileId] : [])));
      setCloudDiscover({ candidates: findUnlinkedDriveFiles(files, entryIds, linked), scanned: true });
    } catch (err) {
      if (err instanceof DriveReloginError) { setDriveRelogin(true); ioFeedback(t.driveReloginMsg, true); }
      else ioFeedback(err instanceof Error ? err.message : String(err), true);
      setCloudDiscover((v) => ({ ...v, scanned: true }));
    } finally { setCloudDiscoverScanning(false); }
  };
  // ADR 0090: import ONE explicitly confirmed Drive file, or manually link it
  // to the single local entry its id8 matched. Full entryId comes from
  // appProperties when present; otherwise a fresh entryId is minted.
  const importCloudDiscover = async (args: {
    fileId: string;
    t: StudioStrings;
    lib: LibraryState;
    map: MapState;
    activeUpdatedAt: number;
    setLibEdited: Dispatch<SetStateAction<LibraryState | null>>;
    ioFeedback: (msg: string, err: boolean) => void;
    setDriveRelogin: Dispatch<SetStateAction<boolean>>;
    serializeMap: (m: MapState) => string;
  }) => {
    const { fileId, t, lib, map, activeUpdatedAt, setLibEdited, ioFeedback, setDriveRelogin, serializeMap } = args;
    const cand = cloudDiscover.candidates.find((c) => c.id === fileId);
    if (!cand) return;
    try {
      const token = await getDriveToken();
      const text = await downloadDriveFileText(token, fileId);
      let parsed: ReturnType<typeof parseMindmapTextDetailed>;
      try { parsed = parseMindmapTextDetailed(text); } catch (err) {
        ioFeedback(t.cloudInvalid.replace("{detail}", err instanceof Error ? err.message : String(err)), true); return;
      }
      // ADR 0090 Dec.3 manual link: id8 matched exactly one local entry and
      // the person chose this file for it — link that entry (trace = cloud
      // content) without overwriting its local state; never guess otherwise.
      if (cand.match === "id8-local" && cand.localEntryId) {
        await applyCloudRecord({ backend: "drive", entryId: cand.localEntryId, fileName: cand.name, content: serializeMap(parsed.state), fileId });
        setCloudDiscover((v) => ({ ...v, candidates: v.candidates.filter((c) => c.id !== fileId) }));
        ioFeedback(t.cloudDiscoverLinked.replace("{name}", cand.name), false);
        return;
      }
      /* eslint-disable react-hooks/purity -- event-handler id */
      const entryId = cand.entryId && !lib.entries.some((e) => e.id === cand.entryId)
        ? cand.entryId
        : (globalThis.crypto?.randomUUID?.() ?? `map-${Date.now()}`);
      /* eslint-enable react-hooks/purity */
      const name = cand.name.replace(/\.json$/i, "") || mapTitle(parsed.state);
      const flushed = withActiveState(lib, map, activeUpdatedAt);
      // eslint-disable-next-line react-hooks/purity -- event-handler timestamp
      setLibEdited(addLibraryEntry(flushed, { id: entryId, name, updatedAt: Date.now(), state: parsed.state, folderId: null }));
      await applyCloudRecord({ backend: "drive", entryId, fileName: cand.name, content: serializeMap(parsed.state), fileId });
      setCloudDiscover((v) => ({ ...v, candidates: v.candidates.filter((c) => c.id !== fileId) }));
      ioFeedback(t.cloudDiscoverImported.replace("{name}", cand.name), false);
    } catch (err) {
      if (err instanceof DriveReloginError) { setDriveRelogin(true); ioFeedback(t.driveReloginMsg, true); }
      else ioFeedback(err instanceof Error ? err.message : String(err), true);
    }
  };

  return {
    cloudRecords, setCloudRecords,
    cloudDiscover, setCloudDiscover,
    cloudDiscoverScanning, setCloudDiscoverScanning,
    cloudConfirm, setCloudConfirm,
    cloudSaving, setCloudSaving, cloudSavingRef,
    cloudLastErrorKind, setCloudLastErrorKind,
    cloudNewerCheck, setCloudNewerCheck,
    applyCloudRecord, removeCloudRecord, forgetCloudRecords, scanCloudDiscover, importCloudDiscover,
  };
}
