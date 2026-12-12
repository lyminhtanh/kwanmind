import type { MapState } from "../../lib/types.ts";
import { type LibraryState } from "../../lib/mindmap.ts";
import {libraryFromMap} from "../../lib/sample.ts";
import { purgeExpiredTrash } from "../../lib/library.ts";
import { normalizeLayoutMode } from "../../lib/layout-mode.ts";
import { deleteCloudLink, type CloudHandleLike } from "../../lib/cloud-link.ts";
import { localTodayISO } from "../../lib/due.ts";
import { THEME_STORAGE_KEY, type ThemeMode } from "../../lib/theme.ts";
import type { UiLang } from "./strings.ts";

export const STORAGE_KEY_V1 = "kwanmind.map.v1";
export const STORAGE_KEY = "kwanmind.maps.v2";
export const RAIL_KEY = "kwanmind.rail";
export const RAIL_WIDTH_KEY = "kwanmind.railWidth";

export function subscribeStored(): () => void {
  return () => undefined;
}

/** Client snapshot: today's local date; server snapshot null (no new Date() at prerender). */
export function getTodaySnapshot(): string {
  return localTodayISO();
}

export function getNullSnapshot(): null {
  return null;
}

let storedLibCache: { key: string; value: LibraryState | null } | undefined;

export function validMapState(value: unknown): value is MapState {
  const parsed = value as MapState;
  return (
    !!parsed &&
    Array.isArray(parsed.nodes) &&
    parsed.nodes.length > 0 &&
    Array.isArray(parsed.langs) &&
    parsed.langs.length > 0
  );
}

// Library storage: v2 holds every map; a lone v1 map migrates in memory
// and is replaced by v2 on the first save.
export function readStoredLibrary(): LibraryState | null {
  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY);
    const rawV1 = window.localStorage.getItem(STORAGE_KEY_V1);
    const key = `${rawV2 ?? ""}|${rawV1 ?? ""}`;
    if (storedLibCache && storedLibCache.key === key) return storedLibCache.value;
    let value: LibraryState | null = null;
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as LibraryState;
      if (
        parsed &&
        Array.isArray(parsed.entries) &&
        parsed.entries.length > 0 &&
        parsed.entries.every((e) => e && typeof e.id === "string" && validMapState(e.state))
      ) {
        const seenFolders = new Set<string>();
        const folders = (Array.isArray(parsed.folders) ? parsed.folders : []).filter(
          (f) =>
            f &&
            typeof f.id === "string" &&
            typeof f.name === "string" &&
            typeof f.seq === "number" &&
            !seenFolders.has(f.id) &&
            (seenFolders.add(f.id), true),
        );
        const folderIds = new Set(folders.map((f) => f.id));
        value = {
          entries: parsed.entries.map((e) => ({
            ...e,
            folderId: typeof e.folderId === "string" && folderIds.has(e.folderId) ? e.folderId : null,
            locked: e.locked === true,
            layout: normalizeLayoutMode(e.layout),
          })),
          activeId: parsed.entries.some((e) => e.id === parsed.activeId) ? parsed.activeId : parsed.entries[0].id,
          folders,
        };
      }
    }
    if (!value && rawV1) {
      const parsedMap = JSON.parse(rawV1) as MapState;
      if (validMapState(parsedMap)) value = libraryFromMap("migrated-v1", 0, parsedMap);
    }
    if (value) {
      const { lib: purgedLib, purgedIds } = purgeExpiredTrash(value, Date.now());
      if (purgedIds.length) {
        value = purgedLib;
        for (const pid of purgedIds) {
          try { window.localStorage.removeItem(`kwanmind.history.v1:${pid}`); } catch { /* ignore */ }
          void deleteCloudLink(pid);
        }
        try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); } catch { /* quota */ }
      }
    }
    storedLibCache = { key, value };
    return value;
  } catch {
    return null;
  }
}

export const UI_LANG_KEY = "kwanmind.uiLang";
export function readStoredUiLang(): UiLang {
  try {
    const saved = window.localStorage.getItem(UI_LANG_KEY);
    if (saved === "vi" || saved === "en") return saved;
  } catch {
    // Fall through to the browser language.
  }
  try {
    return navigator.language.toLowerCase().startsWith("vi") ? "vi" : "en";
  } catch {
    return "vi";
  }
}
export function getViSnapshot(): UiLang {
  return "vi";
}

export const EASY_KEY = "kwanmind.easyRead";
export const TEXT_SCALE_KEY = "kwanmind.textScale";
export const TEXT_SCALES = [100, 112, 125] as const;
export function readStoredEasy(): boolean {
  try {
    return window.localStorage.getItem(EASY_KEY) === "on";
  } catch {
    return false;
  }
}
export function getFalseSnapshot(): boolean {
  return false;
}
export function readStoredTextScale(): number {
  try {
    const v = Number(window.localStorage.getItem(TEXT_SCALE_KEY));
    return (TEXT_SCALES as readonly number[]).includes(v) ? v : 100;
  } catch {
    return 100;
  }
}
export function get100Snapshot(): number {
  return 100;
}

export type OpenPickerFn = (options: {
  types: { description: string; accept: Record<string, string[]> }[];
  multiple?: boolean;
}) => Promise<CloudHandleLike[]>;
export type SavePickerFn = (options: {
  suggestedName?: string;
  types: { description: string; accept: Record<string, string[]> }[];
}) => Promise<CloudHandleLike>;
export type DirectoryPickerFn = (options?: { mode?: "read" | "readwrite" }) => Promise<import("@/lib/cloud-link").CloudDirectoryHandleLike>;
export function pickerWindow(): { showOpenFilePicker?: OpenPickerFn; showSaveFilePicker?: SavePickerFn; showDirectoryPicker?: DirectoryPickerFn } {
  return window as unknown as {
    showOpenFilePicker?: OpenPickerFn;
    showSaveFilePicker?: SavePickerFn;
    showDirectoryPicker?: DirectoryPickerFn;
  };
}

export function readStoredRailWidth(): number | null {
  try {
    const value = Number(window.localStorage.getItem(RAIL_WIDTH_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

export function readStoredRail(): boolean | null {
  try {
    const value = window.localStorage.getItem(RAIL_KEY);
    return value === "open" ? true : value === "closed" ? false : null;
  } catch {
    return null;
  }
}

export function readStoredTheme(): ThemeMode | null {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
  } catch {
    return null;
  }
}
