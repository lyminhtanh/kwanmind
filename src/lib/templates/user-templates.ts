// Mẫu của tôi (ADR 0091): thư viện mẫu riêng trên máy, lưu tại
// localStorage `kwanmind.userTemplates.v1` — không vào File bản đồ, không vào
// Thư viện. Pure helpers + parse/write adapter để test không cần browser.

import {normalizeTopicColor} from "../topic-color.ts";
import {normalizeExternalUrl} from "../mindmap.ts";
import { TOPIC_SHAPE_IDS } from "../types.ts";
import type { CrossLink, MapState, Topic } from "../types.ts";
import { TOPIC_ICON_IDS, type TopicIconId } from "../topic-icon-paths.ts";

export const USER_TEMPLATES_KEY = "kwanmind.userTemplates.v1";
export const MAX_USER_TEMPLATES = 50;
export const MAX_USER_TEMPLATE_TOPICS = 500;
export const USER_TEMPLATES_MAX_BYTES = 2 * 1024 * 1024;

export interface UserTemplateNode {
  id: number;
  text: Record<string, string>;
  def: Record<string, string>;
  /** null = không phải Việc; boolean = là Việc (áp dụng sẽ reset về false). */
  done: boolean | null;
  parent: number;
  level: number;
  icon: TopicIconId | null;
  url?: string | null;
  shape?: Topic["shape"];
  color?: Topic["color"];
}

export interface UserTemplate {
  v: 1;
  id: string;
  name: string;
  createdAt: number;
  title: Record<string, string>;
  langs: string[];
  nodes: UserTemplateNode[];
  links: CrossLink[];
}

export type UserTemplateSaveResult =
  | { ok: true; template: UserTemplate }
  | { ok: false; reason: "name" | "topics" | "count" | "empty" };

function cleanLangMap(v: unknown): Record<string, string> {
  if (!v || typeof v !== "object") return {};
  const out: Record<string, string> = {};
  for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
    if (typeof val === "string" && val) out[k] = val;
  }
  return out;
}

function cleanShape(v: unknown): Topic["shape"] {
  return typeof v === "string" && (TOPIC_SHAPE_IDS as readonly string[]).includes(v)
    ? (v as Topic["shape"])
    : null;
}

function cleanIcon(v: unknown): TopicIconId | null {
  return typeof v === "string" && (TOPIC_ICON_IDS as readonly string[]).includes(v)
    ? (v as TopicIconId)
    : null;
}

/** Snapshot Bản đồ hiện tại thành mẫu: giữ text/def/Nhãn màu/Hình dạng/Biểu
 *  tượng/Liên kết ngoài; bỏ due/ảnh/file đính kèm/vị trí/collapsed. */
export function snapshotAsUserTemplate(
  state: MapState,
  name: string,
  id: string,
  createdAt: number,
): UserTemplate {
  const nodes: UserTemplateNode[] = state.nodes.map((n) => {
    const kept: UserTemplateNode = {
      id: n.id,
      text: { ...n.text },
      def: { ...n.def },
      done: n.done === null ? null : Boolean(n.done),
      parent: n.parent,
      level: n.level,
      icon: n.parent === 0 ? null : cleanIcon(n.icon),
      url: normalizeExternalUrl(n.url ?? null),
      shape: cleanShape(n.shape),
      color: normalizeTopicColor(n.color),
    };
    return kept;
  });
  const ids = new Set(nodes.map((n) => n.id));
  return {
    v: 1,
    id,
    name: name.trim(),
    createdAt,
    title: { ...state.title },
    langs: [...state.langs],
    nodes,
    links: state.links.filter((l) => ids.has(l.from) && ids.has(l.to)),
  };
}

export function checkUserTemplateSave(
  existing: UserTemplate[],
  candidate: UserTemplate,
): UserTemplateSaveResult {
  if (!candidate.name.trim()) return { ok: false, reason: "name" };
  if (!candidate.nodes.length) return { ok: false, reason: "empty" };
  if (candidate.nodes.length > MAX_USER_TEMPLATE_TOPICS) return { ok: false, reason: "topics" };
  const replacing = existing.some((t) => t.id === candidate.id);
  if (!replacing && existing.length >= MAX_USER_TEMPLATES) return { ok: false, reason: "count" };
  return { ok: true, template: candidate };
}

/** Áp mẫu: mint Bản đồ thường mới, id mới, parent/link remap, done=false ở
 *  mọi Việc, collapsed=false, không due/ảnh/file/vị trí cũ. */
export function buildMapStateFromUserTemplate(tpl: UserTemplate, lang: string): MapState {
  const remap = new Map<number, number>();
  tpl.nodes.forEach((n, i) => remap.set(n.id, i + 1));
  const nodes: Topic[] = tpl.nodes.map((n, i) => ({
    id: i + 1,
    text: { ...n.text },
    def: { ...n.def },
    done: n.done === null ? null : false,
    parent: n.parent === 0 ? 0 : (remap.get(n.parent) ?? 0),
    level: Math.max(1, n.level),
    icon: n.parent === 0 ? null : cleanIcon(n.icon),
    url: normalizeExternalUrl(n.url ?? null),
    shape: cleanShape(n.shape),
    color: normalizeTopicColor(n.color),
    x: 24 + (Math.max(1, n.level) - 1) * 220,
    y: 24 + i * 48,
    collapsed: false,
  }));
  const links: CrossLink[] = tpl.links.flatMap((l) => {
    const from = remap.get(l.from);
    const to = remap.get(l.to);
    return from !== undefined && to !== undefined ? [{ from, to }] : [];
  });
  return {
    nodes,
    links,
    langs: tpl.langs.length ? [...tpl.langs] : [lang],
    title: { ...tpl.title },
    source: "",
    nextId: nodes.length + 1,
  };
}

function sanitizeTemplate(raw: unknown): UserTemplate | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  if (o.v !== 1 || typeof o.id !== "string" || !o.id || typeof o.name !== "string" || !o.name.trim()) return null;
  if (!Array.isArray(o.nodes) || !o.nodes.length || o.nodes.length > MAX_USER_TEMPLATE_TOPICS) return null;
  const nodes: UserTemplateNode[] = [];
  for (const r of o.nodes as Record<string, unknown>[]) {
    if (!r || typeof r.id !== "number" || typeof r.parent !== "number") return null;
    nodes.push({
      id: r.id,
      text: cleanLangMap(r.text),
      def: cleanLangMap(r.def),
      done: r.done === null ? null : Boolean(r.done),
      parent: r.parent,
      level: typeof r.level === "number" ? Math.max(1, r.level) : 1,
      icon: r.parent === 0 ? null : cleanIcon(r.icon),
      url: normalizeExternalUrl(r.url ?? null),
      shape: cleanShape(r.shape),
      color: normalizeTopicColor(r.color),
    });
  }
  const ids = new Set(nodes.map((n) => n.id));
  const links: CrossLink[] = Array.isArray(o.links)
    ? (o.links as Record<string, unknown>[]).flatMap((l) =>
        typeof l?.from === "number" && typeof l?.to === "number" && ids.has(l.from) && ids.has(l.to)
          ? [{ from: l.from, to: l.to }]
          : [],
      )
    : [];
  return {
    v: 1,
    id: o.id,
    name: o.name.trim(),
    createdAt: typeof o.createdAt === "number" ? o.createdAt : 0,
    title: cleanLangMap(o.title),
    langs: Array.isArray(o.langs) ? o.langs.filter((x): x is string => typeof x === "string") : [],
    nodes,
    links,
  };
}

export function parseUserTemplates(raw: string | null): UserTemplate[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    const list = Array.isArray(parsed) ? parsed : [];
    return list
      .map(sanitizeTemplate)
      .filter((t): t is UserTemplate => t !== null)
      .slice(0, MAX_USER_TEMPLATES);
  } catch {
    return [];
  }
}

export function serializeUserTemplates(list: UserTemplate[]): string {
  return JSON.stringify(list);
}

/** Ghi xuống localStorage; false khi quá quota/kích thước — không cắt âm thầm. */
export function persistUserTemplates(
  getItem: () => string | null,
  setItem: (v: string) => void,
  list: UserTemplate[],
): boolean {
  void getItem;
  const serialized = serializeUserTemplates(list);
  if (new Blob([serialized]).size > USER_TEMPLATES_MAX_BYTES) return false;
  try {
    setItem(serialized);
    return true;
  } catch {
    return false;
  }
}

export function loadUserTemplatesFromStorage(storage: Pick<Storage, "getItem">): UserTemplate[] {
  try {
    return parseUserTemplates(storage.getItem(USER_TEMPLATES_KEY));
  } catch {
    return [];
  }
}

export function saveUserTemplatesToStorage(
  storage: Pick<Storage, "setItem">,
  list: UserTemplate[],
): boolean {
  return persistUserTemplates(() => null, (v) => storage.setItem(USER_TEMPLATES_KEY, v), list);
}
