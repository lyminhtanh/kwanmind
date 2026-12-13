// ADR 0097 slice 7: node text-measurement extracted verbatim from ./mindmap.ts
// (font-size/AUTO_NODE_* constants, wrapLines, nodeSizeFor). Behaviour unchanged;
// ./mindmap.ts imports and re-exports them temporarily until the barrel-removal slice.
// Avoids the fit/zoom region owned by PR #292 (feat/0097-split-slice6).

import type { Topic } from "./types.ts";
import { NODE_IMAGE_H } from "./node-media.ts";

export const NODE_H = 38;

/** Bố cục tự động node sizing (PO-CV, ADR 0022): width from the longest
 *  line of the primary text at 7px/char over a 48px base, clamped to
 *  [200, 320]; depth columns start 48px after the widest node of the
 *  previous column. Bố cục tự do keeps NODE_W/NODE_H exactly. */
export const AUTO_NODE_W_MIN = 200;
export const AUTO_NODE_W_MAX = 320;
/** ADR 0061: root (id 1) may stretch wider in auto-like layouts so its
 *  label is less often truncated; still clamped + ellipsised, never unbounded. */
export const AUTO_NODE_W_MAX_ROOT = 420;

/** Leaf primary font in exports ONLY (ADR 0066): screen leaf is 14px via
 *  --text-node-leaf; export keeps 12px on purpose (print density). */
export const LEAF_FONT_SIZE = 12;
export const NODE_FONT_SIZE = 14;
export const AUTO_NODE_CHAR_W = 7;
/** ADR 0066: screen branch/root are 16px, so their auto-width measure uses
 *  a wider per-char estimate than leaf (14px screen / 12px export). */
export const AUTO_NODE_CHAR_W_BRANCH = 8;
export const AUTO_NODE_BASE_W = 48;
export const AUTO_NODE_GAP_X = 48;
export const AUTO_NODE_GAP_Y = 18;
export const AUTO_NODE_LINE_H = 18;
export const AUTO_NODE_SUB_H = 14;
export const AUTO_NODE_MAX_LINES = 3;
/** ADR 0116: extra width (px) added to leaf nodes when the active preset
 *  locks leafPad8 on (BranchStyle.leafPad8). Applied AFTER the auto width
 *  clamp, so a leaf grows by exactly this much; line wrapping/height are
 *  measured on the unpadded width, so height never changes. */
export const LEAF_PAD_W = 8;

export interface NodeSizeOptions {
  /** True when this topic's parent is a root (ADR 0068 branch sizing for
   *  secondary-root children); callers with state should pass it. */
  parentIsRoot?: boolean;
  primaryLang?: string;
  secondLang?: string | null;
  showSecond?: boolean;
  /** The topic currently being edited inline: reserve room for the textarea
   *  plus the 2-row edit-action grid so the growing editor does not spill
   *  over neighbouring topics (the layout slot grows with it, temporarily). */
  editing?: boolean;
  /** ADR 0116: preset-locked (BranchStyle.leafPad8) — when true AND isLeaf,
   *  the measured width grows by LEAF_PAD_W. Absent/false = no pad (all
   *  original presets, and every caller that does not thread it). */
  leafPad?: boolean;
  /** ADR 0119: preset-locked (BranchStyle.subtitleWrap2) — when true and a
   *  subtitle is shown, it may occupy a second line (height +AUTO_NODE_SUB_H
   *  only when it actually wraps). Absent/false = exactly 1 line as before. */
  subtitleWrap2?: boolean;
  /** True when the topic has no children in the full topic set (the same
   *  leaf test isLabelOnLine uses); a collapsed parent is NOT a leaf. */
  isLeaf?: boolean;
  /** Canvas zoom when editing: action buttons are sized in local units so
   *  they stay >=48px ON SCREEN (48/zoom local), so the reserved editing
   *  slot grows by 1/zoom (zoom<1) or the taller editor spills over
   *  neighbours. Omitted/>=1 keeps EDIT_ACTIONS_H unchanged. */
  zoom?: number;
  /** ADR 0127 HQ: conditional root orb diameter; circle only when displayed primary (NFC) <= orbMaxChars. */
  orbDiameter?: number;
  orbMaxChars?: number;
}

/** Editing chrome reserved below the textarea: margin-top token (4px) + two
 *  --control-min (48px) button rows + one gap (8px), plus slack for a label
 *  that wraps to a second line inside its pill. */
export const EDIT_ACTIONS_H = 4 + 2 * 48 + 8 + 24;
/** Minimum width of the editing node so the 2-column action grid fits. */
export const EDIT_NODE_MIN_W = 384;

/** Editing-node minimum width at a given canvas zoom: each of the 2 action
 *  columns must stay >=48px ON SCREEN, i.e. local width >= 96/zoom (plus
 *  the grid gap), so at fit-zoom on a phone (~0.2) the editing node widens
 *  to ~560 local instead of shrinking the buttons below touch size. At
 *  desktop zoom (>=~0.35) the plain EDIT_NODE_MIN_W already suffices. */
export function editNodeMinW(zoom?: number): number {
  void zoom;
  return EDIT_NODE_MIN_W;
}

/** Action rows in the editing grid: 2 columns normally, but at very low
 *  fit-zoom (phone, ~0.2) a column would be <48px on screen even at the
 *  minimum editing width, so the grid stacks to 1 column (see
 *  NodeEditField's km-edit-actions-stack class, same threshold). */
export function editActionRows(zoom?: number): number {
  return zoom && zoom > 0 && zoom < 0.3 ? 4 : 2;
}

/** Reserved editing slot height (see NodeSizeOptions.zoom): the action
 *  buttons are 48px ON SCREEN, i.e. 48/zoom local, so the 2-row slot
 *  grows by 1/zoom at zoom<1. */
export function editActionsSlotH(zoom?: number): number {
  if (!zoom || zoom <= 0 || zoom >= 1) return EDIT_ACTIONS_H;
  const rows = editActionRows(zoom);
  return Math.round((4 + rows * 48 + (rows - 1) * 8 + 24) / zoom);
}

export interface NodeSize {
  width: number;
  height: number;
  /** Strip height reserved for a node image (ADR 0038); 0/absent = none. */
  imageHeight?: number;
  lines: number;
  subLines: number;
}

/** Greedy word wrap into at most `maxLines` lines of `charsPerLine`
 *  characters; a word longer than a line is hard-split, and overflow past
 *  the cap ends the last line with an ellipsis. Pure heuristic (7px/char
 *  at the control font size), locked by unit tests. */
export function wrapLines(text: string, charsPerLine: number, maxLines: number): string[] {
  const per = Math.max(1, Math.floor(charsPerLine));
  const cap = Math.max(1, Math.floor(maxLines));
  const out: string[] = [];
  for (const para of text.split("\n")) {
    const words = para.split(/\s+/).filter(Boolean);
    if (!words.length) {
      out.push("");
      continue;
    }
    let line = "";
    const flush = () => {
      if (line) {
        out.push(line);
        line = "";
      }
    };
    for (const word of words) {
      if (word.length > per) {
        flush();
        let rest = word;
        while (rest.length > per) {
          out.push(rest.slice(0, per));
          rest = rest.slice(per);
        }
        line = rest;
      } else if (!line) {
        line = word;
      } else if (line.length + 1 + word.length <= per) {
        line += ` ${word}`;
      } else {
        out.push(line);
        line = word;
      }
    }
    flush();
  }
  if (!out.length) return [""];
  if (out.length <= cap) return out;
  const cut = out.slice(0, cap);
  const last = cut[cap - 1];
  cut[cap - 1] =
    last.length >= per ? `${last.slice(0, Math.max(1, per - 1)).trimEnd()}…` : `${last}…`;
  return cut;
}

/** ADR 0119: subtitle line count. Off = 1 (legacy, height unchanged). On =
 *  wrapLines capped at 2 lines at the export subtitle measure
 *  (charsPerLine + 8, its smaller 11px font); overflow past line 2 ends
 *  line 2 with an ellipsis. Empty text = 0. */
export function subtitleLinesFor(text: string, charsPerLine: number, wrap2: boolean): number {
  if (!text) return 0;
  if (!wrap2) return 1;
  return wrapLines(text, Math.max(1, Math.floor(charsPerLine) + 8), 2).length;
}

/** Pure derived size of one node in Bố cục tự động (PO-CV2): width from
 *  the longest line of the primary-language text, height from the lines
 *  that width produces (primary capped at 3, then ellipsis) plus one
 *  second-language line while that line is shown. */
export function nodeSizeFor(topic: Topic, opts: NodeSizeOptions = {}): NodeSize {
  const primary =
    (opts.primaryLang ? topic.text[opts.primaryLang] : undefined) ??
    Object.values(topic.text)[0] ??
    "";
  const longest = primary.split("\n").reduce((m, l) => Math.max(m, l.length), 0);
  const isRootSizing = topic.parent === 0;
  const isBranchSizing = opts.parentIsRoot ?? topic.parent === 1;
  const charW =
    isRootSizing || isBranchSizing ? AUTO_NODE_CHAR_W_BRANCH : AUTO_NODE_CHAR_W;
  const widthCap = Math.max(isRootSizing ? AUTO_NODE_W_MAX_ROOT : AUTO_NODE_W_MAX, opts.editing ? editNodeMinW(opts.zoom) : 0);
  const baseWidth = Math.min(
    widthCap,
    Math.max(
      AUTO_NODE_W_MIN,
      AUTO_NODE_BASE_W + longest * charW,
      opts.editing ? editNodeMinW(opts.zoom) : 0,
    ),
  );
  const width = baseWidth + (opts.leafPad && opts.isLeaf ? LEAF_PAD_W : 0);
  const charsPerLine = Math.max(1, Math.floor((baseWidth - AUTO_NODE_BASE_W) / charW));
  const lines = wrapLines(primary, charsPerLine, AUTO_NODE_MAX_LINES).length;
  const subText =
    !opts.editing && opts.showSecond && opts.secondLang ? topic.text[opts.secondLang] ?? "" : "";
  const subLines = subText ? subtitleLinesFor(subText, charsPerLine, !!opts.subtitleWrap2) : 0;
  const imageHeight = topic.image ? NODE_IMAGE_H : 0;
  const height = Math.max(
    NODE_H,
    15 + lines * AUTO_NODE_LINE_H + subLines * AUTO_NODE_SUB_H,
  ) + imageHeight + (opts.editing ? editActionsSlotH(opts.zoom) : 0);
  if (isRootSizing && opts.orbDiameter && opts.orbMaxChars !== undefined && !opts.editing && !topic.image && primary.normalize("NFC").length <= opts.orbMaxChars) {
    return { width: opts.orbDiameter, height: opts.orbDiameter, lines: 1, subLines: 0 };
  }
  return imageHeight ? { width, height, lines, subLines, imageHeight } : { width, height, lines, subLines };
}
