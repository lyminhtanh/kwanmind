"use client";

import { useEffect, useRef, useState } from "react";
import { deleteCloudLink, listCloudLinks, putCloudLink, type CloudLinkRecord } from "@/lib/cloud-link";
import type { CloudLastErrorKind } from "@/lib/cloud-status";
import type { DriveCandidate } from "@/lib/drive/discover";

/**
 * Cloud-link state (L6 slice 1, ADR/plain extraction — no behavior change):
 * the initial records load, the discover/saving/confirm/error status state,
 * and the record apply/remove/prune helpers. The persist/handlers that read
 * and write these (saveToCloud, openFromCloud, scan/import discover, the
 * panel-open newer-check, purge flows) stay in mindmap-studio.tsx for a
 * later slice because they entangle lib/map/serialize/ioFeedback state.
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

  return {
    cloudRecords, setCloudRecords,
    cloudDiscover, setCloudDiscover,
    cloudDiscoverScanning, setCloudDiscoverScanning,
    cloudConfirm, setCloudConfirm,
    cloudSaving, setCloudSaving, cloudSavingRef,
    cloudLastErrorKind, setCloudLastErrorKind,
    cloudNewerCheck, setCloudNewerCheck,
    applyCloudRecord, removeCloudRecord, forgetCloudRecords,
  };
}
