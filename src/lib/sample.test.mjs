import assert from "node:assert/strict";
import { test } from "node:test";
import { blankState, libraryFromMap, mapTitle, sampleLibrary, sampleState, SAMPLE_FILE } from "./sample.ts";
import { blankState as viaMindmap, sampleState as sampleViaMindmap } from "./mindmap.ts";

test("sample.ts: blankState is one root topic in the given language", () => {
  const state = blankState("vi");
  assert.equal(state.nodes.length, 1);
  assert.equal(state.nodes[0].id, 1);
  assert.equal(state.nodes[0].text.vi, "Ý mới");
  assert.deepEqual(state.langs, ["vi"]);
  assert.equal(state.nextId, 2);
});

test("sample.ts: mapTitle prefers title, then root text, then fallback", () => {
  assert.equal(mapTitle(sampleState()), "Next Token Prediction");
  assert.equal(mapTitle(blankState("vi")), "Ý mới");
  const empty = { ...blankState("vi"), nodes: [], title: {}, langs: [] };
  assert.equal(mapTitle(empty), "Chưa đặt tên");
  assert.equal(mapTitle(empty, "FB"), "FB");
});

test("sample.ts: libraryFromMap and sampleLibrary wrap a single-entry library", () => {
  const lib = libraryFromMap("a", 100, sampleState());
  assert.equal(lib.entries[0].name, "Next Token Prediction");
  assert.equal(lib.activeId, "a");
  assert.deepEqual(lib.folders, []);
  const sample = sampleLibrary("s", 0);
  assert.equal(sample.entries[0].id, "s");
  assert.equal(sample.entries[0].updatedAt, 0);
  assert.equal(sample.entries[0].state.nodes.length > 10, true);
});

test("sample.ts: SAMPLE_FILE is the bundled demo and mindmap re-exports match", () => {
  assert.equal(SAMPLE_FILE.title.en, "Next Token Prediction");
  assert.deepEqual(sampleState().langs, ["en", "vi"]);
  assert.equal(viaMindmap, blankState);
  assert.equal(sampleViaMindmap, sampleState);
});
