"use client";

import { useEffect, useState } from "react";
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

const CANVAS_VARS: [string, Exclude<keyof CanvasStyleColors, "hullLine" | "hullFill">][] = [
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

/** ADR 0102: exactly 10 built-in presets; no custom editor any more. */
export function useCanvasStyles(args: { ui: UiLang; view: "map" | "outline" }) {
  const { view } = args;
  // Window-agnostic initial state (SSR-safe): localStorage is read only in
  // the mount effect below, so hydration never sees a different first render.
  const [loaded] = useState(() => {
    return { state: { v: 1 as const, selected: "bright-white", styles: [] as [] } };
  });
  const [canvasStylesState, setCanvasStylesState] = useState<CanvasStylesState>(loaded.state);
  const [presetId, setPresetId] = useState<string>(loaded.state.selected);
  const [migrationNotice, setMigrationNotice] = useState<StylesheetMigrationNotice | null>(null);

  // On mount (client only — the SSR snapshot cannot read localStorage):
  // re-load, persist the migrated selection once (drops legacy customs
  // from storage, ADR 0102 §3) and show the one-time migration notice.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect -- one-time client-only load of persisted styles after mount (SSR-safe snapshot above) */
    const { state, legacyOldName } = loadCanvasStyles();
    setCanvasStylesState(state);
    setPresetId(state.selected);
    saveCanvasStyles(state);
    if (legacyOldName && !alreadyNoticed()) {
      markNoticed();
      setMigrationNotice({ oldName: legacyOldName, presetId: state.selected });
    }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const activePreset: BuiltinStylesheet =
    builtinStylesheetById(presetId) ?? builtinStylesheetById(loaded.state.selected)!;
  const activeRuntime = { colors: activePreset.colors };
  /** StyleSheet-shaped view for branch painting (empty branchColors = solid). */
  const activeSheet: StyleSheet = {
    id: activePreset.id,
    nameVi: activePreset.nameVi,
    nameEn: activePreset.nameEn,
    mode: activePreset.mode,
    colors: activePreset.colors,
    branchColors: activePreset.branchColors,
  };

  const choosePreset = (id: string) => {
    if (!builtinStylesheetById(id)) return;
    setPresetId(id);
    setCanvasStylesState((prev) => {
      const next = selectCanvasStyle(prev, id);
      saveCanvasStyles(next);
      return next;
    });
  };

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
    setPresetId,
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
