// Pure PNG-export image builder: renders the visible map (already laid
// out by the caller) to a standalone SVG string. The component rasterizes
// it through an Image + canvas; everything here is string-in/string-out
// and unit-testable without a browser.

import {
  NODE_H,
  NODE_W,
  childrenOf,
  getTopic,
  progressOf,
  visibleTopics,
  type MapState,
  type Topic,
} from "./mindmap.ts";
import { TOPIC_ICON_PATHS } from "./topic-icon-paths.ts";

export interface ExportPalette {
  bg: string;
  nodeBg: string;
  nodeText: string;
  line: string;
  root: string;
  progress: string;
}

/** Fixed stage palettes from globals.css (Mono comes from CSS variables). */
export const STAGE_EXPORT_PALETTES: Record<"sky" | "warm" | "night", ExportPalette> = {
  sky: { bg: "#f3f8fd", nodeBg: "#ffffff", nodeText: "#17324d", line: "#4a90d9", root: "#2f6fb5", progress: "#4a90d9" },
  warm: { bg: "#fff6e8", nodeBg: "#fffdf8", nodeText: "#4a2f12", line: "#d98a3a", root: "#c9701c", progress: "#d98a3a" },
  night: { bg: "#10151c", nodeBg: "#1b2430", nodeText: "#e3edf5", line: "#58c4a2", root: "#2c8f77", progress: "#58c4a2" },
};

export interface ExportOptions {
  lang: string;
  maxLevel: number;
  palette: ExportPalette;
}

const PAD = 24;

function escXml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/** One-line label: truncate with an ellipsis past `max` characters. */
export function truncateLabel(text: string, max = 26): string {
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text;
}

function fmt(n: number): string {
  return String(Math.round(n * 10) / 10);
}

export function buildMapSvg(state: MapState, opts: ExportOptions): string {
  const { maxLevel, palette } = opts;
  const visible = visibleTopics(state, maxLevel);
  const visibleIds = new Set(visible.map((n) => n.id));

  let minX = 0;
  let minY = 0;
  let maxX = NODE_W;
  let maxY = NODE_H;
  for (const n of visible) {
    minX = Math.min(minX, n.x);
    minY = Math.min(minY, n.y);
    maxX = Math.max(maxX, n.x + NODE_W);
    maxY = Math.max(maxY, n.y + NODE_H);
  }
  const W = Math.max(320, maxX - minX + PAD * 2);
  const H = Math.max(240, maxY - minY + PAD * 2);
  const X = (x: number) => x - minX + PAD;
  const Y = (y: number) => y - minY + PAD;

  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${fmt(W)}" height="${fmt(H)}" viewBox="0 0 ${fmt(W)} ${fmt(H)}" font-family="Inter, system-ui, sans-serif">`,
    `<rect width="100%" height="100%" fill="${palette.bg}"/>`,
  ];

  for (const n of visible) {
    const parent = getTopic(state, n.parent);
    if (!parent || !visibleIds.has(parent.id)) continue;
    const x1 = X(parent.x + NODE_W);
    const y1 = Y(parent.y + NODE_H / 2);
    const x2 = X(n.x);
    const y2 = Y(n.y + NODE_H / 2);
    const mx = (x1 + x2) / 2;
    parts.push(
      `<path d="M${fmt(x1)} ${fmt(y1)}C${fmt(mx)} ${fmt(y1)} ${fmt(mx)} ${fmt(y2)} ${fmt(x2)} ${fmt(y2)}" fill="none" stroke="${palette.line}" stroke-width="2" opacity="0.7"/>`,
    );
  }

  for (const link of state.links) {
    const a = getTopic(state, link.from);
    const b = getTopic(state, link.to);
    if (!a || !b || !visibleIds.has(a.id) || !visibleIds.has(b.id)) continue;
    const ax = X(a.x + NODE_W / 2);
    const ay = Y(a.y + NODE_H);
    const bx = X(b.x + NODE_W / 2);
    const by = Y(b.y + NODE_H);
    const qy = Y(Math.max(a.y, b.y) + NODE_H + 95);
    parts.push(
      `<path d="M${fmt(ax)} ${fmt(ay)}Q${fmt((ax + bx) / 2)} ${fmt(qy)} ${fmt(bx)} ${fmt(by)}" fill="none" stroke="${palette.root}" stroke-width="2" stroke-dasharray="5 4" opacity="1"/>`,
    );
  }

  for (const n of visible) {
    parts.push(nodeSvg(state, n, opts, X, Y));
  }

  parts.push("</svg>");
  return parts.join("");
}

function nodeSvg(
  state: MapState,
  n: Topic,
  opts: ExportOptions,
  X: (x: number) => number,
  Y: (y: number) => number,
): string {
  const { lang, maxLevel, palette } = opts;
  const x = X(n.x);
  const y = Y(n.y);
  const root = n.id === 1;
  const primary = n.text[lang] ?? Object.values(n.text)[0] ?? "";
  const otherLang = state.langs.find((c) => c !== lang && n.text[c]);
  const hasCheckbox = n.done !== null;
  const textX = x + 12 + (hasCheckbox ? 20 : 0) + (n.icon ? 22 : 0);
  const primaryBaseline = y + (otherLang ? 19 : 23);
  const progress = progressOf(state, n.id, maxLevel);
  const hasKids = childrenOf(state, n.id).length > 0;

  let svg = `<rect x="${fmt(x)}" y="${fmt(y)}" width="${NODE_W}" height="${NODE_H}" rx="14" fill="${palette.nodeBg}" stroke="${root ? palette.root : palette.line}" stroke-width="${root ? 2.5 : 1.5}"/>`;

  if (hasCheckbox) {
    svg += `<rect x="${fmt(x + 10)}" y="${fmt(y + 12)}" width="14" height="14" rx="3" fill="none" stroke="${palette.line}" stroke-width="1.5"/>`;
    if (n.done) {
      svg += `<polyline points="${fmt(x + 13)},${fmt(y + 19)} ${fmt(x + 17)},${fmt(y + 23)} ${fmt(x + 22)},${fmt(y + 14)}" fill="none" stroke="${palette.root}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
  }

  if (n.icon) {
    const iconX = x + 12 + (hasCheckbox ? 20 : 0);
    const iconY = y + (NODE_H - 16) / 2;
    const segs = TOPIC_ICON_PATHS[n.icon]
      .map((seg) =>
        seg.filled
          ? `<path d="${seg.d}" fill="${palette.nodeText}" stroke="none"/>`
          : `<path d="${seg.d}"/>`,
      )
      .join("");
    svg += `<g transform="translate(${fmt(iconX)} ${fmt(iconY)}) scale(0.6667)" fill="none" stroke="${palette.nodeText}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round">${segs}</g>`;
  }
  svg += `<text x="${fmt(textX)}" y="${fmt(primaryBaseline)}" font-size="14" fill="${palette.nodeText}">${escXml(truncateLabel(primary, (hasCheckbox ? 20 : 22) - (n.icon ? 3 : 0)))}</text>`;
  if (otherLang) {
    svg += `<text x="${fmt(textX)}" y="${fmt(y + 34)}" font-size="11" fill="${palette.nodeText}" opacity="0.7">${escXml(truncateLabel(n.text[otherLang], 30 - (n.icon ? 3 : 0)))}</text>`;
  }

  if (hasKids) {
    svg += `<circle cx="${fmt(x + NODE_W - 11)}" cy="${fmt(y + NODE_H / 2)}" r="7" fill="none" stroke="${palette.nodeText}" stroke-width="1" opacity="0.7"/>`;
    svg += `<text x="${fmt(x + NODE_W - 11)}" y="${fmt(y + NODE_H / 2 + 3.5)}" font-size="10" fill="${palette.nodeText}" text-anchor="middle">${n.collapsed ? "+" : "−"}</text>`;
  }

  if (progress !== null) {
    svg += `<rect x="${fmt(x + 12)}" y="${fmt(y + NODE_H - 6)}" width="${fmt(progress * (NODE_W - 24))}" height="3.5" rx="2" fill="${palette.progress}"/>`;
  }

  return svg;
}
