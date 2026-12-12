"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  CANVAS_STYLES_NOTICED_KEY,
  loadCanvasStyles,
  saveCanvasStyles,
  selectCanvasStyle,
  type CanvasStyleColors,
  type CanvasStylesState,
} from "@/lib/canvas-styles";
import { builtinStylesheetById, type BuiltinStylesheet } from "@/lib/builtin-stylesheets";
import type { StyleSheet } from "@/lib/style-sheet";
import type { UiLang } from "./strings";
import { applyChromeForPreset } from "@/lib/theme";

const CANVAS_VARS: [string, Exclude<keyof CanvasStyleColors, "hullLine" | "hullFill" | "subColor" | "selectionColor" | "selectionRing">][] = [
  ["--stage-bg", "bg"],
  ["--node-bg", "nodeBg"],
  ["--node-text", "nodeText"],
  ["--edge", "line"],
  ["--root", "root"],
  ["--progress", "progress"],
];

export interface StylesheetMigrationNotice {
  oldName: string;
  presetId: string;
}

function alreadyNoticed(): boolean {
  try {
    return window.localStorage.getItem(CANVAS_STYLES_NOTICED_KEY) === "1";
  } catch {
    return false;
  }
}
function markNoticed(): void {
  try {
    window.localStorage.setItem(CANVAS_STYLES_NOTICED_KEY, "1");
  } catch {
    // Preference only.
  }
}

/** ADR 0102+0107: built-in presets only (16 since 0107); no custom editor any more. */
export function useCanvasStyles(args: { ui: UiLang; view: "map" | "outline" }) {
  const { view } = args;
  // Stored preset via useSyncExternalStore (same pattern as theme/lang in
  // useUiPrefs): getSnapshot runs only on the client after hydration, so
  // reading localStorage + matchMedia here never breaks SSR/prerender, and
  // the first post-hydration render already carries the stored (or, on
  // first run, OS-tone-matched) preset instead of flashing the default.
  const storedPresetId = useSyncExternalStore(
    () => () => undefined,
    () => loadCanvasStyles().state.selected,
    () => "bright-white",
  );
  const [presetOverride, setPresetOverride] = useState<string | null>(null);
  const presetId = presetOverride ?? storedPresetId;
  const canvasStylesState: CanvasStylesState = { v: 1, selected: presetId, styles: [] };
  const [migrationNotice, setMigrationNotice] = useState<StylesheetMigrationNotice | null>(null);

  // Persist the migrated/first-run selection once on mount (client only) so
  // it becomes the stored choice: afterwards an OS colour flip no longer
  // rewrites it, and legacy customs are dropped from storage (ADR 0102 §3).
  useEffect(() => {
    const { state, legacyOldName } = loadCanvasStyles();
    saveCanvasStyles(state);
    if (legacyOldName && !alreadyNoticed()) {
      markNoticed();
      /* eslint-disable react-hooks/set-state-in-effect -- one-time migration notice after client-only load */
      setMigrationNotice({ oldName: legacyOldName, presetId: state.selected });
      /* eslint-enable react-hooks/set-state-in-effect */
    }
  }, []);

  const activePreset: BuiltinStylesheet =
    builtinStylesheetById(presetId) ?? builtinStylesheetById("bright-white")!;
  const activeRuntime = { colors: activePreset.colors };
  /** StyleSheet-shaped view for branch painting (empty branchColors = solid). */
  const activeSheet: StyleSheet = {
    id: activePreset.id,
    nameVi: activePreset.nameVi,
    nameEn: activePreset.nameEn,
    mode: activePreset.mode,
    colors: activePreset.colors,
    branchColors: activePreset.branchColors,
    specExact: activePreset.branchStyle?.specExact,
  };

  const choosePreset = (id: string) => {
    if (!builtinStylesheetById(id)) return;
    setPresetOverride(id);
    saveCanvasStyles(selectCanvasStyle(canvasStylesState, id));
  };

  // ADR 0106: while Theme is auto/unstated the chrome follows this preset's
  // tone immediately; an explicit Theme ignores it. Never writes Theme storage.
  useEffect(() => {
    applyChromeForPreset(activePreset.tone);
  }, [activePreset.tone]);

  useEffect(() => {
    const el = document.querySelector("[data-km-stage]") as HTMLElement | null;
    if (!el) return;
    const c = activePreset.colors;
    for (const [varName, key] of CANVAS_VARS) el.style.setProperty(varName, c[key]);
    el.style.setProperty("--hull-line", c.hullLine ?? c.line);
    el.style.setProperty("--hull-fill", c.hullFill ?? c.line);
  }, [activePreset, view]);

  return {
    canvasStylesState,
    presetId,
    setPresetId: setPresetOverride,
    activePreset,
    activeSheet,
    activeRuntime,
    choosePreset,
    migrationNotice,
    dismissMigrationNotice: () => {
      markNoticed();
      setMigrationNotice(null);
    },
  };
}
