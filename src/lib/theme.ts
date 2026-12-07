// Theme module: single owner of the storage key, the pre-paint init
// script, and applying a theme to the document. The decision part
// (effectiveDataset / isDarkTheme) is pure and unit-tested; applyTheme
// is the small DOM adapter the studio calls on change.

export type ThemeMode = "auto" | "light" | "dark" | "contrast";
export type EffectiveTheme = "light" | "dark" | "contrast";

export const THEME_STORAGE_KEY = "kwanmind.theme";

/** Value for `data-theme`. Null means follow prefers-color-scheme (auto). */
export function effectiveDataset(mode: ThemeMode | null): EffectiveTheme | null {
  return mode === "light" || mode === "dark" || mode === "contrast" ? mode : null;
}

/** Whether the page counts as dark (drives the theme-color metas). */
export function isDarkTheme(mode: ThemeMode | null, prefersDark: boolean): boolean {
  return mode === "dark" || mode === "contrast" || ((mode ?? "auto") === "auto" && prefersDark);
}

/** Runs before first paint so the saved theme never flashes. */
export const THEME_INIT_SCRIPT = `(function(){try{var p=localStorage.getItem('${THEME_STORAGE_KEY}')||'auto';var d=p==='dark'||p==='contrast'||(p==='auto'&&matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;if(p==='light'||p==='dark'||p==='contrast'){r.dataset.theme=p;}else{r.removeAttribute('data-theme');}document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute('content',d?'#0a0a0a':'#ffffff');});document.querySelectorAll('meta[name="apple-mobile-web-app-status-bar-style"]').forEach(function(m){m.setAttribute('content',d?'black-translucent':'default');});try{if(localStorage.getItem('kwanmind.easyRead')==='on'){r.classList.add('easy-read');}var ts=localStorage.getItem('kwanmind.textScale');var sc=ts==='112'?1.12:ts==='125'?1.25:1;if(sc!==1){r.style.setProperty('--text-scale',String(sc));}}catch(e2){}}catch(e){}})();`;

/** Apply a theme choice to the document and persist it. */
export function applyTheme(mode: ThemeMode): void {
  const root = document.documentElement;
  const dataset = effectiveDataset(mode);
  if (dataset === null) root.removeAttribute("data-theme");
  else root.dataset.theme = dataset;
  const dark = isDarkTheme(mode, window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => {
    m.setAttribute("content", dark ? "#0a0a0a" : "#ffffff");
  });
  document.querySelectorAll('meta[name="apple-mobile-web-app-status-bar-style"]').forEach((m) => {
    m.setAttribute("content", dark ? "black-translucent" : "default");
  });
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Storage unavailable: the theme still applies for this visit.
  }
}
