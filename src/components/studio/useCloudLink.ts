"use client";

import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { deleteCloudLink, getSyncFolderHandle, listCloudLinks, putCloudLink, putSyncFolderHandle, type CloudDirectoryHandleLike, type CloudHandleLike, type CloudLinkRecord, type FolderCloudLinkRecord } from "@/lib/cloud-link";
import { FOLDER_SYNC_DEBOUNCE_MS } from "@/lib/sync-mode";
import { DriveReloginError, getDriveToken, hasStoredDriveToken } from "@/lib/drive/auth";
import { downloadDriveFileText, ensureKwanmindDriveFolder, listDriveFiles, uploadDriveFile } from "@/lib/drive/drive";
import { findUnlinkedDriveFiles, type DriveCandidate } from "@/lib/drive/discover";
import {mapTitle} from "@/lib/sample";
import type { MapState } from "@/lib/types";
import { addLibraryEntry, withActiveState } from "@/lib/mindmap";
import {parseMindmapDetailed, parseMindmapTextDetailed} from "@/lib/parse";
import {type LibraryState} from "@/lib/library";
import { pickerWindow } from "./storage";
import { ensureDirectoryPermission, ensureWritePermission, folderSyncSupport, getFileHandleInDir, writeToHandle } from "./cloudFile";
import type { CloudLastErrorKind } from "@/lib/cloud-status";
import type { StudioStrings } from "./strings";

/**
 * Cloud-link state (L6 slice 1, ADR/plain extraction — no behavior change):
 * the initial records load, the discover/saving/confirm/error status state,
 * and the record apply/remove/prune helpers, plus (slice 4) the save/open/
 * persist handlers and panel-open newer-check, which take studio state as
 * per-call args objects. The discover scan/import handlers stay in
 * mindmap-studio.tsx for a later slice (PR #352 owns that region).
 * and the record apply/remove/prune helpers, plus (slice 3) the discover
 * scan/import handlers, which take their studio state as a per-call args
 * object. The remaining persist/handlers (saveToCloud, openFromCloud, the
 * panel-open newer-check, purge flows) stay in mindmap-studio.tsx for a
 * later slice because they entangle session/serialize/ioFeedback state.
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
  syncMode?: "folder" | "oauth";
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
  const [syncFolder, setSyncFolder] = useState<CloudDirectoryHandleLike | null>(null);
  const folderSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const folderSyncInFlightRef = useRef(false);
  const folderSyncTrailingRef = useRef<SaveArgs | null>(null);

  useEffect(() => {
    let alive = true;
    listCloudLinks().then((rs) => {
      if (alive) setCloudRecords(Object.fromEntries(rs.map((r) => [r.entryId, r])));
    });
    void getSyncFolderHandle().then((h) => { if (alive && h) setSyncFolder(h); });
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
    if (rec?.backend === "folder") {
      await writeFolderRecord(rec, content, args);
      return;
    }
    if (args.syncMode === "folder") {
      if (folderSyncSupport()) { await chooseSyncFolderAndLink(args); return; }
      args.ioFeedback(args.t.folderSyncNoFsa, true);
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


  const writeFolderRecord = async (rec: FolderCloudLinkRecord, content: string, args: { t: StudioStrings; ioFeedback: (msg: string, err: boolean) => void; normalizeCloudText: (text: string) => string; silent?: boolean }): Promise<boolean> => {
    if (!(await ensureDirectoryPermission(rec.dirHandle))) {
      setCloudLastErrorKind("error");
      if (!args.silent) args.ioFeedback(args.t.folderSyncLost, true);
      return false;
    }
    let handle: CloudHandleLike;
    try { handle = await getFileHandleInDir(rec.dirHandle, rec.fileName, true); }
    catch { setCloudLastErrorKind("error"); if (!args.silent) args.ioFeedback(args.t.folderSyncLost, true); return false; }
    if (!(await ensureWritePermission(handle))) {
      setCloudLastErrorKind("error"); if (!args.silent) args.ioFeedback(args.t.folderSyncLost, true); return false;
    }
    let recreated = false;
    let existing = "";
    try { existing = await (await handle.getFile()).text(); } catch { recreated = true; }
    if (!existing.trim()) recreated = true;
    if (existing.trim()) {
      let normalized: string;
      try { normalized = args.normalizeCloudText(existing); }
      catch (err) { setCloudLastErrorKind("error"); if (!args.silent) args.ioFeedback(args.t.cloudInvalid.replace("{detail}", err instanceof Error ? err.message : String(err)), true); return false; }
      if (normalized === content) { await applyCloudRecord({ ...rec, content }); setCloudLastErrorKind(null); return true; }
      if (normalized !== rec.content) {
        const ok = await confirmOverwrite(rec.fileName);
        if (!ok) return false;
      }
    }
    try { await writeToHandle(handle, content); }
    catch (err) { cloudWriteError(err, rec.fileName, args); return false; }
    await applyCloudRecord({ ...rec, content });
    setCloudLastErrorKind(null);
    if (!args.silent && recreated) args.ioFeedback(args.t.folderSyncRecreated, false);
    return true;
  };

  const scheduleFolderSync = (args: SaveArgs) => {
    folderSyncTrailingRef.current = args;
    if (folderSyncTimerRef.current) clearTimeout(folderSyncTimerRef.current);
    folderSyncTimerRef.current = setTimeout(() => {
      folderSyncTimerRef.current = null;
      void (async () => {
        if (folderSyncInFlightRef.current) return;
        const cur = folderSyncTrailingRef.current; folderSyncTrailingRef.current = null;
        if (!cur) return;
        const rec = cur.cloudRecords[cur.entryId];
        if (rec?.backend !== "folder") return;
        const content = cur.serializeMap(cur.sessionMap);
        if (content === rec.content) return;
        folderSyncInFlightRef.current = true;
        try { await writeFolderRecord(rec, content, { t: cur.t, ioFeedback: cur.ioFeedback, normalizeCloudText: cur.normalizeCloudText, silent: true }); }
        finally {
          folderSyncInFlightRef.current = false;
          if (folderSyncTrailingRef.current) scheduleFolderSync(folderSyncTrailingRef.current);
        }
      })();
    }, FOLDER_SYNC_DEBOUNCE_MS);
  };

  const chooseSyncFolderAndLink = async (args: SaveArgs): Promise<boolean> => {
    const picker = pickerWindow().showDirectoryPicker;
    if (!picker || !folderSyncSupport()) return false;
    let dir: CloudDirectoryHandleLike;
    try { dir = await picker({ mode: "readwrite" }); } catch { return false; }
    if (!(await ensureDirectoryPermission(dir))) {
      setCloudLastErrorKind("error"); args.ioFeedback(args.t.folderSyncLost, true); return false;
    }
    await putSyncFolderHandle(dir);
    setSyncFolder(dir);
    const content = args.serializeMap(args.sessionMap);
    const existing = args.cloudRecords[args.entryId];
    const fileName = existing?.backend === "folder" ? existing.fileName : driveFileNameFor({ entryId: args.entryId, mapName: args.activeName, slugMapName: args.slugMapName });
    const rec: FolderCloudLinkRecord = { backend: "folder", entryId: args.entryId, fileName, content: existing?.backend === "folder" ? existing.content : "", dirHandle: dir };
    const ok = await writeFolderRecord(rec, content, args);
    if (ok) args.ioFeedback(args.t.savedToCloud, false);
    return ok;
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
    applyCloudRecord, removeCloudRecord, forgetCloudRecords,
    confirmOverwrite, cloudWriteError, driveFileNameFor, withCloudSaving,
    persistDriveMap, openFromCloud, saveToCloud, saveToCloudInner,
    scanCloudDiscover, importCloudDiscover,
    syncFolder, setSyncFolder, writeFolderRecord, scheduleFolderSync, chooseSyncFolderAndLink,
  };
}
