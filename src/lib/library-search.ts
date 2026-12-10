// ADR 0097 slice 10: library-search / search-scoring extracted verbatim from ./mindmap.ts
// (foldForSearch, LIBRARY_SEARCH_MAX_RESULTS, librarySearchRank, foldWithMap,
// highlightIntervals). Behaviour unchanged; ./mindmap.ts imports and re-exports
// them temporarily until the barrel-removal slice.

import type { LibraryEntry } from "./mindmap.ts";

/** Fold a string for outline search: đ→d, strip accents (NFD), lowercase. */
export function foldForSearch(value: string): string {
  return foldWithMap(value).folded;
}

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

export function foldWithMap(value: string): { folded: string; starts: number[]; ends: number[] } {
  let folded = "";
  const starts: number[] = [];
  const ends: number[] = [];
  let i = 0;
  for (const cp of value) {
    const base = cp
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
    for (const ch of base.toLowerCase()) {
      folded += ch;
      starts.push(i);
      ends.push(i + cp.length);
    }
    i += cp.length;
  }
  return { folded, starts, ends };
}

/**
 * Intervals [start, end) in the original string covered by every occurrence
 * of the folded query in the folded text, merged when overlapping.
 */
export function highlightIntervals(text: string, foldedQuery: string): [number, number][] {
  if (!foldedQuery) return [];
  const { folded, starts, ends } = foldWithMap(text);
  const raw: [number, number][] = [];
  let from = 0;
  for (;;) {
    const at = folded.indexOf(foldedQuery, from);
    if (at < 0) break;
    raw.push([starts[at], ends[at + foldedQuery.length - 1]]);
    from = at + 1;
  }
  const merged: [number, number][] = [];
  for (const iv of raw) {
    const last = merged[merged.length - 1];
    if (last && iv[0] <= last[1]) last[1] = Math.max(last[1], iv[1]);
    else merged.push([...iv]);
  }
  return merged;
}
