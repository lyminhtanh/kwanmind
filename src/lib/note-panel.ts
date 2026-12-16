// ADR 0150: pure selection -> NotePanel view-model derivation (MapState in, model out).
// Behaviour identical to the studio-side assembly it replaces: crumbs walk
// parents, rows flatten displayMap at maxLevel, per-field values come straight
// off the selected Topic, other-language definition hint mirrors the old inline rule.
import { flattenOutline } from "./outline-flatten.ts";
import { getTopic } from "./tree.ts";
import type { AttachmentRef } from "./node-media.ts";
import type { Recurrence } from "./due.ts";
import type { MapState, Topic, TopicShape } from "./types.ts";
import type { TopicColor } from "./topic-color.ts";
import type { TopicIconId } from "./topic-icon-paths.ts";

export interface NotePanelRow { id: number; text: string; level: number; depth: number; active: boolean; }

export interface NotePanelSnapshot {
  map: MapState;
  displayMap: MapState;
  selectedId: number;
  curLang: string;
  /** UI locale ("vi" | "en") for the other-language definition hint name. */
  uiLang: string;
  maxLevel: number;
  imageUrls?: Record<string, string>;
  attachmentUrls?: Record<string, string>;
}

export interface NotePanelModel {
  crumbs: string[];
  crumbIds: number[];
  selectedLevel: number;
  selectedIsRoot: boolean;
  parentLevel: number;
  definition: string;
  curLang: string;
  langs: string[];
  rows: NotePanelRow[];
  definitionOtherLang: string | null;
  definitionOtherLangName: string | null;
  iconValue: TopicIconId | null;
  shapeValue: TopicShape | null;
  colorValue: TopicColor | null;
  externalUrl: string | null;
  dueValue: string | null;
  rptValue: Recurrence | null;
  dueIsMilestone: boolean | undefined;
  /** ADR 0095 gate the studio applied: recurrence editable only on a Việc. */
  canEditRecurrence: boolean;
  imageUrl: string | null;
  imageOverBudget: boolean;
  attachments: AttachmentRef[];
  attachmentUrls: Record<string, string>;
}

export function textOfTopic(n: Topic | undefined, lang: string): string {
  if (!n) return "";
  return n.text[lang] ?? Object.values(n.text)[0] ?? "";
}

export function topicDepth(state: MapState, id: number): number {
  let depth = 0;
  let cur = getTopic(state, id);
  while (cur && cur.parent !== 0) { depth += 1; cur = getTopic(state, cur.parent); }
  return depth;
}

export function deriveNotePanelModel(s: NotePanelSnapshot): NotePanelModel {
  const { map, displayMap, curLang, uiLang, maxLevel } = s;
  const selected = getTopic(map, s.selectedId) ?? getTopic(map, 1);
  const crumbs: string[] = [];
  const crumbIds: number[] = [];
  for (let cur: Topic | undefined = selected; cur; cur = getTopic(map, cur.parent)) {
    crumbs.unshift(textOfTopic(cur, curLang));
    crumbIds.unshift(cur.id);
  }
  const rows = flattenOutline(displayMap, maxLevel, false).map((n) => ({
    id: n.id, text: textOfTopic(n, curLang), level: n.level,
    depth: topicDepth(map, n.id), active: n.id === s.selectedId,
  }));
  const otherLang = selected && !(selected.def[curLang] ?? "").trim()
    ? (map.langs.find((l) => l !== curLang && (selected.def[l] ?? "").trim()) ?? null) : null;
  const otherLangName = otherLang
    ? (uiLang === "vi" ? (otherLang === "vi" ? "tiếng Việt" : otherLang === "en" ? "tiếng Anh" : otherLang)
                      : (otherLang === "vi" ? "Vietnamese" : otherLang === "en" ? "English" : otherLang))
    : null;
  return {
    crumbs, crumbIds,
    selectedLevel: selected?.level ?? 1,
    selectedIsRoot: !selected || selected.id === 1,
    parentLevel: getTopic(map, selected?.parent ?? 0)?.level ?? 1,
    definition: selected?.def[curLang] ?? "",
    curLang,
    langs: [...new Set([...map.langs, "vi", "en"])],
    rows,
    definitionOtherLang: otherLang,
    definitionOtherLangName: otherLangName,
    iconValue: selected?.icon ?? null,
    shapeValue: selected?.shape ?? null,
    colorValue: selected?.color ?? null,
    externalUrl: selected?.url ?? null,
    dueValue: selected?.due ?? null,
    rptValue: selected?.rpt ?? null,
    dueIsMilestone: selected ? selected.done === null : undefined,
    canEditRecurrence: Boolean(selected && selected.done !== null),
    imageUrl: selected?.image ? (s.imageUrls?.[selected.image.ref] ?? null) : null,
    imageOverBudget: map.nodes.reduce((sum, n) => sum + (n.image?.bytes ?? 0), 0) > 50 * 1024 * 1024,
    attachments: selected?.attachments ?? [],
    attachmentUrls: s.attachmentUrls ?? {},
  };
}
