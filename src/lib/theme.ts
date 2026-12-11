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

/** The concrete theme in effect: an explicit choice wins; auto follows the OS. */
export function resolveEffectiveTheme(mode: ThemeMode | null, prefersDark: boolean): EffectiveTheme {
  if (mode === "light" || mode === "dark") return mode;
  return prefersDark ? "dark" : "light";
}

/** Update the theme-color metas for a mode + OS preference (no reload). */
export function syncThemeColorMeta(mode: ThemeMode | null, prefersDark: boolean): void {
  const dark = isDarkTheme(mode, prefersDark);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    m.setAttribute("content", dark ? "#0a0a0a" : "#ffffff");
  });
  document.querySelectorAll('meta[name="apple-mobile-web-app-status-bar-style"]').forEach((m) => {
    m.setAttribute("content", dark ? "black-translucent" : "default");
  });
}

const systemThemeListeners = new Set<(prefersDark: boolean) => void>();
let currentThemeMode: ThemeMode = "auto";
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
    if (currentThemeMode === "auto") syncThemeColorMeta(currentThemeMode, event.matches);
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

/** Runs before first paint so the saved theme never flashes. */
export const THEME_INIT_SCRIPT = `(function(){try{var p=localStorage.getItem('${THEME_STORAGE_KEY}')||'auto';var d=p==='dark'||p==='contrast'||(p==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;if(p==='light'){r.dataset.theme='light';}else if(p==='dark'||p==='contrast'){r.dataset.theme='dark';}else{r.removeAttribute('data-theme');}document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute('content',d?'#0a0a0a':'#ffffff');});document.querySelectorAll('meta[name="apple-mobile-web-app-status-bar-style"]').forEach(function(m){m.setAttribute('content',d?'black-translucent':'default');});try{if(localStorage.getItem('kwanmind.easyRead')==='on'){r.classList.add('easy-read');}var ts=localStorage.getItem('kwanmind.textScale');var sc=ts==='112'?1.12:ts==='125'?1.25:1;if(sc!==1){r.style.setProperty('--text-scale',String(sc));}}catch(e2){}}catch(e){}})();`;

/** Apply a theme choice to the document and persist it. */
export function applyTheme(mode: ThemeMode): void {
  currentThemeMode = mode;
  ensureSystemThemeListener();
  const root = document.documentElement;
  const dataset = effectiveDataset(mode);
  if (dataset === null) root.removeAttribute("data-theme");
  else root.dataset.theme = dataset;
  syncThemeColorMeta(mode, window.matchMedia("(prefers-color-scheme: dark)").matches);
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Storage unavailable: the theme still applies for this visit.
  }
}
