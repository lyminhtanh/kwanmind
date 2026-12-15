// Pure outline text/PDF content model (PO-O4/O10): MapState in, lines out.
// Collapsed and over-cap topics are excluded exactly like the Dàn ý view
// (flattenOutline), so an exported outline never shows hidden rows.
import { flattenOutline } from "./outline-flatten.ts";
import { normalizeTopicColor, type TopicColor } from "./topic-color.ts";
import type { MapState, Topic } from "./types.ts";

export interface OutlineExportOptions {
  lang: string;
  maxLevel: number;
  includeDef?: boolean;
  includeColor?: boolean;
  /** Localized Nhãn màu label per color id (host strings). */
  colorLabelOf?: (color: TopicColor) => string;
}

export interface OutlineExportLine {
  id: number;
  depth: number; // topic.level (root = 1-ish per file levels)
  indent: number; // depth below the first visible topic, >= 0
  text: string;
  def?: string;
  color?: TopicColor;
  colorLabel?: string;
}

export function countOutlineHiddenByLevel(state: MapState, maxLevel: number): number {
  return state.nodes.filter((n) => n.level > maxLevel).length;
}

export function buildOutlineLines(state: MapState, opts: OutlineExportOptions): OutlineExportLine[] {
  const topics = flattenOutline(state, opts.maxLevel, false);
  if (!topics.length) return [];
  const base = Math.min(...topics.map((t) => t.level));
  return topics.map((n) => {
    const color = normalizeTopicColor(n.color);
    const defRaw = opts.includeDef ? (n.def?.[opts.lang] ?? Object.values(n.def ?? {})[0] ?? "").trim() : "";
    return {
      id: n.id,
      depth: n.level,
      indent: Math.max(0, n.level - base),
      text: (n.text[opts.lang] ?? Object.values(n.text)[0] ?? "").trim(),
      ...(defRaw ? { def: defRaw } : {}),
      ...(opts.includeColor && color !== "neutral"
        ? { color, colorLabel: opts.colorLabelOf?.(color) ?? color }
        : {}),
    };
  });
}

/** PO-O4 row media state: a topic may reference an image whose blob lives
 *  only in this device's media store (ADR 0038). */
export type OutlineImageState = "none" | "present" | "missing-blob";
export function outlineImageState(topic: Pick<Topic, "image">, imageUrls: Record<string, string>): OutlineImageState {
  if (!topic.image) return "none";
  return imageUrls?.[topic.image.ref] ? "present" : "missing-blob";
}
