import assert from "node:assert/strict";
import { test } from "node:test";

const store = new Map();
globalThis.window = {
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  },
};
const nav = { language: "en-US" };
Object.defineProperty(globalThis, "navigator", { value: nav, configurable: true });

const {
  validMapState,
  readStoredEasy,
  readStoredTextScale,
  readStoredRail,
  readStoredRailWidth,
  readStoredUiLang,
  readStoredTheme,
  readStoredLibrary,
  pickerWindow,
} = await import("./storage.ts");

test("validMapState accepts non-empty nodes/langs only", () => {
  assert.equal(validMapState({ nodes: [{}], langs: ["vi"] }), true);
  assert.equal(validMapState({ nodes: [], langs: ["vi"] }), false);
  assert.equal(validMapState({ nodes: [{}], langs: [] }), false);
  assert.equal(validMapState(null), false);
  assert.equal(validMapState("x"), false);
});

test("scalar stored prefs parse verbatim keys/values", () => {
  store.set("kwanmind.easyRead", "on");
  assert.equal(readStoredEasy(), true);
  store.set("kwanmind.easyRead", "off");
  assert.equal(readStoredEasy(), false);
  store.set("kwanmind.textScale", "112");
  assert.equal(readStoredTextScale(), 112);
  store.set("kwanmind.textScale", "999");
  assert.equal(readStoredTextScale(), 100);
  store.set("kwanmind.rail", "open");
  assert.equal(readStoredRail(), true);
  store.set("kwanmind.rail", "closed");
  assert.equal(readStoredRail(), false);
  store.set("kwanmind.railWidth", "321");
  assert.equal(readStoredRailWidth(), 321);
  store.set("kwanmind.railWidth", "0");
  assert.equal(readStoredRailWidth(), null);
  store.set("kwanmind.uiLang", "en");
  assert.equal(readStoredUiLang(), "en");
  store.delete("kwanmind.uiLang");
  assert.equal(readStoredUiLang(), "en");
  nav.language = "vi-VN";
  assert.equal(readStoredUiLang(), "vi");
  store.set("kwanmind.theme", "dark");
  assert.equal(readStoredTheme(), "dark");
});

test("readStoredLibrary rejects invalid v2 and migrates valid v1", () => {
  store.set("kwanmind.maps.v2", JSON.stringify({ entries: [{ id: "a", state: { nodes: [], langs: [] } }], activeId: "a" }));
  store.delete("kwanmind.map.v1");
  assert.equal(readStoredLibrary(), null);
  const map = { nodes: [{ id: 1, text: "Root", parent: null, children: [], x: 0, y: 0 }], langs: ["vi"], title: "T", rev: 1 };
  store.set("kwanmind.map.v1", JSON.stringify(map));
  const lib = readStoredLibrary();
  assert.equal(lib?.entries?.length, 1);
  assert.equal(lib?.entries?.[0]?.id, "migrated-v1");
});

test("pickerWindow returns window", () => {
  assert.equal(pickerWindow(), globalThis.window);
});
