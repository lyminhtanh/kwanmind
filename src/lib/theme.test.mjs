import assert from "node:assert/strict";
import { test } from "node:test";
import {
  THEME_INIT_SCRIPT,
  THEME_STORAGE_KEY,
  effectiveDataset,
  isDarkTheme,
} from "./theme.ts";

test("effectiveDataset keeps explicit choices and maps auto to null", () => {
  assert.equal(effectiveDataset("light"), "light");
  assert.equal(effectiveDataset("dark"), "dark");
  assert.equal(effectiveDataset("contrast"), "contrast");
  assert.equal(effectiveDataset("auto"), null);
  assert.equal(effectiveDataset(null), null);
});

test("isDarkTheme: explicit wins, auto follows the OS preference", () => {
  assert.equal(isDarkTheme("dark", false), true);
  assert.equal(isDarkTheme("contrast", false), true);
  assert.equal(isDarkTheme("light", true), false);
  assert.equal(isDarkTheme("auto", true), true);
  assert.equal(isDarkTheme("auto", false), false);
  assert.equal(isDarkTheme(null, true), true);
  assert.equal(isDarkTheme(null, false), false);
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
