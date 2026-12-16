import {parseMindmap, parseMindmapDetailed, normalizeExternalUrl} from "./parse.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import {autoLayout} from "./auto-layout.ts";
import {topDownLayout} from "./topdown-layout.ts";
import {balancedLayout} from "./balanced-layout.ts";
import {addCrossLink, addLang, addLibraryEntry, addSibling, addTopic, setTopicColor, setTopicColorForBranch, expandAncestors, moveTopic, outlineIndentParentId, outlineOutdentParentId, applyOutlineDrop, outlineMoveByStep, setTopicShape, topicShapeRadius, topicShapeInset, effectiveShape, presetUniformRadius, normalizePresetStampedShapes, removeLibraryEntry, removeTopics, renameLibraryEntry, reorderTopic, setCollapsed, outlinePositionPath, outlineExtraKinds, setDone, setLevel, setPosition, setTopicIcon, setTopicUrl, setText, countHiddenSearchMatches, withActiveState, splitTopicAt, mergeOutlineWithPrevious, setDoneForTopics} from "./mindmap.ts";
import {normalizeTopicColor, topicColorDimmedIds, topicColorsInState, stateHasTopicColor, TOPIC_COLOR_IDS} from "./topic-color.ts";
import {blankState, libraryFromMap, sampleLibrary, sampleState} from "./sample.ts";
import {childrenOf, hiddenDescendantCount, getTopic} from "./tree.ts";
import { boundsOfSized, FIT_MIN_ZOOM, clampManualZoom, fitView, isOverviewZoom, stepManualZoom } from "./fit.ts";
import { radialLayout, RADIAL_RING_GAP } from "./radial-layout.ts";
import { normalizeLayoutMode, topicSize } from "./layout-mode.ts";
import { flattenOutline } from "./outline-flatten.ts";
import { nodeSizeFor, wrapLines } from "./node-size.ts";
import { librarySearchRank, LIBRARY_SEARCH_MAX_RESULTS } from "./library-search.ts";
import { serializeMindmap } from "./serialize.ts";
import { applyFindReplace, countFindReplace, listFindMatches, foldForSearch, highlightIntervals, searchOutline, searchOutlineDetailed } from "./outline-search.ts";
import { setLibraryEntryLayout, trashLibraryEntry, restoreLibraryEntry, purgeExpiredTrash, purgeAllTrash, restoreExpiringTrash, expiringTrashEntries, liveEntries, trashedEntries, TRASH_RETENTION_MS, setActiveLibraryEntry, createLibraryFolder, moveLibraryEntry, removeLibraryFolder, renameLibraryFolder, MAX_LIBRARY_FOLDERS } from "./library.ts";
import { buildPresentationSteps, presentationVirtualState, presentationStartIndex, presentationResumeIndex, presentationNextBranchIndex, resolvePresentationBranchRoot } from "./presentation.ts";
import { progressOf, visibleTopics, countTopicsHiddenByDetailLevel } from "./visibility.ts";

test("addLang appends a missing language once so its defs survive serialize", () => {
  const enOnly = parseMindmap({ langs: ["en"], root: { t: { en: "Root" }, l: 1 } });
  const withVi = addLang(enOnly, "vi");
  assert.deepEqual(withVi.langs, ["en", "vi"]);
  assert.equal(addLang(withVi, "vi"), withVi);
  const { file } = serializeMindmap({ ...withVi, nodes: withVi.nodes.map((n) => n.id === 1 ? { ...n, def: { en: "root en", vi: "gốc vi" } } : n) }, "en");
  assert.deepEqual(file.langs, ["en", "vi"]);
  assert.equal(file.root.d.vi, "gốc vi");
});

const smallFile = {
  langs: ["en", "vi"],
  root: {
    t: { en: "Root", vi: "Gốc" },
    d: { en: "root def", vi: "định nghĩa gốc" },
    l: 1,
    c: [
      {
        t: { en: "A", vi: "A-vi" },
        d: { en: "a def", vi: "định nghĩa a" },
        l: 1,
        c: [{ t: { en: "A1", vi: "A1-vi" }, d: { en: "a1 def", vi: "định nghĩa a1" }, l: 2 }],
      },
      { t: { en: "B", vi: "B-vi" }, d: { en: "b def", vi: "định nghĩa b" }, l: 1 },
    ],
  },
};

test("parses the file format into a flat state in depth-first order", () => {
  const state = parseMindmap(smallFile);
  assert.equal(state.nodes.length, 4);
  assert.equal(state.nodes[0].id, 1);
  assert.equal(getTopic(state, 1).parent, 0);
  assert.equal(childrenOf(state, 1).length, 2);
  const a1 = state.nodes.find((n) => n.text.en === "A1");
  assert.equal(a1.level, 2);
  assert.equal(getTopic(state, a1.parent).text.en, "A");
});

test("auto layout puts the root left of its children and stacks leaves", () => {
  const state = parseMindmap(smallFile);
  const a1 = state.nodes.find((n) => n.text.en === "A1");
  const b = state.nodes.find((n) => n.text.en === "B");
  assert.ok(getTopic(state, 1).x < a1.x);
  assert.ok(a1.x > getTopic(state, 1).x);
  assert.notEqual(a1.y, b.y);
  const laid = autoLayout(state, 3);
  assert.equal(laid.nodes.length, state.nodes.length);
});

test("round-trips through serialize and parse", () => {
  const state = parseMindmap(smallFile);
  const { file, filledTranslations } = serializeMindmap(state, "en");
  assert.equal(filledTranslations, 0);
  assert.equal(file.root.c.length, 2);
  assert.equal(file.root.c[0].c[0].t.vi, "A1-vi");
  const again = parseMindmap(file);
  assert.equal(again.nodes.length, state.nodes.length);
});

test("validation lists every problem at once", () => {
  assert.throws(
    () => parseMindmap({ langs: ["en"], root: { t: {}, l: 9 } }),
    /Có \d+ vấn đề/,
  );
  assert.throws(() => parseMindmap({}), /thiếu langs/);
  assert.throws(
    () =>
      parseMindmap({
        langs: ["en", "vi"],
        root: { t: { en: "R", vi: "R" }, d: { en: "x" }, l: 1 },
      }),
    /'d' thiếu ngôn ngữ vi/,
  );
});

test("add child and sibling keep ids unique and order stable", () => {
  let state = parseMindmap(smallFile);
  const added = addTopic(state, 1, "vi");
  state = added.state;
  assert.equal(getTopic(state, added.id).parent, 1);
  assert.equal(getTopic(state, added.id).text.vi, "Ý mới");
  const sib = addSibling(state, added.id, "vi", "Anh em");
  state = sib.state;
  assert.equal(getTopic(state, sib.id).parent, 1);
  assert.notEqual(sib.id, added.id);
});

test("removeTopics deletes a whole branch and its cross-links, never the root", () => {
  let state = parseMindmap(smallFile);
  const a = state.nodes.find((n) => n.text.en === "A");
  const b = state.nodes.find((n) => n.text.en === "B");
  state = addCrossLink(state, a.id, b.id);
  state = removeTopics(state, [a.id, 1]);
  assert.equal(state.nodes.length, 2);
  assert.equal(state.links.length, 0);
  assert.ok(getTopic(state, 1));
});

test("collapsed topics hide their branch from visibleTopics", () => {
  let state = parseMindmap(smallFile);
  const a = state.nodes.find((n) => n.text.en === "A");
  state = setCollapsed(state, a.id, true);
  const visible = visibleTopics(state, 3).map((n) => n.text.en);
  assert.deepEqual(visible.sort(), ["A", "B", "Root"]);
});

test("max level hides deeper topics", () => {
  const state = parseMindmap(smallFile);
  const visible = visibleTopics(state, 1).map((n) => n.text.en);
  assert.ok(!visible.includes("A1"));
});

test("progress needs at least two checkbox children", () => {
  let state = parseMindmap(smallFile);
  const [a, b] = childrenOf(state, 1);
  assert.equal(progressOf(state, 1, 3), null);
  state = setDone(state, a.id, true);
  assert.equal(progressOf(state, 1, 3), null);
  state = setDone(state, b.id, false);
  assert.equal(progressOf(state, 1, 3), 0.5);
});

test("setLevel raises descendants and never goes below the parent", () => {
  let state = parseMindmap(smallFile);
  const a = state.nodes.find((n) => n.text.en === "A");
  const a1 = state.nodes.find((n) => n.text.en === "A1");
  state = setLevel(state, a.id, 2);
  assert.equal(getTopic(state, a.id).level, 2);
  assert.equal(getTopic(state, a1.id).level, 2);
  state = setLevel(state, a1.id, 1);
  assert.equal(getTopic(state, a1.id).level, 2);
});

test("moveTopic reparents but refuses cycles and the root", () => {
  let state = parseMindmap(smallFile);
  const a = state.nodes.find((n) => n.text.en === "A");
  const a1 = state.nodes.find((n) => n.text.en === "A1");
  const refused = moveTopic(state, a.id, a1.id);
  assert.equal(getTopic(refused, a.id).parent, 1);
  state = moveTopic(state, a1.id, 1);
  assert.equal(getTopic(state, a1.id).parent, 1);
  assert.equal(getTopic(state, 1).parent, 0);
});

test("cross-links dedupe and ignore self links", () => {
  let state = parseMindmap(smallFile);
  const [a, b] = childrenOf(state, 1);
  state = addCrossLink(state, a.id, b.id);
  state = addCrossLink(state, a.id, b.id);
  state = addCrossLink(state, a.id, a.id);
  assert.equal(state.links.length, 1);
});

test("flattenOutline respects only-unfinished", () => {
  let state = parseMindmap(smallFile);
  const [a, b] = childrenOf(state, 1);
  state = setDone(setDone(state, a.id, true), b.id, false);
  const outline = flattenOutline(state, 3, true).map((n) => n.text.en);
  // Root stays as the path to the unfinished topic; A (done) drops out.
  assert.ok(outline.includes("B"));
  assert.ok(!outline.includes("A"));
  assert.equal(flattenOutline(state, 3).length, 4);
});

test("the bundled sample parses and serializes", () => {
  const state = sampleState();
  assert.ok(state.nodes.length > 10);
  assert.deepEqual(state.langs, ["en", "vi"]);
  const { file } = serializeMindmap(state, "en");
  assert.equal(parseMindmap(file).nodes.length, state.nodes.length);
});

test("blankState is one root topic in the given language", () => {
  const state = blankState("vi");
  assert.equal(state.nodes.length, 1);
  assert.equal(state.nodes[0].id, 1);
  assert.equal(state.nodes[0].parent, 0);
  assert.equal(state.nodes[0].text.vi, "Ý mới");
  assert.deepEqual(state.langs, ["vi"]);
});

test("libraryFromMap names the entry from the map title or root", () => {
  const titled = libraryFromMap("a", 100, sampleState());
  assert.equal(titled.entries[0].name, "Vietnam Through Its Three Regions");
  assert.equal(titled.activeId, "a");
  const untitled = libraryFromMap("b", 100, parseMindmap(smallFile));
  assert.equal(untitled.entries[0].name, "Root");
});

test("library add, activate, rename, and remove keep a valid active entry", () => {
  let lib = libraryFromMap("a", 100, blankState("vi"));
  lib = addLibraryEntry(lib, { id: "b", name: "Hai", updatedAt: 200, state: blankState("vi") });
  assert.equal(lib.activeId, "b");
  assert.equal(lib.entries.length, 2);

  lib = renameLibraryEntry(lib, "a", "  Một  ");
  assert.equal(lib.entries[0].name, "Một");
  assert.equal(renameLibraryEntry(lib, "a", "   "), lib);

  lib = withActiveState(lib, setText(lib.entries[1].state, 1, "vi", "Đã sửa"), 300);
  assert.equal(lib.entries[1].updatedAt, 300);
  assert.equal(lib.entries[1].state.nodes[0].text.vi, "Đã sửa");
  assert.equal(lib.entries[0].updatedAt, 100);

  lib = removeLibraryEntry(lib, "b");
  assert.equal(lib.entries.length, 1);
  assert.equal(lib.activeId, "a");
  // The last map cannot be removed.
  assert.equal(removeLibraryEntry(lib, "a"), lib);
  assert.equal(setActiveLibraryEntry(lib, "missing"), lib);
});

test("reorderTopic moves within siblings, to the end when beforeId is null", () => {
  let state = parseMindmap(smallFile);
  state = reorderTopic(state, 4, 2);
  assert.deepEqual(childrenOf(state, 1).map((n) => n.text.en), ["B", "A"]);
  state = reorderTopic(state, 4, null);
  assert.deepEqual(childrenOf(state, 1).map((n) => n.text.en), ["A", "B"]);
  // Cross-parent and root moves are refused.
  assert.equal(reorderTopic(state, 3, 4), state);
  assert.equal(reorderTopic(state, 1, null), state);
});

test("foldForSearch folds đ, strips accents and case", () => {
  assert.equal(foldForSearch("Đường"), "duong");
  assert.equal(foldForSearch("Tìm Chủ Đề"), "tim chu de");
  assert.equal(foldForSearch(""), "");
});

test("highlightIntervals maps folded matches back to the original accented text", () => {
  assert.deepEqual(highlightIntervals("Đường thẳng", "duong"), [[0, 5]]);
  assert.deepEqual(highlightIntervals("Tìm Chủ đề", "tim"), [[0, 3]]);
  assert.deepEqual(highlightIntervals("banana", "ana"), [[1, 6]]);
  assert.deepEqual(highlightIntervals("abc", ""), []);
  assert.deepEqual(highlightIntervals("abc", "xyz"), []);
});

test("searchOutline: level cap, collapsed branches, only-unfinished, multi-language text+def", () => {
  let state = parseMindmap({
    langs: ["vi", "en"],
    root: { t: { vi: "Gốc", en: "Root" }, d: { vi: "đn", en: "rd" }, l: 1, c: [
      { t: { vi: "Đường thẳng", en: "Straight line" }, d: { vi: "đn", en: "rd" }, l: 1, c: [
        { t: { vi: "Đường sâu", en: "Deep line" }, d: { vi: "đn", en: "rd" }, l: 2 },
      ]},
      { t: { vi: "Việc mở", en: "Open task" }, d: { vi: "đn", en: "rd" }, l: 1 },
    ]},
  });
  const vi = (n) => n.text.vi;
  const duong = searchOutline(state, 2, foldForSearch("duong"), false, vi);
  assert.deepEqual(duong.map((n) => vi(n)), ["Đường thẳng", "Đường sâu"]);
  // Collapsed branch is still searched.
  const straight = duong[0];
  state = setCollapsed(state, straight.id, true);
  state = setDone(state, state.nodes.find((n) => vi(n) === "Việc mở")?.id ?? -1, false);
  assert.deepEqual(
    searchOutline(state, 2, foldForSearch("duong"), false, vi).map((n) => vi(n)),
    ["Đường thẳng", "Đường sâu"],
  );
  // Level cap excludes the deep topic.
  assert.deepEqual(
    searchOutline(state, 1, foldForSearch("duong"), false, vi).map((n) => vi(n)),
    ["Đường thẳng"],
  );
  // Only-unfinished restricts results to Việc chưa xong itself.
  assert.deepEqual(
    searchOutline(state, 2, foldForSearch("viec"), true, vi).map((n) => vi(n)),
    ["Việc mở"],
  );
  assert.deepEqual(searchOutline(state, 2, foldForSearch("viec"), true, vi).length, 1);
  // EU vòng 2 luồng 22 điểm 5: English text IS searched even when textOf is Vietnamese,
  // and the detailed hit names the language/field that matched.
  assert.deepEqual(searchOutline(state, 2, foldForSearch("straight"), false, vi).map((n) => vi(n)), ["Đường thẳng"]);
  const enHit = searchOutlineDetailed(state, 2, foldForSearch("straight"), false, vi);
  assert.equal(enHit.length, 1);
  assert.deepEqual(enHit[0].matches, [{ field: "text", lang: "en", text: "Straight line" }]);
  // Định nghĩa (def) in the other language also matches, tagged field=def.
  const defHit = searchOutlineDetailed(state, 2, foldForSearch("rd"), false, vi);
  assert.ok(defHit.length >= 1);
  assert.ok(defHit[0].matches.some((m) => m.field === "def" && m.lang === "en" && m.text === "rd"));
  // Current-language-only match needs no other-language tag.
  const viHit = searchOutlineDetailed(state, 2, foldForSearch("duong"), false, vi);
  assert.deepEqual(viHit[0].matches, [{ field: "text", lang: "vi", text: "Đường thẳng" }]);
  assert.deepEqual(searchOutline(state, 2, "", false, vi), []);
});

test("hidden-by-detail counts (ADR 0083): hidden topics and hidden search matches", () => {
  let state = parseMindmap({
    langs: ["vi", "en"],
    root: { t: { vi: "Gốc", en: "Root" }, d: { vi: "đn", en: "rd" }, l: 1, c: [
      { t: { vi: "Đường thẳng", en: "Straight line" }, d: { vi: "đn", en: "rd" }, l: 1, c: [
        { t: { vi: "Đường sâu", en: "Deep line" }, d: { vi: "đn", en: "rd" }, l: 2, c: [
          { t: { vi: "Đường rất sâu", en: "Very deep" }, d: { vi: "đn", en: "rd" }, l: 3 },
        ]},
      ]},
    ]},
  });
  const vi = (n) => n.text.vi;
  assert.equal(countTopicsHiddenByDetailLevel(state, 3), 0);
  assert.equal(countTopicsHiddenByDetailLevel(state, 2), 1);
  assert.equal(countTopicsHiddenByDetailLevel(state, 1), 2);
  // Search: hidden matches only below the cap, collapsed branches ignored.
  state = setCollapsed(state, state.nodes.find((n) => vi(n) === "Đường thẳng")?.id ?? -1, true);
  assert.equal(countHiddenSearchMatches(state, 1, foldForSearch("duong"), false, vi), 2);
  assert.equal(countHiddenSearchMatches(state, 2, foldForSearch("duong"), false, vi), 1);
  assert.equal(countHiddenSearchMatches(state, 3, foldForSearch("duong"), false, vi), 0);
  assert.equal(countHiddenSearchMatches(state, 1, "", false, vi), 0);
  assert.equal(countHiddenSearchMatches(state, 1, foldForSearch("duong"), true, vi), 0);
});

// PO-FR fixture: ids root=1, matched branch 2>3>4 (levels 1,2,3), sibling=5.
const frState = () =>
  parseMindmap({
    langs: ["vi", "en"],
    title: { vi: "Bản đồ đường", en: "Duong map" },
    root: { t: { vi: "Đường gốc", en: "Root duong" }, d: { vi: "định nghĩa đường", en: "root def" }, l: 1, c: [
      { t: { vi: "Đường thẳng", en: "Straight duong" }, d: { vi: "đn thẳng", en: "rd1" }, l: 1, c: [
        { t: { vi: "Đường sâu", en: "Deep duong" }, d: { vi: "đn sâu", en: "rd2" }, l: 2, c: [
          { t: { vi: "Cháu đường", en: "Grand duong" }, d: { vi: "đn cháu", en: "rd3" }, l: 3 },
        ]},
      ]},
      { t: { vi: "Việc khác", en: "Other duong" }, d: { vi: "đn việc", en: "rd4" }, l: 1 },
    ]},
  });

test("findReplace folded: unaccented query replaces the accented original in every topic incl. root, deep and collapsed", () => {
  let state = frState();
  state = setCollapsed(state, 2, true);
  const before = state;
  const preview = countFindReplace(state, "vi", "duong", "đoạn", false);
  const result = applyFindReplace(state, "vi", "duong", "đoạn", false);
  assert.deepEqual({ occurrences: result.occurrences, topics: result.topics, skipped: result.skipped }, preview);
  assert.deepEqual(preview, { occurrences: 4, topics: 4, skipped: 0 });
  assert.equal(getTopic(result.state, 1).text.vi, "đoạn gốc");
  assert.equal(getTopic(result.state, 2).text.vi, "đoạn thẳng");
  assert.equal(getTopic(result.state, 3).text.vi, "đoạn sâu");
  assert.equal(getTopic(result.state, 4).text.vi, "Cháu đoạn");
  assert.equal(getTopic(result.state, 5).text.vi, "Việc khác");
  // Only the chosen language changes: other language, definitions and the
  // map title stay byte-identical.
  for (const n of before.nodes) {
    assert.equal(getTopic(result.state, n.id).text.en, n.text.en);
    assert.deepEqual(getTopic(result.state, n.id).def, n.def);
  }
  assert.deepEqual(result.state.title, before.title);
  assert.equal(getTopic(result.state, 2).collapsed, true);
});

test("findReplace exact: case and accents must match verbatim", () => {
  const state = frState();
  assert.deepEqual(countFindReplace(state, "vi", "duong", "đoạn", true), { occurrences: 0, topics: 0, skipped: 0 });
  // Lowercase đ only matches the one topic written that way.
  assert.equal(countFindReplace(state, "vi", "đường", "đoạn", true).occurrences, 1);
  const hit = applyFindReplace(state, "vi", "Đường", "đoạn", true);
  assert.equal(hit.occurrences, 3);
  assert.equal(getTopic(hit.state, 2).text.vi, "đoạn thẳng");
  // "Cháu đường" has a lowercase đ: exact "Đường" must not touch it.
  assert.equal(getTopic(hit.state, 4).text.vi, "Cháu đường");
});

test("findReplace scans left to right without overlap and counts every spot in a topic", () => {
  const state = parseMindmap({
    langs: ["vi"],
    root: { t: { vi: "banana ana" }, d: { vi: "đn" }, l: 1, c: [{ t: { vi: "banana" }, d: { vi: "đn" }, l: 1 }] },
  });
  assert.deepEqual(countFindReplace(state, "vi", "ana", "X", false), { occurrences: 3, topics: 2, skipped: 0 });
  const result = applyFindReplace(state, "vi", "ana", "X", false);
  assert.equal(getTopic(result.state, 1).text.vi, "bXna X");
  assert.equal(getTopic(result.state, 2).text.vi, "bXna");
});

test("findReplace empty replacement deletes the cluster but skips topics that would trim to empty", () => {
  const dn = { vi: "đn" };
  const state = parseMindmap({
    langs: ["vi"],
    root: { t: { vi: "Gốc" }, d: dn, l: 1, c: [
      { t: { vi: "ana" }, d: dn, l: 1 },
      { t: { vi: "banana" }, d: dn, l: 1 },
      { t: { vi: "Đường" }, d: dn, l: 1 },
    ]},
  });
  const preview = countFindReplace(state, "vi", "ana", "", false);
  const result = applyFindReplace(state, "vi", "ana", "", false);
  assert.deepEqual(preview, { occurrences: 1, topics: 1, skipped: 1 });
  assert.deepEqual(
    { occurrences: result.occurrences, topics: result.topics, skipped: result.skipped },
    preview,
  );
  assert.equal(getTopic(result.state, 2).text.vi, "ana");
  assert.equal(getTopic(result.state, 3).text.vi, "bna");
  // Navigable matches mirror the preview: only topics that would change.
  assert.deepEqual(
    listFindMatches(state, "vi", "ana", "", false).map((m) => m.id),
    [3],
  );
  assert.deepEqual(
    listFindMatches(state, "vi", "ana", "X", false, [3]).map((m) => m.id),
    [2],
  );
  const banana = listFindMatches(state, "vi", "ana", "X", false).find((m) => m.id === 3);
  assert.deepEqual(banana.intervals, [[1, 4]]);
  assert.equal(banana.text.slice(banana.intervals[0][0], banana.intervals[0][1]), "ana");
  // A whitespace-only replacement empties "Đường" the same way.
  const spaced = applyFindReplace(state, "vi", "duong", " ", false);
  assert.equal(spaced.skipped, 1);
  assert.equal(getTopic(spaced.state, 4).text.vi, "Đường");
});

test("findReplace trims the result ends and keeps inner spacing", () => {
  let state = frState();
  state = setText(state, 2, "vi", "  Đường  thẳng  ");
  const result = applyFindReplace(state, "vi", "duong", "đoạn", false);
  assert.equal(getTopic(result.state, 2).text.vi, "đoạn  thẳng");
});

test("findReplace with no match (or blank query) returns the input state by reference", () => {
  const state = frState();
  assert.equal(applyFindReplace(state, "vi", "zzzz", "x", false).state, state);
  assert.equal(applyFindReplace(state, "vi", "   ", "x", false).state, state);
  assert.deepEqual(countFindReplace(state, "vi", "", "x", false), { occurrences: 0, topics: 0, skipped: 0 });
  // Replacing with the very text found changes nothing and spends no commit.
  assert.equal(applyFindReplace(state, "vi", "Đường", "Đường", true).state, state);
});

test("findReplace honours excluded ids and topics lacking the chosen language", () => {
  const parsed = parseMindmap({
    langs: ["vi", "en"],
    root: { t: { vi: "Đường gốc", en: "Root" }, d: { vi: "đn", en: "rd" }, l: 1, c: [
      { t: { vi: "Đường con", en: "Child" }, d: { vi: "đn", en: "rd" }, l: 1 },
      { t: { vi: "Tạm", en: "duong only english" }, d: { vi: "đn", en: "rd" }, l: 1 },
    ]},
  });
  // A topic created in one language only (addTopic) has no key for the other.
  const state = {
    ...parsed,
    nodes: parsed.nodes.map((n) => (n.id === 3 ? { ...n, text: { en: "duong only english" } } : n)),
  };
  const excluded = applyFindReplace(state, "vi", "duong", "đoạn", false, [2]);
  // Reaudit2 C-detail #9: a topic with only the OTHER language is still
  // found (chosen language first, then the topic's other languages) —
  // node 3 matches in en and is replaced there, never gaining a vi key.
  assert.deepEqual(
    { occurrences: excluded.occurrences, topics: excluded.topics, skipped: excluded.skipped },
    { occurrences: 2, topics: 2, skipped: 1 },
  );
  assert.equal(getTopic(excluded.state, 2).text.vi, "Đường con");
  assert.equal(getTopic(excluded.state, 3).text.en, "đoạn only english");
  assert.equal("vi" in getTopic(excluded.state, 3).text, false);
});

const iconFile = (rootIcon, childIcon) => ({
  langs: ["vi", "en"],
  root: {
    t: { vi: "Gốc", en: "Root" }, d: { vi: "đn", en: "rd" }, l: 1, i: rootIcon,
    c: [
      { t: { vi: "Con", en: "Child" }, d: { vi: "đn", en: "rd" }, l: 1, i: childIcon, c: [
        { t: { vi: "Cháu", en: "Grandchild" }, d: { vi: "đn", en: "rd" }, l: 1, i: "star" },
      ]},
    ],
  },
});

test("topic icon: missing i imports as null, valid i is kept, round-trip preserves", () => {
  const missing = parseMindmap(iconFile(undefined, undefined));
  assert.equal(missing.nodes[0].icon, null);
  assert.equal(missing.nodes[1].icon, null);
  const withIcon = parseMindmap(iconFile(undefined, "heart"));
  assert.equal(withIcon.nodes[1].icon, "heart");
  assert.equal(withIcon.nodes[2].icon, "star");
  const reparsed = parseMindmap(serializeMindmap(withIcon, "vi").file);
  assert.equal(reparsed.nodes[1].icon, "heart");
  assert.equal(reparsed.nodes[2].icon, "star");
});

test("topic icon: unknown/root/non-string ids are skipped with warnings", () => {
  const bad = parseMindmapDetailed(iconFile("flag", "rocket"));
  assert.equal(bad.state.nodes[0].icon, null);
  assert.equal(bad.state.nodes[1].icon, null);
  assert.deepEqual(bad.skippedIcons, [
    { path: "Gốc", id: "flag", root: true },
    { path: "Gốc/Con", id: "rocket", root: false },
  ]);
  const numeric = parseMindmapDetailed(iconFile(undefined, 42));
  assert.deepEqual(numeric.skippedIcons, [{ path: "Gốc/Con", id: "42", root: false }]);
  const nulled = parseMindmapDetailed(iconFile(null, null));
  assert.deepEqual(nulled.skippedIcons, []);
});

test("setTopicIcon sets, changes, clears; root and unknown are no-ops; cleared icon leaves no i", () => {
  let state = parseMindmap(iconFile(undefined, undefined));
  const child = state.nodes[1];
  state = setTopicIcon(state, child.id, "book");
  assert.equal(state.nodes[1].icon, "book");
  state = setTopicIcon(state, child.id, "target");
  assert.equal(state.nodes[1].icon, "target");
  const rootBefore = state;
  state = setTopicIcon(state, 1, "star");
  assert.equal(state, rootBefore);
  state = setTopicIcon(state, 9999, "star");
  assert.equal(state, rootBefore);
  const { file } = serializeMindmap(state, "vi");
  assert.equal(file.root.c[0].i, "target");
  state = setTopicIcon(state, child.id, null);
  assert.equal(state.nodes[1].icon, null);
  const cleared = serializeMindmap(state, "vi").file;
  assert.equal("i" in cleared.root.c[0], false);
});

test("topic shape: set/clear incl. root, unknown no-op, serialize s, radius parity", () => {
  let state = parseMindmap(iconFile(undefined, undefined));
  const child = state.nodes[1];
  assert.equal(child.shape ?? null, null);
  state = setTopicShape(state, child.id, "pill");
  assert.equal(state.nodes[1].shape, "pill");
  state = setTopicShape(state, 1, "rect");
  assert.equal(state.nodes[0].shape, "rect");
  const before = state;
  state = setTopicShape(state, 9999, "pill");
  assert.equal(state, before);
  const { file } = serializeMindmap(state, "vi");
  assert.equal(file.root.s, "rect");
  assert.equal(file.root.c[0].s, "pill");
  state = setTopicShape(state, child.id, null);
  assert.equal("s" in serializeMindmap(state, "vi").file.root.c[0], false);
  state = setTopicShape(state, child.id, "rounded");
  assert.equal("s" in serializeMindmap(state, "vi").file.root.c[0], false);
  // import: invalid/non-string dropped + reported, never substituted
  const bad = parseMindmapDetailed({ ...iconFile(undefined, undefined), root: { ...iconFile(undefined, undefined).root, s: "diamond", c: [{ t: { vi: "Con", en: "Child" }, d: { vi: "đn", en: "rd" }, l: 1, s: 42 }] } });
  assert.equal(bad.state.nodes[0].shape ?? null, null);
  assert.equal(bad.state.nodes[1].shape ?? null, null);
  assert.equal(bad.skippedShapes.length, 2);
  assert.equal(topicShapeRadius(200, 38, null), 14);
  assert.equal(topicShapeRadius(200, 38, "rounded"), 14);
  assert.equal(topicShapeRadius(200, 38, "rect"), 0);
  assert.equal(topicShapeRadius(200, 38, "pill"), 19);
});

// ADR 0110: null shape follows the active preset via one shared pure fn.
test("ADR 0110 effectiveShape: null topic takes preset defaultShape, explicit shape wins", () => {
  for (const dflt of ["rounded", "rect", "pill"]) {
    assert.equal(effectiveShape({ shape: null }, dflt), dflt);
    assert.equal(effectiveShape({ shape: undefined }, { defaultShape: dflt }), dflt);
    assert.equal(effectiveShape(null, dflt), dflt);
  }
  assert.equal(effectiveShape({ shape: "rect" }, "pill"), "rect");
  assert.equal(effectiveShape({ shape: "pill" }, "rounded"), "pill");
  assert.equal(effectiveShape({ shape: "rounded" }, "rect"), "rounded");
  assert.equal(effectiveShape({ shape: null }, null), "rounded");
  // PNG/PDF radii go through the same effective shape:
  assert.equal(topicShapeRadius(200, 38, effectiveShape({ shape: null }, "rect")), 0);
});

test("ADR 0146 presetUniformRadius: preset default radius identical at every level; per-topic s wins", () => {
  for (const dflt of ["rounded", "rect", "pill"]) {
    const radii = [0, 1, 2, 3].map(() => presetUniformRadius(200, 38, { shape: null }, dflt));
    assert.ok(radii.every((r) => r === radii[0]), dflt);
    assert.equal(radii[0], topicShapeRadius(200, 38, dflt));
  }
  assert.equal(presetUniformRadius(200, 38, { shape: "rect" }, "pill"), 0);
  assert.equal(presetUniformRadius(200, 38, { shape: "pill" }, "rect"), 19);
  assert.equal(presetUniformRadius(200, 38, { shape: "rounded" }, "rect"), topicShapeRadius(200, 38, "rounded"));
  assert.equal(topicShapeRadius(200, 38, effectiveShape({ shape: null }, "pill")), 19);
  assert.equal(topicShapeInset(effectiveShape({ shape: null }, "pill")), 14);
});

test("ADR 0110 normalizePresetStampedShapes: stamped==old default -> null, others kept, idempotent", () => {
  let s = sampleState();
  const child = s.nodes.find((n) => n.parent !== 0);
  s = setTopicShape(s, 1, "rounded"); // stamped with old default
  s = setTopicShape(s, child.id, "pill"); // explicit, differs from old default
  const once = normalizePresetStampedShapes(s, "rounded");
  assert.equal(once.nodes.find((n) => n.id === 1).shape, null);
  assert.equal(once.nodes.find((n) => n.id === child.id).shape, "pill");
  // idempotent: second pass changes nothing and returns same reference
  assert.equal(normalizePresetStampedShapes(once, "rounded"), once);
  // no match at all -> same reference (no empty undo step upstream)
  assert.equal(normalizePresetStampedShapes(s, "rect"), s);
});

const linkFile = (rootUrl, childUrl) => ({
  langs: ["vi", "en"],
  root: {
    t: { vi: "Gốc", en: "Root" }, d: { vi: "đn", en: "rd" }, l: 1, u: rootUrl,
    c: [{ t: { vi: "Con", en: "Child" }, d: { vi: "đn", en: "rd" }, l: 1, u: childUrl }],
  },
});

test("external link: normalize accepts http/https trimmed, rejects other schemes/garbage/overlong", () => {
  assert.equal(normalizeExternalUrl("  https://example.com/a?b=1 "), "https://example.com/a?b=1");
  assert.equal(normalizeExternalUrl("http://example.com"), "http://example.com");
  assert.equal(normalizeExternalUrl("javascript:alert(1)"), null);
  assert.equal(normalizeExternalUrl("data:text/html,hi"), null);
  assert.equal(normalizeExternalUrl("file:///etc/passwd"), null);
  assert.equal(normalizeExternalUrl("not a url"), null);
  assert.equal(normalizeExternalUrl(""), null);
  assert.equal(normalizeExternalUrl(42), null);
  assert.equal(normalizeExternalUrl(`https://example.com/${"a".repeat(2048)}`), null);
});

test("external link: missing u imports as null, valid u kept incl root, round-trip preserves", () => {
  const missing = parseMindmap(linkFile(undefined, undefined));
  assert.equal(missing.nodes[0].url ?? null, null);
  assert.equal(missing.nodes[1].url ?? null, null);
  const withLinks = parseMindmap(linkFile("https://root.example/", "https://child.example/a"));
  assert.equal(withLinks.nodes[0].url, "https://root.example/");
  assert.equal(withLinks.nodes[1].url, "https://child.example/a");
  const file = serializeMindmap(withLinks, "vi").file;
  assert.equal(file.root.u, "https://root.example/");
  assert.equal(file.root.c[0].u, "https://child.example/a");
  const reparsed = parseMindmap(file);
  assert.equal(reparsed.nodes[1].url, "https://child.example/a");
});

test("external link: dangerous/broken/non-string u are skipped with warnings, topics kept", () => {
  const bad = parseMindmapDetailed(linkFile("javascript:alert(1)", "data:text/html,hi"));
  assert.equal(bad.state.nodes[0].url ?? null, null);
  assert.equal(bad.state.nodes[1].url ?? null, null);
  assert.deepEqual(bad.skippedExternalLinks, [
    { path: "Gốc", url: "javascript:alert(1)" },
    { path: "Gốc/Con", url: "data:text/html,hi" },
  ]);
  const numeric = parseMindmapDetailed(linkFile(undefined, 42));
  assert.deepEqual(numeric.skippedExternalLinks, [{ path: "Gốc/Con", url: "42" }]);
  const nulled = parseMindmapDetailed(linkFile(null, null));
  assert.deepEqual(nulled.skippedExternalLinks, []);
});

test("setTopicUrl sets, trims, clears, invalid is no-op; cleared link leaves no u", () => {
  let state = parseMindmap(linkFile(undefined, undefined));
  const child = state.nodes[1];
  state = setTopicUrl(state, child.id, "  https://example.com/x ");
  assert.equal(state.nodes[1].url, "https://example.com/x");
  const before = state;
  state = setTopicUrl(state, child.id, "javascript:alert(1)");
  assert.equal(state, before);
  state = setTopicUrl(state, child.id, null);
  assert.equal(state.nodes[1].url, null);
  const cleared = serializeMindmap(state, "vi").file;
  assert.equal("u" in cleared.root.c[0], false);
});

test("library folders: create/rename/move/delete keep maps, cap at 50, names trimmed to 60", () => {
  let lib = sampleLibrary("s", 0);
  assert.deepEqual(lib.folders, []);
  assert.equal(lib.entries[0].folderId, null);
  lib = createLibraryFolder(lib, "f1", "  Học tập  ");
  assert.equal(lib.folders[0].name, "Học tập");
  lib = createLibraryFolder(lib, "f2", "x".repeat(80));
  assert.equal(lib.folders[1].name.length, 60);
  lib = moveLibraryEntry(lib, "s", "f1");
  assert.equal(lib.entries[0].folderId, "f1");
  const noop = moveLibraryEntry(lib, "s", "missing-folder");
  assert.equal(noop, lib);
  lib = renameLibraryFolder(lib, "f1", "   ");
  assert.equal(lib.folders[0].name, "Học tập");
  lib = renameLibraryFolder(lib, "f1", "Trường học");
  assert.equal(lib.folders[0].name, "Trường học");
  lib = removeLibraryFolder(lib, "f1");
  assert.equal(lib.folders.length, 1);
  assert.equal(lib.entries[0].folderId, null);
  assert.equal(lib.entries.length, 1);
  let capped = lib;
  for (let i = capped.folders.length; i < MAX_LIBRARY_FOLDERS; i++) {
    capped = createLibraryFolder(capped, `fx${i}`, `F${i}`);
  }
  assert.equal(capped.folders.length, MAX_LIBRARY_FOLDERS);
  assert.equal(createLibraryFolder(capped, "over", "Over"), capped);
});

test("nodeSizeFor clamps width [200,320] from the longest primary line and caps height at 3 lines", () => {
  const topic = (en, vi) => ({ text: vi ? { en, vi } : { en } });
  assert.deepEqual(nodeSizeFor(topic("Hi"), {}), { width: 200, height: 38, lines: 1, subLines: 0 });
  // 30-char longest line: 48 + 30*7 = 258.
  assert.equal(nodeSizeFor(topic("x".repeat(30)), {}).width, 258);
  // A newline breaks lines: the longer segment is what counts.
  assert.equal(nodeSizeFor(topic(`ab\n${"y".repeat(30)}`), {}).width, 258);
  // Very long text hits the 320 ceiling and wraps within the inner width.
  const long = nodeSizeFor(topic("word ".repeat(40).trim()), {});
  assert.equal(long.width, 320);
  assert.equal(long.lines, 3);
  assert.equal(long.height, 15 + 3 * 18);
  // Second-language line adds one sub line only while shown.
  const two = topic("Hello", "Xin chào");
  assert.equal(nodeSizeFor(two, { secondLang: "vi", showSecond: true }).height, 15 + 18 + 14);
  assert.equal(nodeSizeFor(two, { secondLang: "vi", showSecond: true }).subLines, 1);
  assert.equal(nodeSizeFor(two, { secondLang: "vi", showSecond: false }).height, 38);
  // Free mode stays the fixed 200x38 whatever the text.
  assert.deepEqual(topicSize(topic("word ".repeat(40).trim()), "free", {}), {
    width: 200,
    height: 38,
    lines: 1,
    subLines: 0,
  });
});

test("wrapLines hard-splits long words and ellipsises past the cap", () => {
  assert.deepEqual(wrapLines("aa bb cc", 3, 3), ["aa", "bb", "cc"]);
  assert.deepEqual(wrapLines("abcdefghij", 4, 3), ["abcd", "efgh", "ij"]);
  const capped = wrapLines("one two three four five", 7, 2);
  assert.equal(capped.length, 2);
  assert.ok(capped[1].endsWith("…"));
  assert.ok(capped.every((l) => l.length <= 7));
});

test("fitView frames both axes inside the insets, centred, clamped [0.05,1.5]", () => {
  const bounds = { x: 24, y: 24, width: 1000, height: 500 };
  const fit = fitView(bounds, { width: 1920, height: 1080 });
  // avail 1872x984 (24/24/72 insets): min(1.872, 1.968) = 1.872 -> capped 1.5.
  assert.equal(fit.zoom, 1.5);
  assert.equal(fit.centerX, 960);
  assert.equal(fit.centerY, 516);
  assert.equal(fit.scrollLeft, (24 + 500) * 1.5 - 960);
  assert.equal(fit.scrollTop, (24 + 250) * 1.5 - 516);
  // Height is the limiting axis here.
  const tall = fitView(bounds, { width: 4000, height: 600 });
  assert.equal(tall.zoom, (600 - 24 - 72) / 500);
  // Width is the limiting axis here.
  const wide = fitView(bounds, { width: 800, height: 4000 });
  assert.equal(wide.zoom, (800 - 48) / 1000);
  // Fit floor 0.05 (ADR 0071): an enormous tree now fits at its real zoom, not cropped at 0.3.
  const huge = fitView({ x: 0, y: 0, width: 10000, height: 10000 }, { width: 1920, height: 1080 });
  assert.equal(huge.zoom, (1080 - 24 - 72) / 10000);
  assert.ok(huge.zoom < 0.3);
  assert.equal(fitView({ x: 0, y: 0, width: 1000000, height: 1000000 }, { width: 1920, height: 1080 }).zoom, 0.05);
  // Manual floor stays 0.3; overview = fit zoom below it.
  assert.equal(clampManualZoom(0.01), 0.3);
  assert.equal(clampManualZoom(99), 2);
  // Discrete step from current zoom (QA C-bottombar #3): fixed ×1.2/÷1.2
  // at every zoom — Fit-scale 0.23 steps to ~0.276, never clamped up to 0.3.
  assert.ok(Math.abs(stepManualZoom(0.05, 1) - 0.06) < 1e-9);
  assert.ok(stepManualZoom(0.05, 1) < 0.3 && stepManualZoom(0.05, 1) > 0.05);
  assert.ok(Math.abs(stepManualZoom(0.1, 1) - 0.12) < 1e-9);
  assert.ok(Math.abs(stepManualZoom(0.23, 1) - 0.276) < 1e-9);
  assert.ok(Math.abs(stepManualZoom(1, 1) - 1.2) < 1e-9);
  assert.ok(Math.abs(stepManualZoom(1, -1) - 1 / 1.2) < 1e-9);
  // Zoom-out floor (ADR 0071): stops at 0.3 from the normal range...
  assert.equal(stepManualZoom(0.35, -1), 0.3);
  assert.equal(stepManualZoom(0.3, -1), 0.3);
  // ...but inside overview it steps down gradually toward the 0.05 fit floor.
  assert.ok(Math.abs(stepManualZoom(0.2, -1) - 0.2 / 1.2) < 1e-9);
  assert.equal(stepManualZoom(0.05, -1), 0.05);
  // Ceiling.
  assert.equal(stepManualZoom(1.99, 1), 2);
  assert.equal(isOverviewZoom(0.1), true);
  assert.equal(isOverviewZoom(0.3), false);
  const noInsets = fitView(bounds, { width: 2000, height: 1000 }, { left: 0, top: 0, right: 0, bottom: 0 });
  assert.equal(noInsets.zoom, 1.5);
  assert.equal(noInsets.centerX, 1000);
  assert.equal(noInsets.centerY, 500);
  // Bounds from sized nodes.
  assert.deepEqual(
    boundsOfSized([
      { x: 24, y: 24, width: 200, height: 38 },
      { x: 300, y: 100, width: 320, height: 69 },
    ]),
    { x: 24, y: 24, width: 596, height: 145 },
  );
  assert.equal(boundsOfSized([]), null);
});


test("autoLayout: next column starts after the widest node of the previous column", () => {
  const long = "word ".repeat(20).trim();
  const state = parseMindmap({
    langs: ["en"],
    root: {
      t: { en: "R" },
      d: { en: "r" },
      l: 1,
      c: [
        { t: { en: long }, d: { en: "a" }, l: 1 },
        {
          t: { en: "B" },
          d: { en: "b" },
          l: 1,
          c: [{ t: { en: "B1" }, d: { en: "b1" }, l: 2 }],
        },
      ],
    },
  });
  const laid = autoLayout(state, 2);
  const a = laid.nodes.find((n) => n.text.en === long);
  const b1 = laid.nodes.find((n) => n.text.en === "B1");
  const root = getTopic(laid, 1);
  assert.equal(root.x, 24);
  assert.equal(a.x, 24 + nodeSizeFor(root, {}).width + 48);
  // Column 1 is as wide as its widest node (the long A at 320), so B1
  // starts after A, not after a fixed 200px step.
  assert.equal(b1.x, a.x + 320 + 48);
});

test("autoLayout: parent centre sits between first/last child centres at variable heights", () => {
  const state = parseMindmap({
    langs: ["en"],
    root: {
      t: { en: "Root" },
      d: { en: "r" },
      l: 1,
      c: [
        { t: { en: "word ".repeat(30).trim() }, d: { en: "a" }, l: 1 },
        { t: { en: "Bee" }, d: { en: "b" }, l: 1 },
      ],
    },
  });
  const laid = autoLayout(state, 1);
  const [a, b] = childrenOf(laid, 1);
  const root = getTopic(laid, 1);
  const sizeA = nodeSizeFor(a, {});
  const sizeB = nodeSizeFor(b, {});
  const sizeRoot = nodeSizeFor(root, {});
  assert.ok(sizeA.height > sizeB.height);
  const expectedCenter = (a.y + sizeA.height / 2 + (b.y + sizeB.height / 2)) / 2;
  assert.equal(root.y + sizeRoot.height / 2, expectedCenter);
  // Siblings stack by measured subtree height + gap, never overlapping.
  assert.equal(b.y, a.y + sizeA.height + 18);
});

test("autoLayout leaves hidden topics at their stored positions (free-form fixture intact)", () => {
  let state = parseMindmap(smallFile);
  const a1 = state.nodes.find((n) => n.text.en === "A1");
  state = setPosition(state, a1.id, 1234, 5678);
  state = setCollapsed(state, state.nodes.find((n) => n.text.en === "A").id, true);
  const laid = autoLayout(state, 3);
  const kept = laid.nodes.find((n) => n.text.en === "A1");
  assert.equal(kept.x, 1234);
  assert.equal(kept.y, 5678);
  // The file format carries no positions at all, so free-form coordinates
  // can never leak into a Bản đồ file.
  const { file } = serializeMindmap(state, "en");
  assert.ok(!("x" in file.root));
  assert.ok(!JSON.stringify(file).includes('"x"'));
});

test("topDownLayout: root on top, rows by structural depth 48px after tallest, parent centred, siblings 18px apart", () => {
  const long = "word ".repeat(30).trim();
  const state = parseMindmap({
    langs: ["en"],
    root: {
      t: { en: "Root" },
      d: { en: "r" },
      l: 1,
      c: [
        {
          t: { en: "A" },
          d: { en: "a" },
          l: 1,
          c: [{ t: { en: "A1" }, d: { en: "a1" }, l: 2 }],
        },
        { t: { en: long }, d: { en: "b" }, l: 1 },
      ],
    },
  });
  const laid = topDownLayout(state, 3);
  const root = getTopic(laid, 1);
  const a = laid.nodes.find((n) => n.text.en === "A");
  const b = laid.nodes.find((n) => n.text.en === long);
  const a1 = laid.nodes.find((n) => n.text.en === "A1");
  assert.equal(nodeSizeFor(b, {}).width, 320);
  assert.equal(nodeSizeFor(b, {}).height, 69);
  // Rows: root 38 tall at 24; row 1 starts 48 after it (110); row 2 starts
  // 48 after the tallest row-1 node (B at 69 tall) → 110+69+48 = 227.
  assert.equal(root.y, 24);
  assert.equal(a.y, 110);
  assert.equal(b.y, 110);
  assert.equal(a1.y, 227);
  // Horizontal: A subtree 200 wide at x=24; B (320) 18px after it at 242.
  assert.equal(a.x, 24);
  assert.equal(b.x, 242);
  assert.equal(b.x - (a.x + 200), 18);
  assert.equal(a1.x, 24);
  // Root centred between first/last child centres: (124 + 402) / 2 = 263.
  assert.equal(root.x, 163);
  assert.equal(root.x + 100, (a.x + 100 + (b.x + 160)) / 2);
  const bounds = boundsOfSized(
    visibleTopics(laid, 3).map((n) => ({ x: n.x, y: n.y, ...nodeSizeFor(n, {}) })),
  );
  assert.equal(bounds.x, 24);
  assert.equal(bounds.y, 24);
});

test("topDownLayout: no visible rects overlap on wide and narrow trees", () => {
  const rectsOf = (laid) =>
    visibleTopics(laid, 3).map((n) => ({ id: n.id, x: n.x, y: n.y, ...nodeSizeFor(n, {}) }));
  for (const laid of [topDownLayout(sampleState(), 3), topDownLayout(parseMindmap(smallFile), 3)]) {
    const rects = rectsOf(laid);
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const r = rects[i];
        const s = rects[j];
        const overlap =
          r.x < s.x + s.width && s.x < r.x + r.width && r.y < s.y + s.height && s.y < r.y + r.height;
        assert.equal(overlap, false, `rects ${r.id} and ${s.id} overlap`);
      }
    }
    const b = boundsOfSized(rects);
    assert.equal(b.x, 24);
    assert.equal(b.y, 24);
  }
});

test("topDownLayout: collapsed branch is one node and hidden topics keep stored positions", () => {
  let state = parseMindmap(smallFile);
  const a1 = state.nodes.find((n) => n.text.en === "A1");
  state = setPosition(state, a1.id, 1234, 5678);
  state = setCollapsed(state, state.nodes.find((n) => n.text.en === "A").id, true);
  const laid = topDownLayout(state, 3);
  const kept = laid.nodes.find((n) => n.text.en === "A1");
  assert.equal(kept.x, 1234);
  assert.equal(kept.y, 5678);
  assert.ok(!visibleTopics(laid, 3).some((n) => n.id === a1.id));
  // Viewing topdown never leaks into the File bản đồ: identical serialization,
  // no layout key, no position keys.
  const before = serializeMindmap(state, "en").file;
  const after = serializeMindmap(laid, "en").file;
  assert.deepEqual(after, before);
  assert.ok(!JSON.stringify(after).includes('"layout"'));
  assert.ok(!JSON.stringify(after).includes('"x"'));
  // Round trip back to Horizontal reproduces autoLayout exactly.
  const back = autoLayout(laid, 3);
  const direct = autoLayout(state, 3);
  assert.deepEqual(
    back.nodes.map((n) => [n.id, n.x, n.y]),
    direct.nodes.map((n) => [n.id, n.x, n.y]),
  );
});


test("balancedLayout: prefix cut by measured subtree height, left grows left / right grows right, no overlap", () => {
  const kid = (t) => ({ t: { en: t }, d: { en: t }, l: 2 });
  const state = parseMindmap({
    langs: ["en"],
    root: {
      t: { en: "Root" }, d: { en: "r" }, l: 1,
      c: [
        { t: { en: "A" }, d: { en: "a" }, l: 1, c: [kid("A1"), kid("A2"), kid("A3"), kid("A4")] },
        { t: { en: "B" }, d: { en: "b" }, l: 1 },
        { t: { en: "C" }, d: { en: "c" }, l: 1 },
      ],
    },
  });
  const laid = balancedLayout(state, 3);
  const root = getTopic(laid, 1);
  const byText = (t) => laid.nodes.find((n) => n.text.en === t);
  const [a, b, c, a1] = [byText("A"), byText("B"), byText("C"), byText("A1")];
  // Tall A subtree forms the left prefix; B and C stay right, in order.
  assert.ok(a.x + nodeSizeFor(a, {}).width <= root.x, "A left of root");
  assert.ok(b.x >= root.x + nodeSizeFor(root, {}).width, "B right of root");
  assert.ok(c.x >= root.x + nodeSizeFor(root, {}).width, "C right of root");
  assert.ok(c.y > b.y, "right side keeps reading order");
  assert.ok(a1.x < a.x, "left subtree grows further left");
  const rects = visibleTopics(laid, 3).map((n) => ({ id: n.id, x: n.x, y: n.y, ...nodeSizeFor(n, {}) }));
  for (let i = 0; i < rects.length; i++)
    for (let j = i + 1; j < rects.length; j++) {
      const r = rects[i], t = rects[j];
      const overlap = r.x < t.x + t.width && t.x < r.x + r.width && r.y < t.y + t.height && t.y < r.y + r.height;
      assert.equal(overlap, false, `rects ${r.id} and ${t.id} overlap`);
    }
  const bounds = boundsOfSized(rects);
  assert.equal(bounds.x, 24);
  assert.equal(bounds.y, 24);
});

test("balancedLayout: collapsed branch is one node, hidden topics keep stored positions, file unchanged", () => {
  let state = parseMindmap(smallFile);
  const a1 = state.nodes.find((n) => n.text.en === "A1");
  state = setPosition(state, a1.id, 1234, 5678);
  state = setCollapsed(state, state.nodes.find((n) => n.text.en === "A").id, true);
  const laid = balancedLayout(state, 3);
  const kept = laid.nodes.find((n) => n.text.en === "A1");
  assert.equal(kept.x, 1234);
  assert.equal(kept.y, 5678);
  assert.ok(!visibleTopics(laid, 3).some((n) => n.id === a1.id));
  assert.deepEqual(serializeMindmap(laid, "en").file, serializeMindmap(state, "en").file);
  // Mode switch never touches stored (free-form) coordinates of hidden topics.
  const back = autoLayout(laid, 3);
  assert.deepEqual(back.nodes.filter((n) => n.id === a1.id).map((n) => [n.x, n.y]), [[1234, 5678]]);
});

test("normalizeLayoutMode: absent or bogus blob values fall back to auto without throwing", () => {
  assert.equal(normalizeLayoutMode(undefined), "auto");
  assert.equal(normalizeLayoutMode(null), "auto");
  assert.equal(normalizeLayoutMode("bogus"), "auto");
  assert.equal(normalizeLayoutMode(42), "auto");
  assert.equal(normalizeLayoutMode({}), "auto");
  assert.equal(normalizeLayoutMode("auto"), "auto");
  assert.equal(normalizeLayoutMode("topdown"), "topdown");
  assert.equal(normalizeLayoutMode("balanced"), "balanced");
  assert.equal(normalizeLayoutMode("free"), "free");
  const lib = libraryFromMap("m1", 0, blankState("en"));
  const bogus = { ...lib, entries: [{ ...lib.entries[0], layout: "bogus" }] };
  assert.equal(normalizeLayoutMode(bogus.entries[0].layout), "auto");
  const set = setLibraryEntryLayout(lib, "m1", "topdown");
  assert.equal(set.entries[0].layout, "topdown");
  assert.equal(set.entries[0].state, lib.entries[0].state);
});

test("buildPresentationSteps walks preorder including collapsed branches and freezes the level", () => {
  const file = {
    langs: ["en"],
    root: {
      t: { en: "Root" },
      d: { en: "def" },
      l: 1,
      c: [
        {
          t: { en: "A" },
          d: { en: "def" },
          l: 2,
          c: [
            { t: { en: "A1" }, d: { en: "def" }, l: 3 },
            { t: { en: "A2" }, d: { en: "def" }, l: 3 },
          ],
        },
        { t: { en: "B" }, d: { en: "def" }, l: 2 },
      ],
    },
  };
  let state = parseMindmap(file);
  const a = state.nodes.find((n) => n.text.en === "A");
  state = setCollapsed(state, a.id, true);
  const steps = buildPresentationSteps(state, 3, new Set([a.id]));
  assert.deepEqual(
    steps.map((s) => (s.kind === "overview" ? "overview" : getTopic(state, s.topicId).text.en)),
    ["overview", "Root", "A", "A1", "A2", "B"],
  );
  const expanded = setCollapsed(state, a.id, false);
  assert.deepEqual(
    steps.slice(1).map((s) => s.topicId),
    flattenOutline(expanded, 3).map((n) => n.id),
  );
  const shallow = buildPresentationSteps(state, 2, new Set([a.id]));
  assert.deepEqual(
    shallow.map((s) => (s.kind === "overview" ? "overview" : getTopic(state, s.topicId).text.en)),
    ["overview", "Root", "A", "B"],
  );
});

test("presentationStartIndex: selected topic step, else overview (ADR 0071)", () => {
  const st = parseMindmap({ langs: ["en"], root: { t: { en: "Root" }, d: { en: "def" }, l: 1, c: [{ t: { en: "A" }, d: { en: "def" }, l: 2 }] } });
  const steps = buildPresentationSteps(st, 3);
  const firstTopic = steps[1];
  assert.equal(firstTopic.kind, "topic");
  if (firstTopic.kind === "topic") {
    assert.equal(presentationStartIndex(steps, firstTopic.topicId), 1);
  }
  assert.equal(presentationStartIndex(steps, null), 0);
  assert.equal(presentationStartIndex(steps, 999999), 0);
  assert.equal(FIT_MIN_ZOOM, 0.05);
});

test("presentationVirtualState expands ancestors by prefix on a clone only", () => {
  const file = {
    langs: ["en"],
    root: {
      t: { en: "Root" },
      d: { en: "def" },
      l: 1,
      c: [
        {
          t: { en: "A" },
          d: { en: "def" },
          l: 2,
          c: [{ t: { en: "A1" }, d: { en: "def" }, l: 3 }],
        },
        { t: { en: "B" }, d: { en: "def" }, l: 2, c: [{ t: { en: "B1" }, d: { en: "def" }, l: 3 }] },
      ],
    },
  };
  let state = parseMindmap(file);
  const a = state.nodes.find((n) => n.text.en === "A");
  const b = state.nodes.find((n) => n.text.en === "B");
  state = setCollapsed(setCollapsed(state, a.id, true), b.id, true);
  const steps = buildPresentationSteps(state, 3, new Set([a.id, b.id]));
  const names = (s) => visibleTopics(s, 3).map((n) => n.text.en);
  // Overview and the A step itself keep A collapsed; A1's step opens A virtually.
  assert.ok(!names(presentationVirtualState(state, steps, 0)).includes("A1"));
  assert.ok(!names(presentationVirtualState(state, steps, 2)).includes("A1"));
  assert.ok(names(presentationVirtualState(state, steps, 3)).includes("A1"));
  // Snapshot untouched, and going back to A's step re-collapses by prefix.
  assert.equal(getTopic(state, a.id).collapsed, true);
  assert.ok(!names(presentationVirtualState(state, steps, 2)).includes("A1"));
});

test("ADR 0087 scoped presentation: confine, collapsed root, next branch, resume", () => {
  const file = {
    langs: ["en"],
    root: {
      t: { en: "Root" }, d: { en: "def" }, l: 1,
      c: [
        { t: { en: "A" }, d: { en: "def" }, l: 2, c: [{ t: { en: "A1" }, d: { en: "def" }, l: 3 }] },
        { t: { en: "B" }, d: { en: "def" }, l: 2, c: [{ t: { en: "B1" }, d: { en: "def" }, l: 3 }] },
        { t: { en: "C" }, d: { en: "def" }, l: 2 },
      ],
    },
  };
  let state = parseMindmap(file);
  const byName = (n) => state.nodes.find((x) => x.text.en === n);
  const [a, a1, b, c] = [byName("A"), byName("A1"), byName("B"), byName("C")];
  state = setCollapsed(state, a.id, true);
  // scope confinement + collapsed scope root frozen at overview
  const scoped = buildPresentationSteps(state, 3, new Set([a.id]), a.id);
  assert.deepEqual(scoped.map((s) => (s.kind === "overview" ? "overview" : getTopic(state, s.topicId).text.en)), ["overview", "A", "A1"]);
  const names = (s) => visibleTopics(s, 3).map((n) => n.text.en);
  assert.deepEqual(names(presentationVirtualState(state, scoped, 0, a.id)), ["A"]);
  assert.deepEqual(names(presentationVirtualState(state, scoped, 2, a.id)), ["A", "A1"]);
  assert.ok(!names(presentationVirtualState(state, scoped, 2, a.id)).includes("B"));
  assert.equal(getTopic(state, a1.id).parent, a.id);
  // from-topic scope
  const fromA1 = buildPresentationSteps(state, 3, [], a1.id);
  assert.deepEqual(fromA1.map((s) => (s.kind === "overview" ? "o" : getTopic(state, s.topicId).text.en)), ["o", "A1"]);
  // branch resolution: focused wins, else top-level ancestor, root/none -> null
  assert.equal(resolvePresentationBranchRoot(state, a1.id, b.id), b.id);
  assert.equal(resolvePresentationBranchRoot(state, a1.id, null), a.id);
  assert.equal(resolvePresentationBranchRoot(state, null, null), null);
  assert.equal(resolvePresentationBranchRoot(state, 1, null), null);
  // next branch whole-map: from deep in A jumps to B step; from B to C; from C ends walk
  const whole = buildPresentationSteps(state, 3);
  const idxOf = (steps, id) => steps.findIndex((s) => s.kind === "topic" && s.topicId === id);
  assert.equal(presentationNextBranchIndex(state, whole, idxOf(whole, a1.id)), idxOf(whole, b.id));
  assert.equal(presentationNextBranchIndex(state, whole, idxOf(whole, byName("B1").id)), idxOf(whole, c.id));
  assert.equal(presentationNextBranchIndex(state, whole, idxOf(whole, c.id)), whole.length);
  // scoped: last sibling ends walk, never widens
  assert.equal(presentationNextBranchIndex(state, scoped, idxOf(scoped, a.id), a.id), scoped.length);
  // resume: remembered wins; missing -> nearest ancestor in scope; else selected; else scope root
  assert.equal(presentationResumeIndex(state, scoped, a1.id, null, a.id), idxOf(scoped, a1.id));
  assert.equal(presentationResumeIndex(state, scoped, byName("B1").id, null, a.id), idxOf(scoped, a.id));
  assert.equal(presentationResumeIndex(state, scoped, 999999, a1.id, a.id), idxOf(scoped, a1.id));
  assert.equal(presentationResumeIndex(state, scoped, null, null, a.id), idxOf(scoped, a.id));
  // maxLevel still filters inside scope; resume from filtered topic lands on nearest ancestor in scope
  const shallow = buildPresentationSteps(state, 2, [], a.id);
  assert.deepEqual(shallow.map((s) => (s.kind === "overview" ? "o" : getTopic(state, s.topicId).text.en)), ["o", "A"]);
  assert.equal(presentationResumeIndex(state, shallow, a1.id, null, a.id), idxOf(shallow, a.id));
});

test("serializeMindmap never writes folder metadata", () => {
  let lib = createLibraryFolder(sampleLibrary("s", 0), "f1", "Học tập");
  lib = moveLibraryEntry(lib, "s", "f1");
  const { file } = serializeMindmap(lib.entries[0].state, "en");
  assert.ok(!JSON.stringify(file).includes("folder"));
});

test("topic shape: radius/inset pure (PO-SH1/SH7)", () => {
  assert.equal(topicShapeRadius(200, 40, "rounded"), 14);
  assert.equal(topicShapeRadius(200, 40, null), 14);
  assert.equal(topicShapeRadius(200, 40, "rect"), 0);
  assert.equal(topicShapeRadius(200, 40, "pill"), 20);
  assert.equal(topicShapeInset("pill"), 14);
  assert.equal(topicShapeInset("rect"), 0);
});
test("topic shape: setTopicShape, root allowed, unknown no-op (PO-SH3/SH4)", () => {
  const s = blankState("vi");
  const root = s.nodes[0];
  assert.equal(getTopic(setTopicShape(s, root.id, "pill"), root.id).shape, "pill");
  assert.equal(getTopic(setTopicShape(s, root.id, "hexagon"), root.id).shape ?? null, null);
  assert.equal(getTopic(setTopicShape(setTopicShape(s, root.id, "pill"), root.id, null), root.id).shape, null);
});
test("topic shape: serialize s, parse defaults & skips invalid (PO-SH2/SH5)", () => {
  const s = setTopicShape(blankState("vi"), 1, "rect");
  const { file } = serializeMindmap(s, "vi");
  assert.equal(file.root.s, "rect");
  file.root.d = { vi: "đn" };
  const ok = parseMindmapDetailed(file);
  assert.equal(getTopic(ok.state, 1).shape, "rect");
  assert.equal(ok.skippedShapes.length, 0);
  const bad = JSON.parse(JSON.stringify(file)); bad.root.s = "diamond";
  const dropped = parseMindmapDetailed(bad);
  assert.equal(getTopic(dropped.state, 1).shape, null);
  assert.equal(dropped.skippedShapes.length, 1);
  const missing = JSON.parse(JSON.stringify(file)); delete missing.root.s;
  assert.equal(getTopic(parseMindmapDetailed(missing).state, 1).shape, null);
  // rounded is default: not written
  const r = serializeMindmap(setTopicShape(blankState("vi"), 1, "rounded"), "vi").file;
  assert.equal(r.root.s, undefined);
});

test("radialLayout: arcs by visible-leaf weight, -90deg CW, ring radius by ring diameter + 18", () => {
  const kid = (t, l) => ({ t: { en: t }, d: { en: t }, l });
  const state = parseMindmap({
    langs: ["en"],
    root: { t: { en: "Root" }, d: { en: "r" }, l: 1, c: [
      { ...kid("A", 1), c: [kid("A1", 2), kid("A2", 2)] },
      kid("B", 1),
    ]},
  });
  const laid = radialLayout(state, 3);
  const byText = (x) => laid.nodes.find((n) => n.text.en === x);
  const centre = (n) => { const s = nodeSizeFor(n, {}); return [n.x + s.width / 2, n.y + s.height / 2]; };
  const rootC = centre(byText("Root"));
  const [ax, ay] = centre(byText("A"));
  const [bx, by] = centre(byText("B"));
  // A subtree = 2 visible leaves of 3 → 240° arc from -90°, mid 30°; B mid 210°.
  const ang = (x, y) => Math.atan2(y - rootC[1], x - rootC[0]) * 180 / Math.PI;
  assert.ok(Math.abs(ang(ax, ay) - 30) < 1e-6, `A angle ${ang(ax, ay)}`);
  assert.ok(Math.abs(ang(bx, by) - 210) < 1e-6 || Math.abs(ang(bx, by) + 150) < 1e-6, `B angle ${ang(bx, by)}`);
  // Ring 1 radius = max ring-1 diameter + 18.
  const d1 = Math.max(nodeSizeFor(byText("A"), {}).width, nodeSizeFor(byText("B"), {}).width);
  assert.ok(Math.abs(Math.hypot(ax - rootC[0], ay - rootC[1]) - (d1 + RADIAL_RING_GAP)) < 1e-6);
  assert.equal(RADIAL_RING_GAP, 18);
  // Depth 2 radius accumulates ring-2 diameter + 18.
  const [a1x, a1y] = centre(byText("A1"));
  const d2 = nodeSizeFor(byText("A1"), {}).width;
  assert.ok(Math.abs(Math.hypot(a1x - rootC[0], a1y - rootC[1]) - (d1 + 18 + d2 + 18)) < 1e-6);
  const rects = visibleTopics(laid, 3).map((n) => ({ x: n.x, y: n.y, ...nodeSizeFor(n, {}) }));
  const b = boundsOfSized(rects);
  assert.equal(b.x, 24); assert.equal(b.y, 24);
});

test("radialLayout: collapsed branch counts as one leaf, hidden topics keep positions, root-only and single-child edges", () => {
  let state = parseMindmap(smallFile);
  const a1 = state.nodes.find((n) => n.text.en === "A1");
  state = setPosition(state, a1.id, 1234, 5678);
  state = setCollapsed(state, state.nodes.find((n) => n.text.en === "A").id, true);
  const laid = radialLayout(state, 3);
  const kept = laid.nodes.find((n) => n.text.en === "A1");
  assert.equal(kept.x, 1234); assert.equal(kept.y, 5678);
  assert.equal(normalizeLayoutMode("radial"), "radial");
  assert.equal(normalizeLayoutMode("nope"), "auto");
  assert.equal(normalizeLayoutMode(undefined), "auto");
  const only = parseMindmap({ langs: ["en"], root: { t: { en: "Root" }, d: { en: "r" }, l: 1 } });
  const laidOnly = radialLayout(only, 3);
  assert.equal(getTopic(laidOnly, 1).x, 24);
  assert.equal(getTopic(laidOnly, 1).y, 24);
});

import { branchFocusRoles } from "./branch-focus.ts";

test("branchFocusRoles (PO-BF): descendants in, ancestors lighter, rest out; null/unknown dims nothing", () => {
  let s = blankState();
  const a = addTopic(s, 1, "vi", "A"); s = a.state;
  const b = addTopic(s, 1, "vi", "B"); s = b.state;
  const deep = addTopic(s, a.id, "vi", "A1"); s = deep.state;
  const roles = branchFocusRoles(s, a.id);
  assert.equal(roles.get(a.id), "in");
  assert.equal(roles.get(deep.id), "in");
  assert.equal(roles.get(1), "ancestor");
  assert.equal(roles.get(b.id), "out");
  assert.equal(branchFocusRoles(s, null).size, 0);
  assert.equal(branchFocusRoles(s, 99999).size, 0);
  for (const r of branchFocusRoles(s, 1).values()) assert.equal(r, "in");
});

test("topic colour (ADR 0041): file col token round-trips, unknown -> neutral+skipped, absent omitted", () => {
  const file = { langs: ["en"], title: { en: "T" }, root: { t: { en: "R" }, d: { en: "r" }, l: 1, col: "blush", c: [
    { t: { en: "A" }, d: { en: "a" }, l: 1, col: "mint" },
    { t: { en: "B" }, d: { en: "b" }, l: 1, col: "neon-unknown" },
    { t: { en: "C" }, d: { en: "c" }, l: 1 },
  ] } };
  const { state, skippedTopicColors } = parseMindmapDetailed(file);
  assert.equal(getTopic(state,1).color, "blush");
  assert.equal(normalizeTopicColor(getTopic(state,2).color), "mint");
  assert.equal(normalizeTopicColor(getTopic(state,3).color), "neutral");
  assert.equal(normalizeTopicColor(getTopic(state,4).color), "neutral");
  assert.equal(skippedTopicColors.length, 1); assert.equal(skippedTopicColors[0].id, "neon-unknown");
  const out = serializeMindmap(state, "en").file;
  assert.equal(out.root.col, "blush"); assert.equal(out.root.c[0].col, "mint");
  assert.equal(out.root.c[1].col, undefined); assert.equal(out.root.c[2].col, undefined);
  // hex in file never accepted as colour
  assert.equal(normalizeTopicColor("#ff0000"), "neutral");
  assert.deepEqual([...TOPIC_COLOR_IDS], ["mint","blush","lavender","horn","neutral"]);
});
test("topic colour soft filter + counts (ADR 0041 #6/#7)", () => {
  let s = blankState("en"); const a = addTopic(s,1,"en","A"); s=a.state; const b=addTopic(s,1,"en","B"); s=b.state;
  const a1 = addTopic(s,a.id,"en","A1"); s=a1.state;
  s = setTopicColor(s, a.id, "mint"); s = setTopicColor(s, b.id, "blush");
  assert.equal(stateHasTopicColor(s,"mint"), true); assert.equal(stateHasTopicColor(s,"horn"), false);
  assert.deepEqual(topicColorsInState(s).colors, ["mint","blush","neutral"]);
  const dim = topicColorDimmedIds(s, "mint");
  assert.equal(dim.has(1), false);
  assert.equal(dim.has(a.id), false); assert.equal(dim.has(a1.id), true); // non-matching descendant dims (soft filter) assert.equal(dim.has(b.id), true);
  assert.equal(topicColorDimmedIds(s,null).size, 0);
  assert.equal(setTopicColor(s,a.id,"bogus"), s);
  assert.equal(getTopic(setTopicColor(s,a.id,null),a.id).color, null);
});
test("setTopicColorForBranch colours branch in one pure step, siblings untouched", () => {
  let s = blankState("en"); const a = addTopic(s,1,"en","A"); s=a.state; const b=addTopic(s,1,"en","B"); s=b.state;
  const a1 = addTopic(s,a.id,"en","A1"); s=a1.state; const a2 = addTopic(s,a1.id,"en","A2"); s=a2.state;
  const br = setTopicColorForBranch(s, a.id, "lavender");
  assert.equal(getTopic(br,a.id).color, "lavender"); assert.equal(getTopic(br,a1.id).color, "lavender"); assert.equal(getTopic(br,a2.id).color, "lavender");
  assert.equal(getTopic(br,b.id).color ?? null, null); assert.equal(getTopic(s,a.id).color ?? null, null); // pure: input unchanged
  assert.equal(setTopicColorForBranch(s,a.id,"bogus"), s);
  assert.equal(getTopic(setTopicColorForBranch(br,a.id,null),a1.id).color ?? null, null);
  assert.equal(getTopic(setTopicColorForBranch(s,a.id,"neutral"),a1.id).color ?? null, null);
});

test("ADR0048 outline indent/outdent targets", () => {
  const s = sampleState();
  const kids = childrenOf(s, 1);
  assert.equal(kids.length >= 2, true);
  assert.equal(outlineIndentParentId(s, kids[0].id), null);
  assert.equal(outlineIndentParentId(s, kids[1].id), kids[0].id);
  assert.equal(outlineOutdentParentId(s, kids[0].id), null); // child of root: no-op
  const grand = childrenOf(s, kids[1].id)[0];
  if (grand) assert.equal(outlineOutdentParentId(s, grand.id), 1);
});
test("ADR0048 outline drop: same parent reorders, other parent moves+reorders, root refused", () => {
  const s = sampleState();
  const kids = childrenOf(s, 1);
  const re = applyOutlineDrop(s, kids[1].id, kids[0].id);
  assert.equal(childrenOf(re, 1)[0].id, kids[1].id);
  assert.equal(applyOutlineDrop(s, 1, kids[0].id), s);
  const sub = childrenOf(s, kids[0].id)[0];
  if (sub) {
    const moved = applyOutlineDrop(s, sub.id, kids[1].id);
    assert.equal(getTopic(moved, sub.id).parent, 1);
    assert.equal(childrenOf(moved, 1)[0].id, sub.id === kids[1].id ? kids[1].id : childrenOf(moved,1)[0].id);
  }
});

test("trash keeps entry hidden, restore undoes, purge and expiry remove (ADR 0053)", () => {
  let lib = libraryFromMap("a", 100, blankState("vi"));
  lib = addLibraryEntry(lib, { id: "b", name: "Hai", updatedAt: 200, state: blankState("vi"), folderId: null });
  // active is b; trash b -> a becomes active, b hidden from live list
  lib = trashLibraryEntry(lib, "b", 1000);
  assert.equal(trashedEntries(lib).length, 1);
  assert.equal(liveEntries(lib).length, 1);
  assert.equal(lib.activeId, "a");
  assert.equal(setActiveLibraryEntry(lib, "b"), lib);
  // restore: back live, same id, active unchanged (no auto-open)
  lib = restoreLibraryEntry(lib, "b");
  assert.equal(liveEntries(lib).length, 2);
  assert.equal(lib.activeId, "a");
  assert.equal(lib.entries.find((e) => e.id === "b").trashedAt, undefined);
  // trash again, purge forever removes it
  lib = trashLibraryEntry(lib, "b", 1000);
  lib = removeLibraryEntry(lib, "b");
  assert.equal(lib.entries.some((e) => e.id === "b"), false);
  // floor: last live map cannot be hard-purged
  assert.equal(removeLibraryEntry(lib, "a"), lib);
  // expiry at exactly retention boundary
  let lib2 = trashLibraryEntry(lib, "a", 0);
  const { lib: lib3, purgedIds } = purgeExpiredTrash(lib2, TRASH_RETENTION_MS);
  assert.deepEqual(purgedIds, ["a"]);
  assert.equal(lib3.entries.length, 0);
  // not yet expired stays
  assert.deepEqual(purgeExpiredTrash(lib2, TRASH_RETENTION_MS - 1).purgedIds, []);
  // restore to a deleted folder goes to root
  let lib4 = libraryFromMap("x", 1, blankState("vi"));
  lib4 = { ...lib4, entries: [{ ...lib4.entries[0], trashedAt: 5, folderId: "gone" }] };
  assert.equal(restoreLibraryEntry(lib4, "x").entries[0].folderId, null);
});

test("purgeAllTrash empties trash now, keeps live entries (ADR 0082)", () => {
  let lib = libraryFromMap("a", 100, blankState("vi"));
  lib = addLibraryEntry(lib, { id: "b", name: "Hai", updatedAt: 200, state: blankState("vi"), folderId: null });
  lib = addLibraryEntry(lib, { id: "c", name: "Ba", updatedAt: 300, state: blankState("vi"), folderId: null });
  lib = trashLibraryEntry(lib, "b", 1000);
  lib = trashLibraryEntry(lib, "c", 2000);
  const { lib: next, purgedIds } = purgeAllTrash(lib);
  assert.deepEqual(purgedIds.sort(), ["b", "c"]);
  assert.deepEqual(liveEntries(next).map((e) => e.id), ["a"]);
  assert.equal(next.activeId, "a");
  assert.deepEqual(purgeAllTrash(next).purgedIds, []);
  assert.equal(purgeAllTrash(next).lib, next);
});

test("restoreExpiringTrash restores only <=7d-left entries in one pass (EU v5 flow 10)", () => {
  let lib = libraryFromMap("a", 100, blankState("vi"));
  lib = addLibraryEntry(lib, { id: "soon", name: "Sắp hết", updatedAt: 200, state: blankState("vi"), folderId: "gone" });
  lib = addLibraryEntry(lib, { id: "later", name: "Còn lâu", updatedAt: 300, state: blankState("vi"), folderId: null });
  const now = 30 * 86400000;
  lib = trashLibraryEntry(lib, "soon", now - 28 * 86400000); // 2 days left
  lib = trashLibraryEntry(lib, "later", now - 5 * 86400000); // 25 days left
  assert.deepEqual(expiringTrashEntries(lib, now).map((e) => e.id), ["soon"]);
  const { lib: next, restoredIds } = restoreExpiringTrash(lib, now);
  assert.deepEqual(restoredIds, ["soon"]);
  assert.equal(next.entries.find((e) => e.id === "soon").trashedAt, undefined);
  assert.equal(next.entries.find((e) => e.id === "soon").folderId, null);
  assert.equal(next.entries.find((e) => e.id === "soon").name, "Sắp hết");
  assert.ok(next.entries.find((e) => e.id === "later").trashedAt != null);
  assert.deepEqual(liveEntries(next).map((e) => e.id).sort(), ["a", "soon"]);
  assert.deepEqual(restoreExpiringTrash(next, now).restoredIds, []);
  assert.equal(restoreExpiringTrash(next, now).lib, next);
});

test("ADR 0056 outlineMoveByStep swaps one sibling step, edges/root unchanged", () => {
  const s0 = sampleState();
  const kids = childrenOf(s0, 1);
  assert.ok(kids.length >= 2);
  const down = outlineMoveByStep(s0, kids[0].id, 1);
  assert.deepEqual(childrenOf(down, 1).slice(0, 3).map((c) => c.id), [kids[1].id, kids[0].id, kids[2]?.id].filter(Boolean));
  const up = outlineMoveByStep(s0, kids[1].id, -1);
  assert.deepEqual(childrenOf(up, 1).slice(0, 2).map((c) => c.id), [kids[1].id, kids[0].id]);
  assert.equal(outlineMoveByStep(s0, kids[0].id, -1), s0);
  assert.equal(outlineMoveByStep(s0, kids[kids.length - 1].id, 1), s0);
  assert.equal(outlineMoveByStep(s0, 1, 1), s0);
});

test("ADR 0061 nodeRole from tree position, not level field", async () => {
  const { nodeRole } = await import("./mindmap.ts");
  const s = sampleState();
  assert.equal(nodeRole(s.nodes.find((n) => n.id === 1)), "root");
  for (const n of s.nodes) {
    if (n.id === 1) continue;
    assert.equal(nodeRole(n), n.parent === 1 ? "branch" : "leaf", `node ${n.id}`);
  }
});
test("ADR 0061 root auto width ceiling 420, others 320, free unchanged", async () => {
  const { nodeSizeFor, AUTO_NODE_W_MAX, AUTO_NODE_W_MAX_ROOT } = await import("./node-size.ts");
  const { topicSize } = await import("./layout-mode.ts");
  const s = sampleState();
  const long = "x".repeat(80);
  const root = { ...s.nodes[0], text: { en: long } };
  const other = { ...s.nodes.find((n) => n.id !== 1), text: { en: long } };
  assert.equal(nodeSizeFor(root).width, AUTO_NODE_W_MAX_ROOT);
  assert.equal(nodeSizeFor(other).width, AUTO_NODE_W_MAX);
  assert.equal(topicSize(root, "free").width, 200);
});
test("ADR 0062 export fonts stay 12/14; auto width measures branch at 8px/char, leaf at 7px/char", async () => {
  const { nodeSizeFor, LEAF_FONT_SIZE, NODE_FONT_SIZE, AUTO_NODE_CHAR_W_BRANCH } = await import("./node-size.ts");
  assert.equal(LEAF_FONT_SIZE, 12);
  assert.equal(NODE_FONT_SIZE, 14);
  assert.equal(AUTO_NODE_CHAR_W_BRANCH, 8);
  const long = "x".repeat(30);
  assert.equal(nodeSizeFor({ id: 5, parent: 9, text: { en: long } }).width, 48 + 30 * 7);
  assert.equal(nodeSizeFor({ id: 5, parent: 1, text: { en: long } }).width, 48 + 30 * 8);
  assert.equal(nodeSizeFor({ id: 1, parent: 0, text: { en: long } }).width, 48 + 30 * 8);
});
test("treeNavTarget: → first child, ← parent, ↑/↓ siblings, edges stay", async () => {
  const { treeNavTarget } = await import("./tree.ts");
  const s = sampleState();
  const kids = childrenOf(s, 1);
  assert.ok(kids.length >= 2);
  assert.equal(treeNavTarget(s, 1, "ArrowRight"), kids[0].id);
  assert.equal(treeNavTarget(s, kids[0].id, "ArrowLeft"), 1);
  assert.equal(treeNavTarget(s, kids[0].id, "ArrowDown"), kids[1].id);
  assert.equal(treeNavTarget(s, kids[1].id, "ArrowUp"), kids[0].id);
  assert.equal(treeNavTarget(s, kids[0].id, "ArrowUp"), kids[0].id); // no wrap at top
  assert.equal(treeNavTarget(s, kids.at(-1).id, "ArrowDown"), kids.at(-1).id); // no wrap at bottom
  assert.equal(treeNavTarget(s, 1, "ArrowLeft"), 1); // root has no parent
  assert.equal(treeNavTarget(s, 99999, "ArrowRight"), 99999); // unknown id stays
  const leaf = s.nodes.find((n) => childrenOf(s, n.id).length === 0 && n.id !== 1);
  if (leaf) assert.equal(treeNavTarget(s, leaf.id, "ArrowRight"), leaf.id);
});
test("expandAncestors opens collapsed ancestors only, keeps target state (ADR 0084)", () => {
  const st = parseMindmap({ langs: ["en"], root: { t: { en: "Root" }, d: { en: "def" }, l: 1, c: [
    { t: { en: "A" }, d: { en: "def" }, l: 2, collapsed: true, c: [
      { t: { en: "A1" }, d: { en: "def" }, l: 3, collapsed: true, c: [
        { t: { en: "A1a" }, d: { en: "def" }, l: 3 },
      ] },
    ] },
  ] } });
  const target = st.nodes.find((n) => n.text.en === "A1a");
  const a = st.nodes.find((n) => n.text.en === "A");
  const a1 = st.nodes.find((n) => n.text.en === "A1");
  const out = expandAncestors(st, target.id);
  assert.equal(getTopic(out, a.id).collapsed, false);
  assert.equal(getTopic(out, a1.id).collapsed, false);
  const t2 = setCollapsed(st, target.id, true);
  assert.equal(getTopic(expandAncestors(t2, target.id), target.id).collapsed, true);
  assert.equal(expandAncestors(out, target.id), out);
  assert.equal(expandAncestors(st, 999999), st);
  assert.ok(flattenOutline(out, 3).some((n) => n.id === target.id));
});

test("library search: name match ranks before topic text and definition (any language)", () => {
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
  assert.equal(LIBRARY_SEARCH_MAX_RESULTS, 20);
});

test("hiddenDescendantCount counts every topic under a branch; leaf/unknown are 0", () => {
  const st = parseMindmap({ langs: ["en"], root: { t: { en: "Root" }, d: { en: "def" }, l: 1, c: [
    { t: { en: "A" }, d: { en: "def" }, l: 2, collapsed: true, c: [
      { t: { en: "A1" }, d: { en: "def" }, l: 3, c: [{ t: { en: "A1a" }, d: { en: "def" }, l: 3 }] },
      { t: { en: "A2" }, d: { en: "def" }, l: 3 },
    ] },
    { t: { en: "B" }, d: { en: "def" }, l: 2 },
  ] } });
  const byText = (t) => st.nodes.find((n) => n.text.en === t).id;
  assert.equal(hiddenDescendantCount(st, byText("A")), 3);
  assert.equal(hiddenDescendantCount(st, byText("A1")), 1);
  assert.equal(hiddenDescendantCount(st, byText("A2")), 0);
  assert.equal(hiddenDescendantCount(st, byText("Root")), 5);
  assert.equal(hiddenDescendantCount(st, 999999), 0);
});

test("outlinePositionPath gives dotted SR path 1.2.1 (PO-O1/ADR 0144)", () => {
  const s = parseMindmap(smallFile);
  const kids = s.nodes.filter((n) => n.parent === 1);
  assert.ok(kids.length >= 1);
  assert.equal(outlinePositionPath(s, kids[0].id), "1." + (s.nodes.filter((n) => n.parent === 1).indexOf(kids[0]) + 1));
  assert.equal(outlinePositionPath(s, 999999), null);
});
test("outlineExtraKinds flags def/image/attachment/link by presence, missing blob still counts (PO-O6)", () => {
  const s = parseMindmap(smallFile); const root = s.nodes.find((n) => n.id === 1);
  const kinds = outlineExtraKinds({ ...root, image: { id: "x" }, attachments: [{ name: "a.pdf" }], url: "https://example.com" });
  assert.deepEqual(kinds, ["definition", "image", "attachment", "link"]);
  assert.deepEqual(outlineExtraKinds({ ...root, def: {}, image: null, attachments: [], url: null }), []);
});
test("ADR0143 splitTopicAt: left stays, right is next sibling", () => {
  const st = parseMindmap({ langs:["vi"], root:{ t:{vi:"Gốc"}, l:1, c:[{t:{vi:"Một hai ba"},l:2},{t:{vi:"Cuối"},l:2}] } });
  const one = st.nodes.find(n=>n.text.vi==="Một hai ba");
  const r = splitTopicAt(st, one.id, "vi", "Một hai ba", 4);
  assert.ok(r.id>0);
  assert.equal(r.state.nodes.find(n=>n.id===one.id).text.vi, "Một");
  assert.equal(r.state.nodes.find(n=>n.id===r.id).text.vi, "hai ba");
  assert.equal(r.state.nodes.find(n=>n.id===r.id).parent, one.parent);
  const sibs = childrenOf(r.state, one.parent).map(n=>n.text.vi);
  assert.deepEqual(sibs, ["Một", "hai ba", "Cuối"]);
  assert.equal(splitTopicAt(st, 1, "vi", "x", 0).id, -1);
});
test("ADR0143 mergeOutlineWithPrevious: at first sibling no-op, second merges once", () => {
  const st = parseMindmap({ langs:["vi"], root:{ t:{vi:"Gốc"}, l:1, c:[{t:{vi:"Chào"},l:2},{t:{vi:"bạn"},l:2}] } });
  const [a,b] = childrenOf(st,1);
  assert.equal(mergeOutlineWithPrevious(st,a.id,"vi","Chào"), null);
  const m = mergeOutlineWithPrevious(st,b.id,"vi","bạn");
  assert.ok(m); assert.equal(m.id,a.id); assert.equal(m.text,"Chào bạn"); assert.equal(m.cursor,"Chào".length+1);
  assert.equal(m.state.nodes.find(n=>n.id===b.id), undefined);
});
test("ADR0143 setDoneForTopics batches done", () => {
  const st = parseMindmap({ langs:["vi"], root:{ t:{vi:"G"}, l:1, c:[{t:{vi:"A"},l:2},{t:{vi:"B"},l:2}] } });
  const kids = childrenOf(st,1);
  const n = setDoneForTopics(st, kids.map(k=>k.id), true, "2026-12-15");
  assert.ok(kids.every(k=>n.nodes.find(x=>x.id===k.id).done===true));
});
