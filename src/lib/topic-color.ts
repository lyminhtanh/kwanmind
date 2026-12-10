// ADR 0097 slice 12: topic-colour helpers extracted verbatim from ./mindmap.ts
// (TOPIC_COLOR_IDS/TopicColor/DEFAULT_TOPIC_COLOR/normalizeTopicColor/
// topicColorsInState/topicColorDimmedIds/stateHasTopicColor).
// Behaviour unchanged; ./mindmap.ts imports and re-exports them temporarily
// until the barrel-removal slice.

import { childrenOf } from "./tree.ts";
import type { MapState, Topic } from "./mindmap.ts";

/** Nhãn màu Chủ đề (ADR 0042): semantic token in the File ("col"), never hex. */
export const TOPIC_COLOR_IDS = ["mint", "blush", "lavender", "horn", "neutral"] as const;
export type TopicColor = (typeof TOPIC_COLOR_IDS)[number];
export const DEFAULT_TOPIC_COLOR: TopicColor = "neutral";
export function normalizeTopicColor(value: unknown): TopicColor {
  return typeof value === "string" && (TOPIC_COLOR_IDS as readonly string[]).includes(value)
    ? (value as TopicColor)
    : DEFAULT_TOPIC_COLOR;
}
export interface TopicColorCounts { colors: TopicColor[]; counts: Partial<Record<TopicColor, number>> }
export function topicColorsInState(state: MapState): TopicColorCounts {
  const counts: Partial<Record<TopicColor, number>> = {};
  for (const n of state.nodes) { const c = normalizeTopicColor(n.color); counts[c] = (counts[c] ?? 0) + 1; }
  return { colors: TOPIC_COLOR_IDS.filter((c) => counts[c]), counts };
}
/** Soft filter (ADR 0041 #6): ids dimmed for a colour filter — a topic is
 *  kept when it or any descendant matches; others (and their subtrees) dim. */
export function topicColorDimmedIds(state: MapState, filter: TopicColor | null): Set<number> {
  const dimmed = new Set<number>();
  if (!filter) return dimmed;
  const matchesSubtree = (n: Topic): boolean =>
    normalizeTopicColor(n.color) === filter || childrenOf(state, n.id).some(matchesSubtree);
  const walk = (n: Topic, ancestorDimmed: boolean) => {
    const dim = ancestorDimmed || !matchesSubtree(n);
    if (dim) dimmed.add(n.id);
    for (const c of childrenOf(state, n.id)) walk(c, dim);
  };
  for (const n of state.nodes.filter((x) => x.parent === 0)) walk(n, false);
  return dimmed;
}
export function stateHasTopicColor(state: MapState, color: TopicColor): boolean {
  return state.nodes.some((n) => normalizeTopicColor(n.color) === color);
}
