"use client";

import { useEffect, useMemo, useState } from "react";
import {
  createCustomStyle,
  customStyleById,
  deleteCustomStyle,
  loadCanvasStyles,
  normalizeCanvasColors,
  normalizeHexColor,
  saveCanvasStyles,
  selectCanvasStyle,
  selectedGalleryStyle,
  selectedStyleSheet,
  uniqueStyleName,
  updateCustomStyle,
  type CanvasStyleColors,
  type CanvasStylesState,
} from "@/lib/canvas-styles";
import { galleryStyleById } from "@/lib/style-gallery";
import { styleSheetById } from "@/lib/style-sheet";
import { STAGE_EXPORT_PALETTES } from "@/lib/export-image";
import type { UiLang } from "./strings";

export type StageStyle = "mono" | "sky" | "warm" | "night";

const CANVAS_VARS: [string, Exclude<keyof CanvasStyleColors, "hullLine" | "hullFill">][] = [
  ["--stage-bg", "bg"],
  ["--node-bg", "nodeBg"],
  ["--node-text", "nodeText"],
  ["--edge", "line"],
  ["--root", "root"],
  ["--progress", "progress"],
];

type StyleEditorDraft = {
  mode: "create" | "edit";
  id?: string;
  name: string;
  colors: Record<keyof Omit<CanvasStyleColors, "hullLine" | "hullFill">, string>;
  seed: CanvasStyleColors;
};



export function useCanvasStyles(args: {
  canvasDefaultName: string;
  canvasDeleteConfirm: string;
  ui: UiLang;
  view: "map" | "outline";
}) {
  const { canvasDefaultName, canvasDeleteConfirm, ui, view } = args;
  const [canvasStylesState, setCanvasStylesState] = useState<CanvasStylesState>(() =>
    loadCanvasStyles(),
  );
  const [stageStyle, setStageStyle] = useState<string>(() => canvasStylesState.selected);
  const [styleEditor, setStyleEditor] = useState<StyleEditorDraft | null>(null);
  const activeCustom = stageStyle.startsWith("custom:")
    ? customStyleById(canvasStylesState, stageStyle.slice("custom:".length))
    : null;
  const activeGallery = stageStyle.startsWith("gallery:")
    ? galleryStyleById(stageStyle.slice("gallery:".length))
    : selectedGalleryStyle(canvasStylesState);
  const activeSheet = stageStyle.startsWith("sheet:")
    ? styleSheetById(stageStyle.slice("sheet:".length))
    : selectedStyleSheet(canvasStylesState);
  const activeRuntime = useMemo(
    () => activeCustom ?? activeGallery ?? (activeSheet ? { colors: activeSheet.colors } : null),
    [activeCustom, activeGallery, activeSheet],
  );
  const chooseStageStyle = (selected: string) => {
    setStageStyle(selected);
    setCanvasStylesState((prev) => {
      const next = selectCanvasStyle(prev, selected);
      saveCanvasStyles(next);
      return next;
    });
  };
  const currentPaletteColors = (): CanvasStyleColors => {
    if (activeRuntime) return { ...activeRuntime.colors };
    if (stageStyle !== "mono") {
      return { ...STAGE_EXPORT_PALETTES[stageStyle as Exclude<StageStyle, "mono">] };
    }
    const cs = getComputedStyle(document.documentElement);
    const pick = (name: string, fallback: string) =>
      normalizeHexColor(cs.getPropertyValue(name).trim()) ?? fallback;
    return {
      bg: pick("--surface", "#ffffff"),
      nodeBg: pick("--bg", "#ffffff"),
      nodeText: pick("--ink", "#17324d"),
      line: pick("--muted", "#4a90d9"),
      root: pick("--accent", "#07594a"),
      progress: pick("--accent", "#07594a"),
    };
  };
  const openStyleEditorCreate = () => {
    const seed = currentPaletteColors();
    setStyleEditor({
      mode: "create",
      name: uniqueStyleName(canvasStylesState, canvasDefaultName),
      colors: { ...seed },
      seed,
    });
  };
  const openStyleEditorFromSheet = (sheetId: string) => {
    const sheet = styleSheetById(sheetId);
    if (!sheet) return;
    const seed = { ...sheet.colors };
    setStyleEditor({
      mode: "create",
      name: uniqueStyleName(canvasStylesState, ui === "vi" ? sheet.nameVi : sheet.nameEn),
      colors: { ...seed },
      seed,
    });
  };
  const openStyleEditorEdit = (style: (typeof canvasStylesState.styles)[number]) => {
    setStyleEditor({
      mode: "edit",
      id: style.id,
      name: style.name,
      colors: { ...style.colors },
      seed: { ...style.colors },
    });
  };
  const closeStyleEditor = () => setStyleEditor(null);
  const saveStyleEditor = () => {
    if (!styleEditor) return;
    const colors = normalizeCanvasColors(styleEditor.colors);
    if (!colors) return;
    if (styleEditor.mode === "create") {
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const next = createCustomStyle(canvasStylesState, styleEditor.name, colors, id);
      if (!next) return;
      setCanvasStylesState(next);
      saveCanvasStyles(next);
      setStageStyle(next.selected);
    } else if (styleEditor.id) {
      const next = updateCustomStyle(
        canvasStylesState,
        styleEditor.id,
        styleEditor.name,
        colors,
      );
      if (!next) return;
      setCanvasStylesState(next);
      saveCanvasStyles(next);
    }
    setStyleEditor(null);
  };
  const deleteStyleFromEditor = () => {
    if (!styleEditor || styleEditor.mode !== "edit" || !styleEditor.id) return;
    if (
      !window.confirm(
        canvasDeleteConfirm.replace("{name}", styleEditor.name),
      )
    )
      return;
    const next = deleteCustomStyle(canvasStylesState, styleEditor.id);
    setCanvasStylesState(next);
    saveCanvasStyles(next);
    if (stageStyle === `custom:${styleEditor.id}`) setStageStyle(next.selected);
    setStyleEditor(null);
  };
  useEffect(() => {
    const el = document.querySelector("[data-km-stage]") as HTMLElement | null;
    if (!el) return;
    const apply = (colors: CanvasStyleColors) => {
      for (const [varName, key] of CANVAS_VARS) el.style.setProperty(varName, colors[key]);
      el.style.setProperty("--hull-line", colors.hullLine ?? colors.line);
      el.style.setProperty("--hull-fill", colors.hullFill ?? colors.line);
    };
    if (styleEditor) {
      const merged = { ...styleEditor.seed };
      let any = false;
      for (const [, key] of CANVAS_VARS) {
        const norm = normalizeHexColor(styleEditor.colors[key]);
        if (norm) {
          merged[key] = norm;
          any = true;
        }
      }
      if (any) apply(merged);
      else for (const [varName] of CANVAS_VARS) el.style.removeProperty(varName);
    } else if (activeRuntime) {
      apply(activeRuntime.colors);
    } else {
      for (const [varName] of CANVAS_VARS) el.style.removeProperty(varName);
    }
  }, [styleEditor, activeRuntime, view]);
  return {
    canvasStylesState, setCanvasStylesState, stageStyle, setStageStyle,
    styleEditor, setStyleEditor, activeCustom, activeGallery, activeSheet, activeRuntime,
    chooseStageStyle, currentPaletteColors, openStyleEditorCreate, openStyleEditorFromSheet,
    openStyleEditorEdit, closeStyleEditor, saveStyleEditor, deleteStyleFromEditor,
  };
}
