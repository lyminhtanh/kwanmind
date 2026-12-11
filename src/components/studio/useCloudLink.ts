"use client";

import { useEffect, useRef, useState } from "react";
import { deleteCloudLink, listCloudLinks, putCloudLink, type CloudHandleLike, type CloudLinkRecord } from "@/lib/cloud-link";
import { DriveReloginError, getDriveToken, hasStoredDriveToken } from "@/lib/drive/auth";
import { downloadDriveFileText, ensureKwanmindDriveFolder, uploadDriveFile } from "@/lib/drive/drive";
import { addLibraryEntry, mapTitle, parseMindmapDetailed, parseMindmapTextDetailed, withActiveState, type LibraryState, type MapState } from "@/lib/mindmap";
import { pickerWindow } from "./storage";
import { ensureWritePermission, writeToHandle } from "./cloudFile";
import type { StudioStrings } from "./strings";
import type { CloudLastErrorKind } from "@/lib/cloud-status";
import type { DriveCandidate } from "@/lib/drive/discover";

/**
 * Cloud-link state (L6 slice 1, ADR/plain extraction — no behavior change):
 * the initial records load, the discover/saving/confirm/error status state,
 * and the record apply/remove/prune helpers, plus (slice 4) the save/open/
 * persist handlers and panel-open newer-check, which take studio state as
 * per-call args objects. The discover scan/import handlers stay in
 * mindmap-studio.tsx for a later slice (PR #352 owns that region).
 */

export interface PersistArgs {
  entryId: string;
  activeName: string;
  cloudRecords: Record<string, CloudLinkRecord>;
  t: StudioStrings;
  ioFeedback: (msg: string, err: boolean) => void;
  driveFailureRef: { current: string };
  setDriveRelogin: (v: boolean) => void;
  normalizeCloudText: (text: string) => string;
  slugMapName: (name: string) => string;
}
export interface SaveArgs extends PersistArgs {
  serializeMap: (m: MapState) => string;
  sessionMap: MapState;
}
export interface OpenArgs {
  entryId: string;
  activeUpdatedAt: number;
  lib: LibraryState;
  map: MapState;
  cloudRecords: Record<string, CloudLinkRecord>;
  t: StudioStrings;
  ioFeedback: (msg: string, err: boolean) => void;
  setLibEdited: (lib: LibraryState) => void;
  setLibOpen: (v: boolean) => void;
  setIoOpen: (v: boolean) => void;
  switchToMap: (id: string) => void;
  serializeMap: (m: MapState) => string;
}

  // ADR 0090 Dec.5 (panel-open half; the before-save half already runs in
  // persistDriveMap): when the Cloud panel opens on a Drive-linked map with
  // a stored token, compare the cloud file with this device's trace. A
  // difference means another device saved — never assert "clean" then. No
  // token or a failed download keeps the old status (a 401 surfaces the
  // existing relogin state); nothing is pulled or merged here.
export function useCloudPanelNewerCheck(args: { ioOpen: boolean; entryId: string; fileId: string; trace: string; normalizeCloudText: (text: string) => string; setDriveRelogin: (v: boolean) => void; setCloudNewerCheck: (v: { key: string; value: boolean } | null) => void }) {
  
  
  
  useEffect(() => {
    if (!args.ioOpen || !args.fileId || !hasStoredDriveToken()) return;
    let cancelled = false;
    const checkKey = `${args.entryId}:${args.fileId}:${args.trace}`;
    void (async () => {
      try {
        const token = await getDriveToken();
        const remoteText = await downloadDriveFileText(token, args.fileId);
        if (cancelled) return;
        args.setCloudNewerCheck({ key: checkKey, value: args.normalizeCloudText(remoteText) !== args.trace });
      } catch (err) {
        if (!cancelled && err instanceof DriveReloginError) args.setDriveRelogin(true);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- panel-open check keyed on map/file/trace, not every edit
  }, [args.ioOpen, args.entryId, args.fileId, args.trace]);
}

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

  const confirmOverwrite = (fileName: string) =>
    new Promise<boolean>((resolve) => setCloudConfirm({ fileName, resolve }));

  const cloudWriteError = (err: unknown, fileName: string, args: { t: StudioStrings; ioFeedback: (msg: string, err: boolean) => void }) => {
    const name = err instanceof Error ? err.name : "";
    setCloudLastErrorKind("error");
    if (name === "QuotaExceededError") args.ioFeedback(args.t.cloudQuota.replace("{name}", fileName), true);
    else args.ioFeedback(args.t.cloudPermission.replace("{name}", fileName), true);
  };

  const driveFileNameFor = (args: { entryId: string; mapName: string; slugMapName: (name: string) => string }) => {
    const id8 = (args.entryId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "00000000").padEnd(8, "0").slice(0, 8);
    return `${args.slugMapName(args.mapName)}-${id8}.json`;
  };

  const withCloudSaving = async (fn: () => Promise<boolean>): Promise<boolean> => {
    if (cloudSavingRef.current) return false;
    cloudSavingRef.current = true;
    setCloudSaving(true);
    try {
      return await fn();
    } finally {
      cloudSavingRef.current = false;
      setCloudSaving(false);
    }
  };

  /** Save/link the active Bản đồ on its Drive file. Throws nothing: failures
   * land in ioFeedback + driveFailureRef (for the guide card) and return false. */
  const persistDriveMap = async (args: PersistArgs & { content: string }): Promise<boolean> => {
    const content = args.content;
    const entryId = args.entryId;
    const rec = args.cloudRecords[entryId] ?? null;
    try {
      const token = await getDriveToken();
      const folder = await ensureKwanmindDriveFolder(token);
      const blob = new Blob([content], { type: "application/json" });
      if (rec?.backend === "drive") {
        let remoteText: string;
        try {
          remoteText = await downloadDriveFileText(token, rec.fileId);
        } catch (err) {
          if (err instanceof DriveReloginError) throw err;
          if (err instanceof Error && /\b404\b/.test(err.message)) {
            await removeCloudRecord(entryId);
            setCloudLastErrorKind("error");
            const msg = args.t.cloudMissing.replace("{name}", rec.fileName);
            args.ioFeedback(msg, true);
            args.driveFailureRef.current = msg;
            return false;
          }
          throw err;
        }
        let normalized: string;
        try {
          normalized = args.normalizeCloudText(remoteText);
        } catch (err) {
          setCloudLastErrorKind("error");
          const msg = args.t.cloudInvalid.replace("{detail}", err instanceof Error ? err.message : String(err));
          args.ioFeedback(msg, true);
          args.driveFailureRef.current = msg;
          return false;
        }
        if (normalized === content) {
          await applyCloudRecord({ ...rec, content });
          setCloudLastErrorKind(null);
          args.ioFeedback(args.t.savedToCloud, false);
          return true;
        }
        if (normalized !== rec.content) {
          const ok = await confirmOverwrite(rec.fileName);
          if (!ok) {
            args.driveFailureRef.current = args.t.driveSaveCancelled;
            return false;
          }
        }
        const uploaded = await uploadDriveFile(token, { folderId: folder.id, name: rec.fileName, content: blob, mimeType: "application/json", existingId: rec.fileId, appProperties: { kwanmindEntryId: entryId, kwanmindSavedAt: new Date().toISOString() } });
        await applyCloudRecord({ ...rec, fileName: uploaded.name || rec.fileName, content });
        setCloudLastErrorKind(null);
        args.ioFeedback(args.t.savedToCloud, false);
        return true;
      }
      const fileName = driveFileNameFor({ entryId, mapName: args.activeName, slugMapName: args.slugMapName });
      const uploaded = await uploadDriveFile(token, { folderId: folder.id, name: fileName, content: blob, mimeType: "application/json", appProperties: { kwanmindEntryId: entryId, kwanmindSavedAt: new Date().toISOString() } });
      await applyCloudRecord({ backend: "drive", entryId, fileName: uploaded.name || fileName, content, fileId: uploaded.id });
      setCloudLastErrorKind(null);
      args.ioFeedback(args.t.savedToCloud, false);
      return true;
    } catch (err) {
      if (err instanceof DriveReloginError) {
        args.setDriveRelogin(true);
        setCloudLastErrorKind("relogin");
        args.ioFeedback(args.t.driveReloginMsg, true);
        args.driveFailureRef.current = args.t.driveReloginMsg;
        return false;
      }
      const msg = err instanceof Error ? err.message : String(err);
      setCloudLastErrorKind("error");
      args.ioFeedback(msg, true);
      args.driveFailureRef.current = msg;
      return false;
    }
  };

  const openFromCloud = async (args: OpenArgs) => {
    const w = pickerWindow();
    if (!w.showOpenFilePicker) return;
    let handles: CloudHandleLike[];
    try {
      handles = await w.showOpenFilePicker({
        types: [{ description: args.t.mapFileDesc, accept: { "application/json": [".json"] } }],
        multiple: false,
      });
    } catch {
      return;
    }
    const handle = handles[0];
    if (!handle) return;
    for (const rec of Object.values(args.cloudRecords)) {
      if (rec.backend !== "fsa") continue;
      // ADR 0053 #7: a trashed entry keeps its cloud link, but re-opening the
      // same cloud file creates an independent new entry instead of switching
      // to the trashed one.
      if (args.lib.entries.find((e) => e.id === rec.entryId)?.trashedAt != null) continue;
      let same = false;
      try {
        same = rec.handle.isSameEntry ? await rec.handle.isSameEntry(handle) : false;
      } catch {
        same = false;
      }
      if (same) {
        args.setLibOpen(false);
        args.switchToMap(rec.entryId);
        return;
      }
    }
    let parsed: ReturnType<typeof parseMindmapDetailed>;
    try {
      const text = await (await handle.getFile()).text();
      parsed = parseMindmapTextDetailed(text);
    } catch (err) {
      args.setLibOpen(false);
      args.setIoOpen(true);
      setCloudLastErrorKind("error");
      args.ioFeedback(args.t.cloudInvalid.replace("{detail}", err instanceof Error ? err.message : String(err)), true);
      return;
    }
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
    const entryId = globalThis.crypto?.randomUUID?.() ?? `map-${Date.now()}`;
    const name = handle.name.replace(/\.json$/i, "") || mapTitle(parsed.state);
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
    const entry = { id: entryId, name, updatedAt: Date.now(), state: parsed.state, folderId: null };
    const flushed = withActiveState(args.lib, args.map, args.activeUpdatedAt);
    args.setLibEdited(addLibraryEntry(flushed, entry));
    await applyCloudRecord({
      backend: "fsa",
      entryId,
      fileName: handle.name,
      content: args.serializeMap(parsed.state),
      handle,
    });
    setCloudLastErrorKind(null);
    args.setLibOpen(false);
  };

  const saveToCloud = async (args: SaveArgs) => {
    if (cloudSavingRef.current) return;
    cloudSavingRef.current = true;
    setCloudSaving(true);
    try {
      await saveToCloudInner(args);
    } finally {
      cloudSavingRef.current = false;
      setCloudSaving(false);
    }
  };
  const saveToCloudInner = async (args: SaveArgs) => {
    const w = pickerWindow();
    const entryId = args.entryId;
    const content = args.serializeMap(args.sessionMap);
    const rec = args.cloudRecords[entryId] ?? null;
    if (rec?.backend === "drive") {
      await persistDriveMap({ ...args, content });
      return;
    }
    if (!rec) {
      if (!w.showSaveFilePicker) return;
      let handle: CloudHandleLike;
      try {
        handle = await w.showSaveFilePicker({
          suggestedName: `${args.slugMapName(args.activeName)}.json`,
          types: [{ description: args.t.mapFileDesc, accept: { "application/json": [".json"] } }],
        });
      } catch {
        return;
      }
      if (!(await ensureWritePermission(handle))) {
        setCloudLastErrorKind("error");
        args.ioFeedback(args.t.cloudPermission.replace("{name}", handle.name), true);
        return;
      }
      try {
        await writeToHandle(handle, content);
      } catch (err) {
        cloudWriteError(err, handle.name, args);
        return;
      }
      await applyCloudRecord({ backend: "fsa", entryId, fileName: handle.name, content, handle });
      setCloudLastErrorKind(null);
      args.ioFeedback(args.t.savedToCloud, false);
      return;
    }
    if (!(await ensureWritePermission(rec.handle))) {
      setCloudLastErrorKind("error");
      args.ioFeedback(args.t.cloudPermission.replace("{name}", rec.fileName), true);
      return;
    }
    let cloudText: string;
    try {
      cloudText = await (await rec.handle.getFile()).text();
    } catch {
      await removeCloudRecord(entryId);
      setCloudLastErrorKind("error");
      args.ioFeedback(args.t.cloudMissing.replace("{name}", rec.fileName), true);
      return;
    }
    let normalized: string;
    try {
      normalized = args.normalizeCloudText(cloudText);
    } catch (err) {
      setCloudLastErrorKind("error");
      args.ioFeedback(args.t.cloudInvalid.replace("{detail}", err instanceof Error ? err.message : String(err)), true);
      return;
    }
    if (normalized === content) {
      await applyCloudRecord({ ...rec, content });
      setCloudLastErrorKind(null);
      args.ioFeedback(args.t.savedToCloud, false);
      return;
    }
    if (normalized !== rec.content) {
      const ok = await confirmOverwrite(rec.fileName);
      if (!ok) return;
    }
    try {
      await writeToHandle(rec.handle, content);
    } catch (err) {
      cloudWriteError(err, rec.fileName, args);
      return;
    }
    await applyCloudRecord({ ...rec, content });
    setCloudLastErrorKind(null);
    args.ioFeedback(args.t.savedToCloud, false);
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
    confirmOverwrite, cloudWriteError, driveFileNameFor, withCloudSaving,
    persistDriveMap, openFromCloud, saveToCloud, saveToCloudInner,
  };
}
