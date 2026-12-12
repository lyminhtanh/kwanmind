// ADR 0097 L1: extracted verbatim from ./mindmap.ts (serializeMindmap only).
// Behaviour, file format and error text are unchanged; ./mindmap.ts re-exports
// serializeMindmap from here until the L3 barrel removal.

import { childrenOf, getTopic } from "./mindmap.ts";
import { sanitizeDueDate, sanitizeRecurrence } from "./due.ts";
import type { LangMap, MapState, MindmapFile, Topic, TopicInput } from "./types.ts";

/** Write a state back to the file format, filling gaps with the primary lang. */
export function serializeMindmap(
  state: MapState,
  primaryLang: string,
): { file: MindmapFile; filledTranslations: number; missingDefinitions: number } {
  let filledTranslations = 0;
  let missingDefinitions = 0;
  const build = (n: Topic, parentLevel: number): TopicInput => {
    const level = Math.max(n.level, parentLevel);
    const text: LangMap = {};
    const def: LangMap = {};
    for (const lang of state.langs) {
      if (n.text[lang]) text[lang] = n.text[lang];
      else {
        text[lang] = n.text[primaryLang] ?? Object.values(n.text)[0] ?? "";
        filledTranslations += 1;
      }
      if (n.def[lang]) def[lang] = n.def[lang];
      else if (Object.keys(n.def).length) {
        // Fill a missing Định nghĩa translation like text above: strict file
        // validation requires every lang on t and d, so a partial-lang def
        // (e.g. the ADR 0103 sample leaves) must not export an invalid file.
        def[lang] = n.def[primaryLang] ?? Object.values(n.def)[0];
        filledTranslations += 1;
      }
    }
    if (!Object.keys(def).length && level <= 2) missingDefinitions += 1;
    const out: TopicInput = { t: text, l: level };
    if (Object.keys(def).length) out.d = def;
    if (n.id !== 1 && n.icon) out.i = n.icon;
    if (n.url) out.u = n.url;
    const cleanDue = sanitizeDueDate(n.due); if (cleanDue) out.due = cleanDue; // ADR 0096
    const cleanRpt = sanitizeRecurrence(n.rpt); if (cleanDue && cleanRpt && n.done !== null) out.rpt = cleanRpt;
    if (n.shape && n.shape !== "rounded") out.s = n.shape;
    if (n.color && n.color !== "neutral") out.col = n.color;
    if (n.image) out.im = { r: n.image.ref, h: n.image.hash, b: n.image.bytes, w: n.image.w, ht: n.image.h, m: n.image.mime };
    if (n.attachments?.length) out.at = n.attachments.map((a) => ({ i: a.id, r: a.ref, k: a.kind, n: a.name, m: a.mime, b: a.bytes, h: a.hash, ...(a.createdAt ? { c: a.createdAt } : {}) }));
    const kids = childrenOf(state, n.id);
    if (kids.length) out.c = kids.map((c) => build(c, level));
    return out;
  };
  const root = getTopic(state, 1);
  if (!root) throw new Error("Bản đồ thiếu chủ đề gốc.");
  return {
    file: { title: state.title, source: state.source, langs: state.langs, root: build(root, 1) },
    filledTranslations,
    missingDefinitions,
  };
}
