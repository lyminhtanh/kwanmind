import assert from "node:assert/strict";
import { test } from "node:test";
// ADR 0097 slice 10: library-search/search-scoring moved verbatim to ./library-search.ts;
// ./mindmap.ts imports + re-exports them. Pin the direct import path.
import { foldForSearch, LIBRARY_SEARCH_MAX_RESULTS, librarySearchRank, highlightIntervals } from "./library-search.ts";
import { LIBRARY_SEARCH_MAX_RESULTS as viaBarrelMax, librarySearchRank as viaBarrelRank, blankState } from "./mindmap.ts";
import { foldForSearch as viaBarrelFold, highlightIntervals as viaBarrelHi } from "./outline-search.ts";

test("library-search.ts: direct and barrel imports are the same binding", () => {
  assert.equal(foldForSearch, viaBarrelFold);
  assert.equal(LIBRARY_SEARCH_MAX_RESULTS, viaBarrelMax);
  assert.equal(librarySearchRank, viaBarrelRank);
  assert.equal(highlightIntervals, viaBarrelHi);
  assert.equal(LIBRARY_SEARCH_MAX_RESULTS, 20);
});

test("library-search.ts: foldForSearch folds đ, strips accents and case", () => {
  assert.equal(foldForSearch("Đường"), "duong");
  assert.equal(foldForSearch("Tìm Chủ Đề"), "tim chu de");
  assert.equal(foldForSearch(""), "");
});

test("library-search.ts: highlightIntervals maps folded matches back to the original accented text", () => {
  assert.deepEqual(highlightIntervals("Đường thẳng", "duong"), [[0, 5]]);
  assert.deepEqual(highlightIntervals("Tìm Chủ đề", "tim"), [[0, 3]]);
  assert.deepEqual(highlightIntervals("banana", "ana"), [[1, 6]]);
  assert.deepEqual(highlightIntervals("abc", ""), []);
  assert.deepEqual(highlightIntervals("abc", "xyz"), []);
});

test("library-search.ts: name match ranks before topic text and definition (any language)", () => {
  const s = blankState("vi");
  s.nodes[0].text = { vi: "Gốc", en: "Root" };
  s.nodes[0].def = { en: "photosynthesis: cây xanh" };
  const byName = { name: "Cây xanh", state: s };
  const byText = { name: "Khác", state: { ...s, nodes: [{ ...s.nodes[0], text: { en: "Green tree" }, def: {} }] } };
  const byDef = { name: "Khác hai", state: s };
  const no = { name: "Không", state: { ...s, nodes: [{ ...s.nodes[0], text: { vi: "X" }, def: { vi: "Y" } }] } };
  assert.equal(librarySearchRank(byName, "cay xanh"), 0);
  assert.equal(librarySearchRank(byText, "green tree"), 1);
  assert.equal(librarySearchRank(byDef, "photosynthesis"), 2);
  assert.equal(librarySearchRank(no, "cay xanh"), -1);
  assert.equal(librarySearchRank(no, ""), 0);
});
