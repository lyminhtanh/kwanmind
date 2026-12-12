// ADR 0097 L3 (runtime-cycle slice): mind-map file parsing extracted
// verbatim from ./mindmap.ts (parseMindmap/parseMindmapDetailed/
// parseMindmapTextDetailed + pasted-JSON helpers), plus normalizeExternalUrl
// (pure URL validator, moved here so parse has no cycle back to
// ./mindmap.ts; ./mindmap.ts imports and re-exports it). Behaviour unchanged.

import { TOPIC_ICON_IDS, type TopicIconId } from "./topic-icon-paths.ts";
import { TOPIC_SHAPE_IDS, type LangMap, type MindmapFile, type TopicInput, type Topic, type TopicShape, type MapState, type SkippedIcon, type SkippedShape, type SkippedTopicColor, type SkippedExternalLink, type SkippedImage } from "./types.ts";
import { TOPIC_COLOR_IDS, type TopicColor } from "./topic-color.ts";
import { sanitizeDueDate, sanitizeRecurrence, type Recurrence } from "./due.ts";
import { sanitizeAttachments, sanitizeNodeImage, type AttachmentRef, type NodeImageRef } from "./node-media.ts";
import { autoLayout } from "./auto-layout.ts";

const MAX_LEVEL = 3;

/**
 * Validate a Liên kết ngoài value: http/https only, trimmed, max 2048 chars.
 * Returns the trimmed original string, or null when invalid.
 */
export function normalizeExternalUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (!v || v.length > 2048) return null;
  try {
    const u = new URL(v);
    return u.protocol === "http:" || u.protocol === "https:" ? v : null;
  } catch {
    return null;
  }
}

/** Set (or clear) a topic's Liên kết ngoài. Invalid values are a no-op. */

/**
 * Validate and load a mind-map file. Every problem is listed so the caller
 * can show the full list at once.
 *
 * Rules: `langs` is a non-empty array of codes; `root` is a topic; topic
 * text `t` exists for every lang; definitions `d` exist for every lang
 * below level 3; level `l` is 1, 2 or 3 and never below the parent's.
 */

/**
 * AI chatbots usually wrap JSON in a ```json markdown fence, often with a
 * sentence before/after it. Extract the first fenced block when one exists
 * (dropping prose outside it); otherwise return the text trimmed.
 * shortcut: only the first fence is used — upgrade if an AI ever emits the
 * map JSON in a later block after an example block.
 */
export function extractJsonText(raw: string): string {
  const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/);
  const open = lines.findIndex((l) => /^\s*```\s*[^\s`]*\s*$/.test(l));
  if (open === -1) return raw.trim();
  const close = lines.findIndex((l, i) => i > open && /^\s*```\s*$/.test(l));
  const body = close === -1 ? lines.slice(open + 1) : lines.slice(open + 1, close);
  return body.join("\n").trim();
}

/** All fenced bodies (AI may emit an example block before the real map). */
function fencedBodies(raw: string): string[] {
  const lines = raw.replace(/^\uFEFF/, "").split(/\r?\n/);
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    if (!/^\s*```\s*[^\s`]*\s*$/.test(lines[i])) continue;
    const body: string[] = [];
    let j = i + 1;
    for (; j < lines.length; j++) {
      if (/^\s*```\s*$/.test(lines[j])) break;
      body.push(lines[j]);
    }
    out.push(body.join("\n").trim());
    i = j;
  }
  return out;
}

/** First balanced {...} span outside fences (prose-wrapped unfenced JSON). */
function balancedObjectSpan(raw: string): string | null {
  const start = raw.indexOf("{");
  if (start === -1) return null;
  let depth = 0, inStr = false, esc = false;
  for (let i = start; i < raw.length; i++) {
    const ch = raw[i];
    if (inStr) { if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) return raw.slice(start, i + 1);
  }
  return null;
}

function stripTrailingCommas(s: string): string {
  let out = "", inStr = false, esc = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inStr) { out += ch; if (esc) esc = false; else if (ch === "\\") esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') { inStr = true; out += ch; continue; }
    if (ch === "," ) { let k = i + 1; while (k < s.length && /\s/.test(s[k])) k++; if (s[k] === "}" || s[k] === "]") continue; }
    out += ch;
  }
  return out;
}

type AnyNode = Record<string, unknown>;
function asLangMap(v: unknown, primary: string): LangMap | undefined {
  if (typeof v === "string" && v.trim()) return { [primary]: v };
  if (v && typeof v === "object" && !Array.isArray(v)) {
    const o: LangMap = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) if (typeof val === "string" && val) o[k] = val;
    return Object.keys(o).length ? o : undefined;
  }
  return undefined;
}
function collectLangs(node: unknown, acc: Set<string>): void {
  if (!node || typeof node !== "object") return;
  const n = node as AnyNode;
  for (const f of ["t", "d"]) { const v = n[f]; if (v && typeof v === "object") for (const k of Object.keys(v)) acc.add(k); }
  const kids = n.c ?? n.children;
  if (Array.isArray(kids)) for (const c of kids) collectLangs(c, acc);
}
/** Lenient shape for pasted AI output only: wrapper unwrap, string t/d/title,
 *  `children` alias, missing langs inferred. Strict file imports keep the
 *  MindmapFile contract via parseMindmapDetailed (still throws on {} etc.). */
function normalizePastedMindmap(input: unknown): unknown {
  let obj: unknown = input;
  for (let depth = 0; depth < 3 && obj && typeof obj === "object" && !Array.isArray(obj) && !("root" in obj) && !("t" in obj); depth++) {
    const o = obj as AnyNode;
    const wrapped = o.mindmap ?? o.map ?? o.data ?? o.file;
    if (!wrapped || typeof wrapped !== "object") break;
    obj = wrapped;
  }
  if (Array.isArray(obj) && obj.length === 1) obj = obj[0];
  if (!obj || typeof obj !== "object" || !("root" in obj)) return obj;
  const rec = obj as AnyNode;
  const acc = new Set<string>();
  if (rec.title && typeof rec.title === "object") for (const k of Object.keys(rec.title)) acc.add(k);
  collectLangs(rec.root, acc);
  const ordered = ["vi", "en", ...[...acc].filter((l) => l !== "vi" && l !== "en").sort()];
  const langs: string[] = Array.isArray(rec.langs) && rec.langs.length ? rec.langs.filter((l: unknown) => typeof l === "string" && !!l) as string[] : ordered.filter((l) => acc.has(l));
  const primary = langs[0] ?? "vi";
  if (!langs.length) langs.push(primary);
  const normNode = (inputNode: unknown): unknown => {
    if (!inputNode || typeof inputNode !== "object") return inputNode;
    const n = inputNode as AnyNode;
    const t = asLangMap(n.t ?? n.text ?? n.title ?? n.name, primary) ?? {};
    const d = asLangMap(n.d ?? n.def ?? n.definition ?? n.description, primary);
    const fill = (m: LangMap) => { const src = m[primary] ?? Object.values(m)[0]; if (!src) return m; const o = { ...m }; for (const l of langs) if (!o[l]) o[l] = src; return o; };
    const kidsRaw = n.c ?? n.children ?? n.childs ?? [];
    const out: AnyNode = { ...n, t: fill(t), l: typeof n.l === "number" ? n.l : n.level, c: Array.isArray(kidsRaw) ? kidsRaw.map(normNode) : [] };
    if (d) out.d = fill(d); else delete out.d;
    return out;
  };
  const title = asLangMap(rec.title, primary);
  return { ...rec, langs, ...(title ? { title } : {}), root: normNode(rec.root) };
}

export const INVALID_MAP_JSON_MESSAGE =
  "Nội dung dán không phải JSON bản đồ hợp lệ — hãy dán nguyên khối JSON {...} của AI (bỏ lời giải thích quanh nó), rồi thử lại. / Pasted content is not a valid map JSON — paste the AI's raw {...} JSON block without surrounding explanation, then try again.";

export function parseMindmapTextDetailed(raw: string): ReturnType<typeof parseMindmapDetailed> {
  const clean = raw.replace(/^\uFEFF/, "");
  const candidates = [...fencedBodies(clean)];
  const span = balancedObjectSpan(clean);
  if (span) candidates.push(span);
  candidates.push(extractJsonText(clean));
  let lastErr: unknown = null;
  for (const cand of candidates) {
    if (!cand.trim()) continue;
    // Strip fences left inside span candidates / trailing commas AI emits.
    let parsed: unknown;
    try { parsed = JSON.parse(stripTrailingCommas(cand)); } catch (e) { lastErr = e; continue; }
    try { return parseMindmapDetailed(normalizePastedMindmap(parsed)); }
    catch (e) { lastErr = e; }
  }
  throw new Error(lastErr && lastErr instanceof Error && /thiếu|vấn đề/.test(lastErr.message)
    ? `${INVALID_MAP_JSON_MESSAGE}\n${lastErr.message}`
    : INVALID_MAP_JSON_MESSAGE);
}

export function parseMindmap(input: unknown): MapState {
  return parseMindmapDetailed(input).state;
}

export function parseMindmapDetailed(input: unknown): {
  state: MapState;
  skippedIcons: SkippedIcon[];
  skippedExternalLinks: SkippedExternalLink[];
  skippedShapes: SkippedShape[];
  skippedTopicColors: SkippedTopicColor[];
  skippedImages: SkippedImage[];
  skippedAttachments: { path: string; ref: string }[];
  skippedDueDates: { path: string; value: string }[];
  skippedRecurrences: { path: string; value: string }[];
} {
  const errors: string[] = [];
  const file = (input ?? {}) as Partial<MindmapFile>;
  const langs = Array.isArray(file.langs) && file.langs.length ? file.langs : null;
  if (!langs) errors.push("thiếu langs (mảng mã ngôn ngữ)");
  if (!file.root || typeof file.root !== "object") errors.push("thiếu root");
  if (errors.length) throw new Error(`Có ${errors.length} vấn đề cần sửa:\n${errors.join("\n")}`);

  const checkedLangs = langs as string[];
  const check = (n: TopicInput, parentLevel: number, path: string) => {
    const level = n.l ?? 1;
    if (![1, 2, 3].includes(level)) errors.push(`${path}: mức l phải là 1, 2 hoặc 3`);
    if (level < parentLevel) errors.push(`${path}: mức ${level} thấp hơn mức cha (${parentLevel})`);
    const fields: [keyof TopicInput, boolean][] = [
      ["t", true],
      // d is a Định nghĩa: welcome, not a hard requirement (serialize counts
      // it as missingDefinitions, never an error) — absent/partial d imports.
      ["d", false],
    ];
    for (const [field, required] of fields) {
      const value = n[field] as LangMap | undefined;
      if (value == null) {
        if (required) errors.push(`${path}: thiếu '${field}'`);
        continue;
      }
      const missing = checkedLangs.filter((c) => !value[c]);
      if (missing.length) errors.push(`${path}: '${field}' thiếu ngôn ngữ ${missing.join(", ")}`);
    }
    (n.c ?? []).forEach((child) =>
      check(child, level, [...path.split("/").slice(0, -1), child.t?.[checkedLangs[0]]?.slice(0, 24) ?? "?"].join("/")),
    );
  };
  const rootInput = file.root as TopicInput;
  check(rootInput, 1, rootInput.t?.[checkedLangs[0]]?.slice(0, 24) ?? "root");
  if (errors.length) {
    throw new Error(
      `Có ${errors.length} vấn đề cần sửa:\n${errors.slice(0, 8).join("\n")}${errors.length > 8 ? "\n..." : ""}`,
    );
  }

  const nodes: Topic[] = [];
  const skippedIcons: SkippedIcon[] = [];
  const skippedExternalLinks: SkippedExternalLink[] = [];
  const skippedShapes: SkippedShape[] = [];
  const skippedTopicColors: SkippedTopicColor[] = [];
  const skippedImages: SkippedImage[] = [];
  const skippedAttachments: { path: string; ref: string }[] = [];
  const skippedDueDates: { path: string; value: string }[] = [];
  const skippedRecurrences: { path: string; value: string }[] = [];
  let nextId = 1;
  const build = (n: TopicInput, parent: number, parentLevel: number, path: string) => {
    const level = Math.max(n.l ?? 1, parentLevel);
    const id = nextId++;
    let icon: TopicIconId | null = null;
    const rawIcon: unknown = (n as TopicInput).i;
    if (rawIcon !== null && rawIcon !== undefined) {
      const iconId = String(rawIcon);
      if (parent === 0) {
        skippedIcons.push({ path, id: iconId, root: true });
      } else if ((TOPIC_ICON_IDS as readonly string[]).includes(iconId)) {
        icon = iconId as TopicIconId;
      } else {
        skippedIcons.push({ path, id: iconId, root: false });
      }
    }
    let shape: TopicShape | null = null;
    const rawShape: unknown = (n as TopicInput).s;
    if (rawShape !== null && rawShape !== undefined) {
      if (typeof rawShape === "string" && (TOPIC_SHAPE_IDS as readonly string[]).includes(rawShape)) shape = rawShape as TopicShape;
      else skippedShapes.push({ path, id: String(rawShape) });
    }
    let color: TopicColor | null = null;
    const rawColor: unknown = (n as TopicInput).col;
    if (rawColor !== null && rawColor !== undefined) {
      if (typeof rawColor === "string" && (TOPIC_COLOR_IDS as readonly string[]).includes(rawColor)) color = rawColor === "neutral" ? null : (rawColor as TopicColor);
      else skippedTopicColors.push({ path, id: String(rawColor) });
    }
    let due: string | null = null;
    const rawDue: unknown = (n as TopicInput).due;
    if (rawDue !== null && rawDue !== undefined) {
      due = sanitizeDueDate(rawDue);
      if (!due) skippedDueDates.push({ path, value: String(rawDue) });
    }
    let rpt: Recurrence | null = null;
    const rawRpt: unknown = (n as TopicInput).rpt;
    if (rawRpt !== null && rawRpt !== undefined) {
      rpt = sanitizeRecurrence(rawRpt);
      if (!rpt) skippedRecurrences.push({ path, value: String(rawRpt) });
    }
    let url: string | null = null;
    const rawUrl: unknown = (n as TopicInput).u;
    if (rawUrl !== null && rawUrl !== undefined) {
      const normalized = normalizeExternalUrl(rawUrl);
      if (normalized) url = normalized;
      else skippedExternalLinks.push({ path, url: String(rawUrl) });
    }
    let image: NodeImageRef | null = null;
    if ((n as TopicInput).im !== null && (n as TopicInput).im !== undefined) {
      image = sanitizeNodeImage((n as TopicInput).im);
      if (!image) skippedImages.push({ path, ref: String(((n as TopicInput).im as { r?: unknown })?.r ?? "") });
    }
    let attachments: AttachmentRef[] | null = null;
    if ((n as TopicInput).at !== null && (n as TopicInput).at !== undefined) {
      const r = sanitizeAttachments((n as TopicInput).at);
      attachments = r.ok.length ? r.ok : null;
      for (const ref of r.skipped) skippedAttachments.push({ path, ref });
    }
    nodes.push({
      id,
      text: { ...n.t },
      def: { ...(n.d ?? {}) },
      done: null,
      parent,
      level,
      x: 0,
      y: 0,
      collapsed: false,
      icon,
      url,
      due,
      rpt,
      shape,
      color,
      image,
      attachments,
    });
    (n.c ?? []).forEach((c) =>
      build(c, id, level, `${path}/${c.t?.[checkedLangs[0]]?.slice(0, 24) ?? "?"}`),
    );
  };
  build(rootInput, 0, 1, rootInput.t?.[checkedLangs[0]]?.slice(0, 24) ?? "root");
  const state: MapState = {
    nodes,
    links: [],
    langs: checkedLangs,
    title: file.title ?? {},
    source: file.source ?? "",
    nextId,
  };
  return { state: autoLayout(state, MAX_LEVEL), skippedIcons, skippedExternalLinks, skippedShapes, skippedTopicColors, skippedImages, skippedAttachments, skippedDueDates, skippedRecurrences };
}
