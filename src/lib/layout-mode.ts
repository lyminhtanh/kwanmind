// ADR 0097 slices 13+15: layout-mode + topicSize + ROOT_LAYOUT_GAP
// extracted verbatim from ./mindmap.ts. Behaviour
// unchanged; ./mindmap.ts imports and re-exports them temporarily until
// the barrel-removal slice. Avoids the topic-color (#305) and library
// (#306) regions being edited in open PRs.

import type { Topic } from "./mindmap.ts";
import { NODE_W } from "./mindmap.ts";
import { EDIT_ACTIONS_H, EDIT_NODE_MIN_W, NODE_H, nodeSizeFor, type NodeSize, type NodeSizeOptions } from "./node-size.ts";
import { NODE_IMAGE_H } from "./node-media.ts";

/** Per-Bản-đồ arrangement (PO-LAY, ADR 0030): "auto" is the existing
 *  left-to-right Bố cục tự động, "topdown" its transpose, "free" the
 *  fixed-size Bố cục tự do. View metadata on this device only — never in
 *  a File bản đồ. */
export type LayoutMode = "auto" | "topdown" | "balanced" | "radial" | "free";

/** Sanitize a stored layout value: absent/unknown → "auto", never throws. */
export function normalizeLayoutMode(value: unknown): LayoutMode {
  return value === "topdown" || value === "balanced" || value === "radial" || value === "free" || value === "auto"
    ? value
    : "auto";
}

/** Size of a node in the arrangement being viewed: derived in Bố cục tự
 *  động (both directions), the fixed NODE_W×NODE_H in Bố cục tự do. */
export function topicSize(
  topic: Topic,
  mode: LayoutMode,
  opts: NodeSizeOptions = {},
): NodeSize {
  if (mode === "free") { const ih = topic.image ? NODE_IMAGE_H : 0; const ew = opts.editing ? Math.max(NODE_W, EDIT_NODE_MIN_W) : NODE_W; const eh = (opts.editing ? EDIT_ACTIONS_H : 0) + ih; return eh ? { width: ew, height: NODE_H + eh, lines: 1, subLines: 0, ...(ih ? { imageHeight: ih } : {}) } : { width: ew, height: NODE_H, lines: 1, subLines: 0 }; }
  return nodeSizeFor(topic, opts);
}

/** Gap between separate root trees in a multi-root layout (ADR 0068). */
export const ROOT_LAYOUT_GAP = 72;
