import assert from "node:assert/strict";
import { test } from "node:test";
import {
  THEME_STORAGE_KEY,
  effectiveDataset,
  isDarkTheme,
  normalizeThemeMode,
  resolveEffectiveTheme,
  resolveChromeTheme,
  presetChromeMismatch,
  themeWasContrast,
} from "./theme.ts";
import { BUILTIN_STYLESHEETS, PRESET_TONE_IDS, THEME_INIT_SCRIPT } from "./builtin-stylesheets.ts";

test("effectiveDataset keeps explicit choices and maps auto to null", () => {
  assert.equal(effectiveDataset("light"), "light");
  assert.equal(effectiveDataset("dark"), "dark");
  assert.equal(effectiveDataset("auto"), null);
  assert.equal(effectiveDataset(null), null);
});

test("isDarkTheme: explicit wins, auto follows the OS preference", () => {
  assert.equal(isDarkTheme("dark", false), true);
  assert.equal(isDarkTheme("light", true), false);
  assert.equal(isDarkTheme("auto", true), true);
  assert.equal(isDarkTheme("auto", false), false);
  assert.equal(isDarkTheme(null, true), true);
  assert.equal(isDarkTheme(null, false), false);
});

test("resolveEffectiveTheme: explicit wins, auto resolves from the OS preference", () => {
  assert.equal(resolveEffectiveTheme("light", true), "light");
  assert.equal(resolveEffectiveTheme("dark", false), "dark");
  assert.equal(resolveEffectiveTheme("auto", true), "dark");
  assert.equal(resolveEffectiveTheme("auto", false), "light");
  assert.equal(resolveEffectiveTheme(null, true), "dark");
  assert.equal(resolveEffectiveTheme(null, false), "light");
});

test("ADR 0106 matrix: explicit Theme wins over any preset and any OS", () => {
  assert.deepEqual(resolveChromeTheme("light", "dark", true), { effective: "light", drivenBy: "theme" });
  assert.deepEqual(resolveChromeTheme("dark", "light", false), { effective: "dark", drivenBy: "theme" });
  // Legacy stored "contrast" normalizes to explicit dark before this call (row 1).
  assert.deepEqual(resolveChromeTheme(normalizeThemeMode("contrast"), "light", false), { effective: "dark", drivenBy: "theme" });
});

test("ADR 0106 matrix: auto follows the selected preset tone (light 1-5 / dark 6-10), ignoring OS", () => {
  assert.deepEqual(resolveChromeTheme("auto", "light", true), { effective: "light", drivenBy: "preset" });
  assert.deepEqual(resolveChromeTheme("auto", "dark", false), { effective: "dark", drivenBy: "preset" });
  assert.deepEqual(resolveChromeTheme(null, "dark", false), { effective: "dark", drivenBy: "preset" });
});

test("ADR 0106 matrix: auto with no preset known falls back to OS (first run / first paint)", () => {
  assert.deepEqual(resolveChromeTheme("auto", null, true), { effective: "dark", drivenBy: "system" });
  assert.deepEqual(resolveChromeTheme(null, null, false), { effective: "light", drivenBy: "system" });
  // OS flip while preset-driven: preset tone still wins on both OS sides.
  assert.equal(resolveChromeTheme("auto", "dark", true).effective, "dark");
  assert.equal(resolveChromeTheme("auto", "dark", false).effective, "dark");
  assert.equal(resolveChromeTheme("auto", "light", true).effective, "light");
});

test("ADR 0106: mismatch hint only when explicit Theme side differs from preset", () => {
  assert.equal(presetChromeMismatch("light", "dark"), true);
  assert.equal(presetChromeMismatch("dark", "light"), true);
  assert.equal(presetChromeMismatch("light", "light"), false);
  assert.equal(presetChromeMismatch("auto", "dark"), false);
  assert.equal(presetChromeMismatch(null, "dark"), false);
});

test("ADR 0102 Q1: stored contrast normalizes to dark chrome, init script paints dark pre-paint", () => {
  assert.equal(normalizeThemeMode("contrast"), "dark");
  assert.equal(normalizeThemeMode("dark"), "dark");
  assert.equal(normalizeThemeMode("auto"), "auto");
  assert.equal(normalizeThemeMode("junk"), "auto");
  assert.equal(themeWasContrast("contrast"), true);
  assert.equal(themeWasContrast("dark"), false);
  assert.ok(THEME_INIT_SCRIPT.includes("p==='contrast'"));
  assert.ok(THEME_INIT_SCRIPT.includes("p==='contrast'") && THEME_INIT_SCRIPT.includes("dataset.theme=eff"));
});

test("the init script reads the shared storage key", () => {
  assert.ok(THEME_INIT_SCRIPT.includes(`localStorage.getItem('${THEME_STORAGE_KEY}')`));
  assert.ok(THEME_INIT_SCRIPT.includes("data-theme"));
  assert.ok(THEME_INIT_SCRIPT.includes("prefers-color-scheme"));
  assert.ok(THEME_INIT_SCRIPT.includes("apple-mobile-web-app-status-bar-style"));
  assert.ok(THEME_INIT_SCRIPT.includes("black-translucent"));
  assert.ok(THEME_INIT_SCRIPT.includes("easy-read"));
  assert.ok(THEME_INIT_SCRIPT.includes("kwanmind.textScale"));
});

test("ADR 0118: init script tone lists derive from every preset's tone field", () => {
  for (const s of BUILTIN_STYLESHEETS) {
    assert.ok(PRESET_TONE_IDS[s.tone].includes(s.id), `${s.id} missing from ${s.tone} list`);
    assert.ok(THEME_INIT_SCRIPT.includes(`"${s.id}"`), `${s.id} missing from init script`);
  }
  assert.deepEqual([...PRESET_TONE_IDS.light].sort(), BUILTIN_STYLESHEETS.filter((s) => s.tone === "light").map((s) => s.id).sort());
  assert.deepEqual([...PRESET_TONE_IDS.dark].sort(), BUILTIN_STYLESHEETS.filter((s) => s.tone === "dark").map((s) => s.id).sort());
});

// Execute the pre-paint script in a fake DOM/localStorage for both OS sides.
function runInit({ theme, selected, osDark }) {
  const dataset = {};
  const store = { "kwanmind.theme": theme, "kwanmind.canvasStyles.v1": JSON.stringify({ v: 1, selected, styles: [] }) };
  const localStorage = { getItem: (k) => (k in store ? store[k] : null) };
  const documentElement = { dataset, classList: { add() {} }, style: { setProperty() {} }, removeAttribute() { delete dataset.theme; } };
  const document = { documentElement, querySelectorAll: () => [] };
  const matchMedia = () => ({ matches: osDark });
  new Function("localStorage", "document", "matchMedia", THEME_INIT_SCRIPT)(localStorage, document, matchMedia);
  return dataset.theme ?? null;
}
test("ADR 0118: auto + OS dark + light designer preset => light; auto + OS light + dark designer => dark", () => {
  for (const s of BUILTIN_STYLESHEETS) {
    assert.equal(runInit({ theme: "auto", selected: s.id, osDark: true }), s.tone, `${s.id} on dark OS`);
    assert.equal(runInit({ theme: "auto", selected: s.id, osDark: false }), s.tone, `${s.id} on light OS`);
  }
  assert.equal(runInit({ theme: "auto", selected: "toy-room", osDark: true }), "light");
  assert.equal(runInit({ theme: "auto", selected: "lantern-night", osDark: false }), "dark");
});
