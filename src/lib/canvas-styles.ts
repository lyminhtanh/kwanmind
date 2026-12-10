// User-created canvas styles (PO-ST): runtime palette data stored on this
// device only, never in the File bản đồ. Pure helpers + localStorage adapter
// so the same rules run in unit tests without a browser.

import { galleryStyleById, isGalleryStyleId } from "./style-gallery.ts";
import { isStyleSheetId, styleSheetById, type StyleSheet } from "./style-sheet.ts";

export interface CanvasStyleColors {
  bg: string;
  nodeBg: string;
  nodeText: string;
  line: string;
  root: string;
  progress: string;
  /** Branch-hull pair (ADR 0036). Optional for styles saved before
   *  hulls existed: absent → exports fall back to `line`. */
  hullLine?: string;
  hullFill?: string;
}

export interface CustomCanvasStyle {
  id: string;
  name: string;
  colors: CanvasStyleColors;
}

export interface CanvasStylesState {
  v: 1;
  selected: string;
  styles: CustomCanvasStyle[];
}

export const CANVAS_STYLES_KEY = "kwanmind.canvasStyles.v1";
export const MAX_CUSTOM_STYLES = 20;
export const BUILTIN_STAGE_STYLES = ["mono", "sky", "warm", "night"] as const;
export type BuiltinStageStyle = (typeof BUILTIN_STAGE_STYLES)[number];

const COLOR_KEYS: (keyof CanvasStyleColors)[] = [
  "bg",
  "nodeBg",
  "nodeText",
  "line",
  "root",
  "progress",
];

export function defaultCanvasStylesState(): CanvasStylesState {
  return { v: 1, selected: "mono", styles: [] };
}

/** Normalize #RGB/#RRGGBB to lowercase #rrggbb; null when invalid. */
export function normalizeHexColor(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  const short = /^#([0-9a-fA-F]{3})$/.exec(v);
  if (short) {
    const [r, g, b] = short[1];
    return `#${r}${r}${g}${g}${b}${b}`.toLowerCase();
  }
  return /^#[0-9a-fA-F]{6}$/.test(v) ? v.toLowerCase() : null;
}

export function normalizeCanvasColors(
  value: unknown,
): CanvasStyleColors | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const out = {} as CanvasStyleColors;
  for (const key of COLOR_KEYS) {
    const hex = normalizeHexColor(raw[key]);
    if (!hex) return null;
    out[key] = hex;
  }
  // Hull pair is optional (pre-ADR-0036 styles): keep it only when both
  // fields are present and valid, never drop the whole style over it.
  const hullLine = normalizeHexColor(raw.hullLine);
  const hullFill = normalizeHexColor(raw.hullFill);
  if (hullLine && hullFill) {
    out.hullLine = hullLine;
    out.hullFill = hullFill;
  }
  return out;
}

function isBuiltinSelected(selected: unknown): selected is BuiltinStageStyle {
  return (
    typeof selected === "string" &&
    (BUILTIN_STAGE_STYLES as readonly string[]).includes(selected)
  );
}

/** Minimum WCAG contrast for readable node text (ADR 0042, raised from 4.5). */
export const MIN_TEXT_CONTRAST = 7;

/** True when both guarded text pairs (nodeText on nodeBg/bg) reach the gate. */
export function palettePassesContrast(colors: CanvasStyleColors): boolean {
  const r = paletteContrast(colors);
  return Math.min(r.nodeOnNode, r.nodeOnStage) >= MIN_TEXT_CONTRAST;
}

export function parseCanvasStyles(raw: string | null): CanvasStylesState {
  const fallback = defaultCanvasStylesState();
  if (!raw) return fallback;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return fallback;
  }
  if (!parsed || typeof parsed !== "object") return fallback;
  const obj = parsed as Record<string, unknown>;
  if (obj.v !== 1 || !Array.isArray(obj.styles)) return fallback;
  const styles: CustomCanvasStyle[] = [];
  for (const entry of obj.styles) {
    if (!entry || typeof entry !== "object") continue;
    const e = entry as Record<string, unknown>;
    if (typeof e.id !== "string" || !e.id) continue;
    const colors = normalizeCanvasColors(e.colors);
    if (!colors) continue;
    // ADR 0042: stored styles below the 7:1 gate are dropped, never applied.
    if (!palettePassesContrast(colors)) continue;
    const name =
      typeof e.name === "string" && e.name.trim() ? e.name.trim() : "Phong cách mới";
    styles.push({ id: e.id, name, colors });
    if (styles.length >= MAX_CUSTOM_STYLES) break;
  }
  let selected = "mono";
  if (isBuiltinSelected(obj.selected)) selected = obj.selected;
  else if (
    typeof obj.selected === "string" &&
    obj.selected.startsWith("gallery:") &&
    isGalleryStyleId(obj.selected.slice("gallery:".length))
  ) {
    selected = obj.selected;
  } else if (
    typeof obj.selected === "string" &&
    obj.selected.startsWith("sheet:") &&
    isStyleSheetId(obj.selected.slice("sheet:".length))
  ) {
    selected = obj.selected;
  } else if (
    typeof obj.selected === "string" &&
    obj.selected.startsWith("custom:") &&
    styles.some((s) => `custom:${s.id}` === obj.selected)
  ) {
    selected = obj.selected;
  }
  return { v: 1, selected, styles: styles.slice(0, MAX_CUSTOM_STYLES) };
}

export function loadCanvasStyles(): CanvasStylesState {
  try {
    if (typeof window === "undefined") return defaultCanvasStylesState();
    return parseCanvasStyles(window.localStorage.getItem(CANVAS_STYLES_KEY));
  } catch {
    return defaultCanvasStylesState();
  }
}

export function saveCanvasStyles(state: CanvasStylesState): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(CANVAS_STYLES_KEY, JSON.stringify(state));
  } catch {
    // Storage full/blocked: keep the in-memory state only.
  }
}

export function customStyleById(
  state: CanvasStylesState,
  id: string,
): CustomCanvasStyle | null {
  return state.styles.find((s) => s.id === id) ?? null;
}

export function selectedCustomStyle(
  state: CanvasStylesState,
): CustomCanvasStyle | null {
  if (!state.selected.startsWith("custom:")) return null;
  return customStyleById(state, state.selected.slice("custom:".length));
}

/** Shipped gallery style selected on this device (ADR 0039), if any. */
export function selectedGalleryStyle(state: CanvasStylesState) {
  if (!state.selected.startsWith("gallery:")) return null;
  return galleryStyleById(state.selected.slice("gallery:".length));
}

/** Shipped style sheet selected on this device (ADR 0069), if any. */
export function selectedStyleSheet(state: CanvasStylesState): StyleSheet | null {
  if (!state.selected.startsWith("sheet:")) return null;
  return styleSheetById(state.selected.slice("sheet:".length));
}

export function uniqueStyleName(
  state: CanvasStylesState,
  base: string,
  excludeId?: string,
): string {
  const wanted = base.trim() || "Phong cách mới";
  const taken = new Set(
    state.styles.filter((s) => s.id !== excludeId).map((s) => s.name),
  );
  if (!taken.has(wanted)) return wanted;
  for (let n = 2; ; n++) {
    const candidate = `${wanted} ${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

/** Create a custom style; null at the cap or on invalid colors. Selects it. */
export function createCustomStyle(
  state: CanvasStylesState,
  name: string,
  colors: CanvasStyleColors,
  id: string,
): CanvasStylesState | null {
  if (state.styles.length >= MAX_CUSTOM_STYLES) return null;
  const normalized = normalizeCanvasColors(colors);
  if (!normalized) return null;
  if (!palettePassesContrast(normalized)) return null;
  const style: CustomCanvasStyle = {
    id,
    name: uniqueStyleName(state, name),
    colors: normalized,
  };
  return {
    v: 1,
    selected: `custom:${id}`,
    styles: [...state.styles, style],
  };
}

/** Update an existing custom style's name/colors; selection unchanged. */
export function updateCustomStyle(
  state: CanvasStylesState,
  id: string,
  name: string,
  colors: CanvasStyleColors,
): CanvasStylesState | null {
  const normalized = normalizeCanvasColors(colors);
  if (!normalized) return null;
  if (!palettePassesContrast(normalized)) return null;
  if (!customStyleById(state, id)) return null;
  return {
    ...state,
    styles: state.styles.map((s) =>
      s.id === id
        ? { ...s, name: uniqueStyleName(state, name, id), colors: normalized }
        : s,
    ),
  };
}

/** Delete a style; deleting the selected one falls back to Mono. */
export function deleteCustomStyle(
  state: CanvasStylesState,
  id: string,
): CanvasStylesState {
  const styles = state.styles.filter((s) => s.id !== id);
  return {
    v: 1,
    styles,
    selected: state.selected === `custom:${id}` ? "mono" : state.selected,
  };
}

export function selectCanvasStyle(
  state: CanvasStylesState,
  selected: string,
): CanvasStylesState {
  if (isBuiltinSelected(selected)) return { ...state, selected };
  if (
    selected.startsWith("gallery:") &&
    isGalleryStyleId(selected.slice("gallery:".length))
  ) {
    return { ...state, selected };
  }
  if (
    selected.startsWith("sheet:") &&
    isStyleSheetId(selected.slice("sheet:".length))
  ) {
    return { ...state, selected };
  }
  if (
    selected.startsWith("custom:") &&
    customStyleById(state, selected.slice("custom:".length))
  ) {
    return { ...state, selected };
  }
  return state;
}

function luminance(hex: string): number {
  const rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

/** WCAG contrast ratio between two #rrggbb colors (1..21). */
export function contrastRatio(a: string, b: string): number {
  const na = normalizeHexColor(a);
  const nb = normalizeHexColor(b);
  if (!na || !nb) return 1;
  const [hi, lo] = [luminance(na), luminance(nb)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** The two guarded pairs for a custom style (PO-ST6). */
export function paletteContrast(colors: CanvasStyleColors): {
  nodeOnNode: number;
  nodeOnStage: number;
} {
  return {
    nodeOnNode: contrastRatio(colors.nodeText, colors.nodeBg),
    nodeOnStage: contrastRatio(colors.nodeText, colors.bg),
  };
}
