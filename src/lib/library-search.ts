// ADR 0097 slice 10: library-search / search-scoring extracted from ./mindmap.ts
// (LIBRARY_SEARCH_MAX_RESULTS, librarySearchRank). Behaviour unchanged;
// ./mindmap.ts imports and re-exports them temporarily until the barrel-removal slice.
//
// foldForSearch / foldWithMap / highlightIntervals are NOT defined here: their
// single definition lives in ./outline-search.ts (ADR 0097 slice 9, PR #302).
// They are re-exported below so existing direct imports from this module keep
// resolving to that same binding.

import type { LibraryEntry } from "./library.ts";

import { foldForSearch } from "./outline-search.ts";

export { foldForSearch, highlightIntervals } from "./outline-search.ts";

/** Max Bản đồ shown for one Thư viện search (content matches can be many). */
export const LIBRARY_SEARCH_MAX_RESULTS = 20;

/**
 * Rank one Thư viện entry against an already-folded query:
 * 0 = map name matches, 1 = a Chủ đề text (any language) matches,
 * 2 = a Định nghĩa (any language) matches, -1 = no match.
 * Name matches always rank ahead of content matches.
 */
export function librarySearchRank(
  entry: Pick<LibraryEntry, "name" | "state">,
  foldedQuery: string,
): 0 | 1 | 2 | -1 {
  if (!foldedQuery) return 0;
  if (foldForSearch(entry.name).includes(foldedQuery)) return 0;
  let defMatch = false;
  for (const n of entry.state.nodes) {
    for (const v of Object.values(n.text ?? {})) {
      if (v && foldForSearch(v).includes(foldedQuery)) return 1;
    }
    if (!defMatch) {
      for (const v of Object.values(n.def ?? {})) {
        if (v && foldForSearch(v).includes(foldedQuery)) { defMatch = true; break; }
      }
    }
  }
  return defMatch ? 2 : -1;
}
