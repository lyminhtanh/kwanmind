// Theme module: single owner of the storage key, the pre-paint init
// script, and applying a theme to the document. The decision part
// (effectiveDataset / isDarkTheme) is pure and unit-tested; applyTheme
// is the small DOM adapter the studio calls on change.

export type ThemeMode = "auto" | "light" | "dark";
export type EffectiveTheme = "light" | "dark";

/** ADR 0102 Q1: the old fourth mode "contrast" is gone from Theme. A stored
 *  "contrast" normalizes to "dark" here; the canvas side maps to the
 *  high-contrast built-in preset (see builtin-stylesheets.ts). */
export function normalizeThemeMode(raw: unknown): ThemeMode {
  if (raw === "contrast") return "dark"; // Q1 mapping (see above)
  return raw === "light" || raw === "dark" ? raw : "auto";
}
export function themeWasContrast(raw: unknown): boolean {
  return raw === "contrast";
}

export const THEME_STORAGE_KEY = "kwanmind.theme";

/** Value for `data-theme`. Null means follow prefers-color-scheme (auto). */
export function effectiveDataset(mode: ThemeMode | null): EffectiveTheme | null {
  return mode === "light" || mode === "dark" ? mode : null;
}

/** Whether the page counts as dark (drives the theme-color metas). */
export function isDarkTheme(mode: ThemeMode | null, prefersDark: boolean): boolean {
  return mode === "dark" || ((mode ?? "auto") === "auto" && prefersDark);
}

export type ChromeDrive = "theme" | "preset" | "system";
export interface ChromeResolution { effective: EffectiveTheme; drivenBy: ChromeDrive }

/**
 * ADR 0106 matrix (pure): explicit Theme wins regardless of preset; auto /
 * unstated follows the selected preset's tone when a preset is known and
 * ignores the OS; with no preset known yet (first paint / first run before
 * the default preset resolves) auto falls back to the OS preference.
 */
export function resolveChromeTheme(
  mode: ThemeMode | null,
  presetTone: EffectiveTheme | null,
  prefersDark: boolean,
): ChromeResolution {
  if (mode === "light" || mode === "dark") return { effective: mode, drivenBy: "theme" };
  if (presetTone === "light" || presetTone === "dark") return { effective: presetTone, drivenBy: "preset" };
  return { effective: prefersDark ? "dark" : "light", drivenBy: "system" };
}

/** ADR 0106 hint case: explicit Theme whose side differs from the preset. */
export function presetChromeMismatch(mode: ThemeMode | null, presetTone: EffectiveTheme | null): boolean {
  return (mode === "light" || mode === "dark") && presetTone !== null && presetTone !== mode;
}

/** The concrete theme in effect (legacy OS-only view, kept for first-run preset choice): an explicit choice wins; auto follows the OS. */
export function resolveEffectiveTheme(mode: ThemeMode | null, prefersDark: boolean): EffectiveTheme {
  if (mode === "light" || mode === "dark") return mode;
  return prefersDark ? "dark" : "light";
}

/** Update the theme-color metas for a mode + OS preference (no reload). */
export function syncThemeColorMeta(mode: ThemeMode | null, prefersDark: boolean, presetTone: EffectiveTheme | null = null): void {
  const dark = resolveChromeTheme(mode, presetTone, prefersDark).effective === "dark";
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    m.setAttribute("content", dark ? "#0a0a0a" : "#ffffff");
  });
  document.querySelectorAll('meta[name="apple-mobile-web-app-status-bar-style"]').forEach((m) => {
    m.setAttribute("content", dark ? "black-translucent" : "default");
  });
}

const systemThemeListeners = new Set<(prefersDark: boolean) => void>();
let currentThemeMode: ThemeMode = "auto";
let currentPresetTone: EffectiveTheme | null = null;
let systemListenerInstalled = false;

/**
 * Live-follow the OS colour scheme: while the mode is auto, an OS flip
 * re-syncs the theme-color metas immediately; a fixed theme is untouched.
 * Subscribers are notified either way so labels can re-render. The
 * listener is installed once (on first watch/apply) and never removed.
 */
function ensureSystemThemeListener(): void {
  if (systemListenerInstalled || typeof window === "undefined") return;
  systemListenerInstalled = true;
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onChange = (event: MediaQueryListEvent) => {
    // ADR 0106: while preset-driven (auto + preset tone) an OS flip must NOT
    // move the chrome; meta re-syncs to the preset side (a no-op visually).
    if (currentThemeMode === "auto") syncThemeColorMeta(currentThemeMode, event.matches, currentPresetTone);
    systemThemeListeners.forEach((listener) => listener(event.matches));
  };
  if (typeof mq.addEventListener === "function") mq.addEventListener("change", onChange);
  else if (typeof mq.addListener === "function") mq.addListener(onChange);
}

/** Subscribe to OS colour-scheme changes; returns an unsubscribe function. */
export function watchSystemTheme(onChange: (prefersDark: boolean) => void): () => void {
  systemThemeListeners.add(onChange);
  ensureSystemThemeListener();
  return () => {
    systemThemeListeners.delete(onChange);
  };
}

/**
 * Runs before first paint so the saved theme never flashes.
 * ADR 0118: the preset tone lists are generated from BUILTIN_STYLESHEETS
 * (builtin-stylesheets.ts passes them in) — never hand-list preset ids here,
 * or a newly added preset silently falls back to the OS tone.
 */
export function buildThemeInitScript(darkIds: readonly string[], lightIds: readonly string[]): string {
  const dark = JSON.stringify([...darkIds]);
  const light = JSON.stringify([...lightIds]);
  return `(function(){try{var p=localStorage.getItem('${THEME_STORAGE_KEY}')||'auto';var tone=null;try{var cs=JSON.parse(localStorage.getItem('kwanmind.canvasStyles.v1')||'null');var sel=cs&&cs.selected;var darkIds=${dark};var lightIds=${light};if(darkIds.indexOf(sel)>=0)tone='dark';else if(lightIds.indexOf(sel)>=0)tone='light';}catch(e3){}var eff=(p==='light'||p==='dark'||p==='contrast')?(p==='light'?'light':'dark'):(tone||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'));var d=eff==='dark';var r=document.documentElement;if(p==='light'||p==='dark'||p==='contrast'){r.dataset.theme=eff;}else if(tone){r.dataset.theme=tone;}else{r.removeAttribute('data-theme');}document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute('content',d?'#0a0a0a':'#ffffff');});document.querySelectorAll('meta[name="apple-mobile-web-app-status-bar-style"]').forEach(function(m){m.setAttribute('content',d?'black-translucent':'default');});try{if(localStorage.getItem('kwanmind.easyRead')==='on'){r.classList.add('easy-read');}var ts=localStorage.getItem('kwanmind.textScale');var sc=ts==='112'?1.12:ts==='125'?1.25:1;if(sc!==1){r.style.setProperty('--text-scale',String(sc));}}catch(e2){}}catch(e){}})();`;
}

function applyChrome(mode: ThemeMode, persist: boolean): void {
  ensureSystemThemeListener();
  const root = document.documentElement;
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const res = resolveChromeTheme(mode, currentPresetTone, prefersDark);
  // Explicit data-theme also in preset-driven mode: tokens.css paints the
  // OS-dark block for any :root without data-theme="light", so an explicit
  // light must be present to hold light chrome on a dark OS. Only the
  // no-preset-yet auto case leaves the attribute absent (follow OS in CSS).
  if (res.drivenBy === "system") root.removeAttribute("data-theme");
  else root.dataset.theme = res.effective;
  syncThemeColorMeta(mode, prefersDark, currentPresetTone);
  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, mode);
    } catch {
      // Storage unavailable: the theme still applies for this visit.
    }
  }
}

/** Apply a theme choice to the document and persist it. */
export function applyTheme(mode: ThemeMode, persist = true): void {
  currentThemeMode = mode;
  applyChrome(mode, persist);
}

/**
 * ADR 0106: tell the chrome which preset tone is now selected and re-apply
 * immediately (no reload, no storage write). While Theme is auto the chrome
 * follows the new preset; an explicit Theme is unaffected.
 */
export function applyChromeForPreset(presetTone: EffectiveTheme | null): void {
  if (currentPresetTone === presetTone) return;
  currentPresetTone = presetTone;
  if (typeof document === "undefined") return;
  applyChrome(currentThemeMode, false);
}
