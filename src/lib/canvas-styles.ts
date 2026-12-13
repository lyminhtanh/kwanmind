// Canvas stylesheet state (ADR 0102, count amended by ADR 0107 to 16): the device stores exactly one of the
// built-in presets. Legacy custom/gallery/sheet selections are migrated
// once by builtin-stylesheets.ts and never written back. Pure helpers +
// localStorage adapter so the same rules run in unit tests without a browser.

import {
  migrateCanvasStylesSelection,
  BUILTIN_STYLESHEET_IDS,
} from "./builtin-stylesheets.ts";
export { BUILTIN_STYLESHEET_IDS as BUILTIN_STAGE_STYLES } from "./builtin-stylesheets.ts";

export interface CanvasStyleColors {
  bg: string;
  nodeBg: string;
  nodeText: string;
  line: string;
  root: string;
  progress: string;
  hullLine?: string;
  hullFill?: string;
  /** ADR 0118: optional per-preset subtitle colour; absent = nodeText at 0.7 opacity (legacy). */
  subColor?: string;
  /** ADR 0118: optional per-preset selection colour; absent = global --focus. */
  selectionColor?: string;
  /** ADR 0118: minimal selection ring params for future presets (e.g. Steamboat double ring). */
  selectionRing?: { width?: number; glow?: boolean; glowColor?: string; doubleRing?: boolean; outerColor?: string };
}

export interface CanvasStylesState {
  v: 1;
  selected: string;
  styles: [];
}

export const CANVAS_STYLES_KEY = "kwanmind.canvasStyles.v1";
export const CANVAS_STYLES_NOTICED_KEY = "kwanmind.canvasStyles0102Noticed";

const COLOR_KEYS: (keyof CanvasStyleColors)[] = [
  "bg", "nodeBg", "nodeText", "line", "root", "progress",
];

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
  const sub = normalizeHexColor(raw.subColor);
  if (sub) out.subColor = sub;
  const sel = normalizeHexColor(raw.selectionColor);
  if (sel) out.selectionColor = sel;
  const ring = raw.selectionRing as { width?: unknown; glow?: unknown; glowColor?: unknown; doubleRing?: unknown; outerColor?: unknown } | undefined;
  if (ring && typeof ring === "object") {
    const r: NonNullable<CanvasStyleColors["selectionRing"]> = {};
    const oc = typeof ring.outerColor === "string" ? normalizeHexColor(ring.outerColor) : undefined;
    if (oc) r.outerColor = oc;
    if (typeof ring.width === "number" && Number.isFinite(ring.width) && ring.width > 0) r.width = ring.width;
    if (typeof ring.glow === "boolean") r.glow = ring.glow;
    const gc = typeof ring.glowColor === "string" ? normalizeHexColor(ring.glowColor) : undefined;
    if (gc) r.glowColor = gc;
    if (typeof ring.doubleRing === "boolean") r.doubleRing = ring.doubleRing;
    if (Object.keys(r).length) out.selectionRing = r;
  }
  return out;
}

export function defaultCanvasStylesState(): CanvasStylesState {
  return { v: 1, selected: "bright-white", styles: [] };
}

/** Minimum WCAG contrast for readable node text (ADR 0042, raised from 4.5). */
export const MIN_TEXT_CONTRAST = 7;

export interface ParsedCanvasStyles {
  state: CanvasStylesState;
  /** Name of a dropped legacy custom/gallery/sheet style, if any (notice once). */
  legacyOldName: string | null;
}

export function parseCanvasStylesWithMigration(
  raw: string | null,
  themeRaw?: string | null,
  prefersDark = false,
): ParsedCanvasStyles {
  const fallback = defaultCanvasStylesState();
  if (!raw) {
    // Q1: a stored ThemeMode "contrast" maps to the high-contrast preset
    // (and the theme itself to dark, handled in theme.ts/useUiPrefs).
    if (themeRaw === "contrast") return { state: { v: 1, selected: "high-contrast", styles: [] }, legacyOldName: null };
    // First run (nothing stored): default preset tone-matches the effective
    // theme (stored explicit theme wins, else OS prefers-color-scheme).
    const mig = migrateCanvasStylesSelection(null, [], { prefersDark, storedTheme: themeRaw });
    return { state: selectCanvasStyle(fallback, mig.selected), legacyOldName: null };
  }
  let parsed: unknown;
  try { parsed = JSON.parse(raw); } catch { return { state: fallback, legacyOldName: null }; }
  if (!parsed || typeof parsed !== "object") return { state: fallback, legacyOldName: null };
  const obj = parsed as Record<string, unknown>;
  // Keep valid legacy customs ONLY as migration input (bg + name); they are
  // never carried into the new state.
  const customs: { id: string; name: string; colors: CanvasStyleColors }[] = [];
  if (Array.isArray(obj.styles)) {
    for (const entry of obj.styles) {
      if (!entry || typeof entry !== "object") continue;
      const e = entry as Record<string, unknown>;
      if (typeof e.id !== "string" || !e.id) continue;
      const colors = normalizeCanvasColors(e.colors);
      if (!colors) continue;
      if (!palettePassesContrast(colors)) continue;
      const name = typeof e.name === "string" && e.name.trim() ? e.name.trim() : "Phong cách mới";
      customs.push({ id: e.id, name, colors });
    }
  }
  const mig = migrateCanvasStylesSelection(obj.selected, customs);
  // Q1: stored contrast theme wins over a merely-stage legacy selection,
  // but an explicit legacy custom/gallery/sheet downgrade still notices.
  const selected = themeRaw === "contrast" && !mig.legacyDowngrade ? "high-contrast" : mig.selected;
  return { state: { v: 1, selected, styles: [] }, legacyOldName: mig.legacyDowngrade ? mig.oldName : null };
}

export function parseCanvasStyles(raw: string | null): CanvasStylesState {
  return parseCanvasStylesWithMigration(raw).state;
}

export function loadCanvasStyles(): ParsedCanvasStyles {
  try {
    if (typeof window === "undefined") return { state: defaultCanvasStylesState(), legacyOldName: null };
    return parseCanvasStylesWithMigration(
      window.localStorage.getItem(CANVAS_STYLES_KEY),
      window.localStorage.getItem("kwanmind.theme"),
      window.matchMedia("(prefers-color-scheme: dark)").matches,
    );
  } catch {
    return { state: defaultCanvasStylesState(), legacyOldName: null };
  }
}

export function saveCanvasStyles(state: CanvasStylesState): void {
  try {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(CANVAS_STYLES_KEY, JSON.stringify({ v: 1, selected: state.selected, styles: [] }));
  } catch {}
}

export function selectCanvasStyle(state: CanvasStylesState, selected: string): CanvasStylesState {
  return BUILTIN_STYLESHEET_IDS.includes(selected) ? { v: 1, selected, styles: [] } : state;
}

/** True when both guarded text pairs reach the 7:1 gate. */
export function palettePassesContrast(colors: CanvasStyleColors): boolean {
  const r = paletteContrast(colors);
  return Math.min(r.nodeOnNode, r.nodeOnStage) >= MIN_TEXT_CONTRAST;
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
