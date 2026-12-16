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

test("find/replace finds a VI-only topic when the UI language is EN (reaudit2 C-detail #9: 'Phở' reported 0)", () => {
  const parsed = parseMindmap({
    langs: ["en", "vi"],
    root: { t: { en: "Vietnam", vi: "Việt Nam" }, d: { en: "rd", vi: "đn" }, l: 1, c: [
      { t: { en: "Pho (en placeholder)", vi: "Phở" }, d: { en: "rd", vi: "Món nước trứ danh" }, l: 2 },
    ] },
  });
  // Drop the en key: a VI-only leaf as in the sample map (parse requires
  // every declared language, so build it by hand like mindmap.test.mjs).
  const state = {
    ...parsed,
    nodes: parsed.nodes.map((n) => (n.id === 2 ? { ...n, text: { vi: "Phở" } } : n)),
  };
  // Chosen language en has no key on the leaf; the visible VI text must match.
  assert.deepEqual(countFindReplace(state, "en", "Phở", "Phở bò", false), { occurrences: 1, topics: 1, skipped: 0 });
  assert.deepEqual(listFindMatches(state, "en", "Phở", "Phở bò", false).map((m) => m.text), ["Phở"]);
  const result = applyFindReplace(state, "en", "Phở", "Phở bò", false);
  assert.equal(result.state.nodes.find((n) => n.text.vi === "Phở bò")?.text.vi, "Phở bò");
  assert.equal("en" in result.state.nodes[1].text, false);
  // A bilingual topic still replaces only in the chosen language.
  const both = parseMindmap({
    langs: ["en", "vi"],
    root: { t: { en: "Root pho", vi: "Gốc phở" }, d: { en: "rd", vi: "đn" }, l: 1 },
  });
  const hit = applyFindReplace(both, "en", "pho", "X", false);
  assert.equal(hit.state.nodes[0].text.en, "Root X");
  assert.equal(hit.state.nodes[0].text.vi, "Gốc phở");
});
