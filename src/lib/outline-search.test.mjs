import assert from "node:assert/strict";
import { test } from "node:test";
// ADR 0097 slice 9: outline search + find/replace helpers moved verbatim to
// ./outline-search.ts; ./mindmap.ts re-exports them. This pins the direct path.
import {
  applyFindReplace,
  countFindReplace,
  foldForSearch,
  highlightIntervals,
  listFindMatches,
  searchOutline,
  searchOutlineDetailed,
} from "./outline-search.ts";
import {setCollapsed} from "./mindmap.ts";
import {parseMindmap} from "./parse.ts";
import { foldForSearch as barrelFold, searchOutline as barrelSearch, applyFindReplace as barrelApply } from "./outline-search.ts";

test("outline-search.ts: direct and barrel imports are identical", () => {
  assert.equal(foldForSearch, barrelFold);
  assert.equal(searchOutline, barrelSearch);
  assert.equal(applyFindReplace, barrelApply);
});

test("outline-search.ts: fold/highlight/search/find-replace behaviour", () => {
  assert.equal(foldForSearch("Đường"), "duong");
  assert.deepEqual(highlightIntervals("Đường thẳng", "duong"), [[0, 5]]);
  const state = parseMindmap({
    langs: ["vi", "en"],
    root: { t: { vi: "Gốc", en: "Root" }, d: { vi: "đn", en: "rd" }, l: 1, c: [
      { t: { vi: "Đường thẳng", en: "Straight line" }, d: { vi: "đn", en: "rd" }, l: 1 },
    ] },
  });
  const vi = (n) => n.text.vi;
  assert.deepEqual(searchOutline(state, 2, foldForSearch("duong"), false, vi).map(vi), ["Đường thẳng"]);
  const hit = searchOutlineDetailed(state, 2, foldForSearch("straight"), false, vi);
  assert.deepEqual(hit[0].matches, [{ field: "text", lang: "en", text: "Straight line" }]);
  assert.deepEqual(countFindReplace(state, "vi", "duong", "đoạn", false), { occurrences: 1, topics: 1, skipped: 0 });
  const result = applyFindReplace(state, "vi", "duong", "đoạn", false);
  assert.equal(result.state.nodes.find((n) => n.text.vi === "đoạn thẳng")?.text.vi, "đoạn thẳng");
  assert.equal(listFindMatches(state, "vi", "duong", "đoạn", false).length, 1);
  assert.equal(applyFindReplace(state, "vi", "zzzz", "x", false).state, state);
  const collapsed = setCollapsed(state, state.nodes.find((n) => vi(n) === "Đường thẳng")?.id ?? -1, true);
  assert.deepEqual(searchOutline(collapsed, 2, foldForSearch("duong"), false, vi).map(vi), ["Đường thẳng"]);
});
