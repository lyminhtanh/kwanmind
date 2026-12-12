import assert from "node:assert/strict";
import { test } from "node:test";
import {
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  effectiveDataset,
  isDarkTheme,
  normalizeThemeMode,
  resolveEffectiveTheme,
  resolveChromeTheme,
  presetChromeMismatch,
  themeWasContrast,
} from "./theme.ts";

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
