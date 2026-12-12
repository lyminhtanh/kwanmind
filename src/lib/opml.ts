// OPML interchange adapter (PO-OP, ADR 0029), outside the File bản đồ JSON
// format (ADR 0003 does not change). Export walks the tree depth-first into
// nested <outline> elements; import reads other apps' outlines back into a
// new single-language Bản đồ. Only hierarchy, text and Definition (_note)
// survive — checkboxes, progress, icons, cross-links and levels do not. Node
// images (ADR 0038): only the optional imageRef attribute is written;
// the file itself never travels in OPML and import leaves images empty.
// Attachments (ADR 0042): only attachmentRefs (relative names) likewise;
// import leaves attachments empty, bytes never travel in OPML.

import {childrenOf} from "./tree.ts";
import {mapTitle} from "./sample.ts";
import {autoLayout} from "./auto-layout.ts";
import {MAX_LEVEL} from "./mindmap.ts";
import {cloneState, rootsOf} from "./tree.ts";
import type { MapState, Topic } from "./types.ts";

export const OPML_MAX_BYTES = 2 * 1024 * 1024;
export const OPML_MAX_OUTLINES = 5000;
export const OPML_MAX_DEPTH = 32;
export const OPML_MAX_TEXT_CHARS = 10_000;

export type OpmlErrorCode = "invalid" | "empty" | "limit" | "no-text";

export class OpmlError extends Error {
  readonly code: OpmlErrorCode;
  readonly index: number | null;
  constructor(code: OpmlErrorCode, message: string, index: number | null = null) {
    super(message);
    this.name = "OpmlError";
    this.code = code;
    this.index = index;
  }
}

function escapeXmlAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;")
    .replace(/\r/g, "&#13;")
    .replace(/\n/g, "&#10;")
    .replace(/\t/g, "&#9;");
}

function escapeXmlText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export interface OpmlExportResult {
  xml: string;
  topicCount: number;
  /** Topics whose text had to be filled from the primary/first language. */
  filled: number;
}

export function buildOpml(state: MapState, opts: { uiLang: string; title: string }): OpmlExportResult {
  const roots = rootsOf(state);
  if (!roots.length) throw new OpmlError("invalid", "map has no root topic");
  const primary = state.langs[0] ?? opts.uiLang;
  let filled = 0;
  const pick = (map: Record<string, string>): string => {
    if (map[opts.uiLang]) return map[opts.uiLang];
    filled += 1;
    return map[primary] ?? Object.values(map)[0] ?? "";
  };
  const pickDef = (map: Record<string, string>): string => map[opts.uiLang] || map[primary] || Object.values(map)[0] || "";
  const lines: string[] = [];
  const walk = (topic: Topic, depth: number) => {
    const indent = "  ".repeat(depth + 1);
    const text = pick(topic.text);
    const def = pickDef(topic.def);
    const note = def ? ` _note="${escapeXmlAttr(def)}"` : "";
    const img = topic.image ? ` imageRef="${escapeXmlAttr(topic.image.ref)}"` : "";
    const atts = topic.attachments?.length ? ` attachmentRefs="${escapeXmlAttr(topic.attachments.map((a) => a.ref).join(","))}"` : "";
    const kids = childrenOf(state, topic.id);
    if (!kids.length) {
      lines.push(`${indent}<outline text="${escapeXmlAttr(text)}"${note}${img}${atts}/>`);
      return;
    }
    lines.push(`${indent}<outline text="${escapeXmlAttr(text)}"${note}${img}${atts}>`);
    for (const kid of kids) walk(kid, depth + 1);
    lines.push(`${indent}</outline>`);
  };
  // ADR 0068: one top-level <outline> per root topic; a single-root map
  // exports exactly the pre-forest shape (one outline).
  for (const root of roots) walk(root, 1);
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<opml version="2.0">\n` +
    `<head><title>${escapeXmlText(opts.title)}</title></head>\n` +
    `<body>\n${lines.join("\n")}\n</body>\n</opml>\n`;
  return { xml, topicCount: state.nodes.length, filled };
}

export interface OpmlImportResult {
  state: MapState;
  /** Number of <outline> elements read from the file (excludes a synthetic root). */
  topicCount: number;
  mapName: string;
}

const ENTITY_SCAN = /<!ENTITY/i;
const INTERNAL_SUBSET_SCAN = /<!DOCTYPE[^>]*\[/;

export function parseOpml(
  xmlText: string,
  opts: { lang: string; fileName: string; rootFallback: string },
): OpmlImportResult {
  if (ENTITY_SCAN.test(xmlText) || INTERNAL_SUBSET_SCAN.test(xmlText)) {
    throw new OpmlError("invalid", "OPML file contains a DTD entity declaration");
  }
  if (typeof DOMParser === "undefined") {
    throw new OpmlError("invalid", "DOMParser is not available");
  }
  const doc = new DOMParser().parseFromString(xmlText, "text/xml");
  const parserError = doc.querySelector("parsererror");
  if (parserError) {
    throw new OpmlError("invalid", (parserError.textContent ?? "XML parse error").trim().slice(0, 200));
  }
  const rootEl = doc.documentElement;
  if (!rootEl || rootEl.localName.toLowerCase() !== "opml") {
    throw new OpmlError("invalid", "document root is not <opml>");
  }
  const headTitle = (doc.querySelector("head > title")?.textContent ?? "").trim();
  const body = doc.querySelector("body");
  const topOutlines = body
    ? [...body.children].filter((el) => el.localName.toLowerCase() === "outline")
    : [];
  if (topOutlines.length === 0) {
    throw new OpmlError("empty", "OPML file has no outlines");
  }

  const lang = opts.lang;
  const nodes: Topic[] = [];
  let nextId = 1;
  let outlineCount = 0;

  const levelForDepth = (stateDepth: number) => Math.min(3, Math.max(1, stateDepth - 1));

  const readOutline = (el: Element, fileDepth: number, stateDepth: number, parentId: number): number => {
    outlineCount += 1;
    if (outlineCount > OPML_MAX_OUTLINES) {
      throw new OpmlError("limit", `more than ${OPML_MAX_OUTLINES} outlines`);
    }
    if (fileDepth > OPML_MAX_DEPTH) {
      throw new OpmlError("limit", `outline nesting deeper than ${OPML_MAX_DEPTH}`);
    }
    const text = el.getAttribute("text");
    if (text === null || text.trim() === "") {
      throw new OpmlError("no-text", "outline without text", outlineCount);
    }
    if (text.length > OPML_MAX_TEXT_CHARS) {
      throw new OpmlError("limit", "outline text too long");
    }
    const note = el.getAttribute("_note");
    if (note !== null && note.length > OPML_MAX_TEXT_CHARS) {
      throw new OpmlError("limit", "outline note too long");
    }
    const id = nextId++;
    nodes.push({
      id,
      text: { [lang]: text },
      def: note ? { [lang]: note } : {},
      done: null,
      parent: parentId,
      level: levelForDepth(stateDepth),
      icon: null,
      image: null,
      x: 0,
      y: 0,
      collapsed: false,
    });
    for (const child of [...el.children].filter((c) => c.localName.toLowerCase() === "outline")) {
      readOutline(child, fileDepth + 1, stateDepth + 1, id);
    }
    return id;
  };

  let rootText: string;
  if (topOutlines.length === 1) {
    readOutline(topOutlines[0], 1, 1, 0);
    rootText = nodes[0].text[lang];
  } else {
    rootText = headTitle || opts.rootFallback;
    const rootId = nextId++;
    nodes.push({
      id: rootId,
      text: { [lang]: rootText },
      def: {},
      done: null,
      parent: 0,
      level: 1,
      icon: null,
      image: null,
      x: 0,
      y: 0,
      collapsed: false,
    });
    for (const el of topOutlines) readOutline(el, 1, 2, rootId);
  }

  const state: MapState = {
    nodes,
    links: [],
    langs: [lang],
    title: headTitle ? { [lang]: headTitle } : {},
    source: "",
    nextId,
  };
  const laidOut = autoLayout(cloneState(state), MAX_LEVEL);

  const fileBaseName = opts.fileName.replace(/\.opml$/i, "").trim();
  const rootFirstLine = rootText.split(/\r\n|\r|\n/).map((l) => l.trim()).find((l) => l.length > 0) ?? "";
  const mapName = headTitle || rootFirstLine || fileBaseName || mapTitle(laidOut);
  return { state: laidOut, topicCount: outlineCount, mapName };
}
