import {getTopic} from "./tree.ts";
import {setDefinition, setText} from "./mindmap.ts";
import type { LangMap, MapState } from "./types.ts";
import { WEBMCP_MAX_DEF, WEBMCP_MAX_ITEMS, WEBMCP_MAX_TEXT } from "./webmcp.ts";
import { BREAK_MAX, BREAK_MIN, WORK_MAX, WORK_MIN, type PomodoroSettings } from "../features/pomodoro/engine.ts";
import type { PomodoroStored } from "../features/pomodoro/storage.ts";

/**
 * ADR 0050 §6 slice D (v2): `sync_bilingual_topics` + `configure_study_session`.
 *
 * sync: applies ONLY translations the caller (browser agent / user) supplies —
 * via LangMaps `text`/`definition` or the vi/en conveniences `titleVi`/`titleEn`/
 * `definitionVi`/`definitionEn` (ADR 0050 §2 maps titleEn/titleVi → text.en/text.vi).
 * It never translates. Existing topics only; one call = one commit = one Undo in
 * the studio; any invalid item rejects the whole call (no partial apply).
 * Caps reuse the v1 magnitudes named in webmcp.ts (20 items, 140 chars text,
 * 2000 chars definition per language).
 *
 * configure: only fields that really exist — pomodoro settings
 * (workMin 10–50, breakMin 1–15 per engine.ts, sound, vibrate) stored under
 * `kwanmind.pomodoro.v1`, package toggles under `kwanmind.features.v1`
 * (`pomodoro`/`tts`/`due-reminders` ids from the feature registry), and due
 * reminders under `kwanmind.duereminders.v1 {enabled}`. No invented fields.
 * Out-of-range values are errors, never clamped silently. Changing pomodoro
 * settings while the pomodoro package is loaded is rejected: its controller
 * caches settings in memory, so an external write would be overwritten and
 * would not match what the open panel shows.
 */

export type SyncItem = {
  topicId: number;
  text?: LangMap; definition?: LangMap;
  titleVi?: string; titleEn?: string; definitionVi?: string; definitionEn?: string;
};
export type SyncResult =
  | { ok: true; state: MapState; affectedTopicIds: number[] }
  | { ok: false; errors: { index: number; error: string }[] };

const isLangMap = (v: unknown): v is LangMap =>
  !!v && typeof v === "object" && !Array.isArray(v) && Object.values(v as object).every((x) => typeof x === "string");

export function applySyncBilingualTopics(state: MapState, input: unknown): SyncResult {
  const items = (input as { items?: unknown } | null)?.items;
  if (!Array.isArray(items) || items.length < 1) return { ok: false, errors: [{ index: 0, error: "items must be a non-empty array" }] };
  if (items.length > WEBMCP_MAX_ITEMS) return { ok: false, errors: [{ index: WEBMCP_MAX_ITEMS, error: `items exceeds max ${WEBMCP_MAX_ITEMS} per call` }] };
  const errors: { index: number; error: string }[] = [];
  const seen = new Set<number>();
  const prepared: { topicId: number; text: LangMap; definition: LangMap }[] = [];
  items.forEach((raw, index) => {
    const err = (m: string) => errors.push({ index, error: m });
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) { err("item must be an object"); return; }
    const it = raw as SyncItem & Record<string, unknown>;
    if (typeof it.topicId !== "number" || !Number.isInteger(it.topicId)) { err("topicId must be an integer"); return; }
    if (seen.has(it.topicId)) { err(`duplicate topicId ${it.topicId} in same call`); return; }
    seen.add(it.topicId);
    if (!getTopic(state, it.topicId)) { err(`topicId ${it.topicId} does not exist — sync only applies to existing topics`); return; }
    const text: LangMap = {}; const definition: LangMap = {};
    const put = (bag: LangMap, lang: string, v: unknown, cap: number, label: string) => {
      if (typeof v !== "string" || !v.trim()) { err(`${label} must be a non-empty string`); return false; }
      if (v.length > cap) { err(`${label} exceeds ${cap} chars`); return false; }
      if (bag[lang] !== undefined && bag[lang] !== v) { err(`${label} conflicts with another value for lang "${lang}" in the same item`); return false; }
      bag[lang] = v; return true;
    };
    let bad = false;
    if (it.text !== undefined) {
      if (!isLangMap(it.text)) { err("text must be a LangMap of strings"); return; }
      for (const [l, v] of Object.entries(it.text)) if (!put(text, l, v, WEBMCP_MAX_TEXT, `text.${l}`)) bad = true;
    }
    if (it.definition !== undefined) {
      if (!isLangMap(it.definition)) { err("definition must be a LangMap of strings"); return; }
      for (const [l, v] of Object.entries(it.definition)) if (!put(definition, l, v, WEBMCP_MAX_DEF, `definition.${l}`)) bad = true;
    }
    if (it.titleVi !== undefined && !put(text, "vi", it.titleVi, WEBMCP_MAX_TEXT, "titleVi")) bad = true;
    if (it.titleEn !== undefined && !put(text, "en", it.titleEn, WEBMCP_MAX_TEXT, "titleEn")) bad = true;
    if (it.definitionVi !== undefined && !put(definition, "vi", it.definitionVi, WEBMCP_MAX_DEF, "definitionVi")) bad = true;
    if (it.definitionEn !== undefined && !put(definition, "en", it.definitionEn, WEBMCP_MAX_DEF, "definitionEn")) bad = true;
    if (bad) return;
    if (!Object.keys(text).length && !Object.keys(definition).length) { err("item supplies no translation (text/definition or titleVi/titleEn/definitionVi/definitionEn)"); return; }
    prepared.push({ topicId: it.topicId, text, definition });
  });
  if (errors.length) return { ok: false, errors };
  let next = state; const affected: number[] = [];
  for (const p of prepared) {
    const newLangs = [...Object.keys(p.text), ...Object.keys(p.definition)].filter((l) => !next.langs.includes(l));
    if (newLangs.length) next = { ...next, langs: [...next.langs, ...newLangs] };
    for (const [l, v] of Object.entries(p.text)) next = setText(next, p.topicId, l, v);
    for (const [l, v] of Object.entries(p.definition)) next = setDefinition(next, p.topicId, l, v);
    affected.push(p.topicId);
  }
  return { ok: true, state: next, affectedTopicIds: affected };
}

export const WEBMCP_SYNC_SCHEMA = {
  type: "object", required: ["items"], properties: {
    items: {
      type: "array", minItems: 1, maxItems: WEBMCP_MAX_ITEMS,
      items: {
        type: "object", required: ["topicId"], properties: {
          topicId: { type: "integer", description: "Existing topic id to apply supplied translations to (never creates topics, never translates)" },
          text: { type: "object", additionalProperties: { type: "string", maxLength: WEBMCP_MAX_TEXT }, description: "LangMap text to set, e.g. {\"vi\": \"...\", \"en\": \"...\"}" },
          definition: { type: "object", additionalProperties: { type: "string", maxLength: WEBMCP_MAX_DEF }, description: "LangMap definition (def) to set" },
          titleVi: { type: "string", maxLength: WEBMCP_MAX_TEXT, description: "Convenience for text.vi" },
          titleEn: { type: "string", maxLength: WEBMCP_MAX_TEXT, description: "Convenience for text.en" },
          definitionVi: { type: "string", maxLength: WEBMCP_MAX_DEF, description: "Convenience for definition.vi" },
          definitionEn: { type: "string", maxLength: WEBMCP_MAX_DEF, description: "Convenience for definition.en" },
        },
      },
    },
  },
} as const;

/* ---------------- configure_study_session ---------------- */

export interface StudySnapshot {
  /** kwanmind.features.v1 shape: featureId -> true for enabled packages. */
  featuresEnabled: Record<string, boolean>;
  /** kwanmind.pomodoro.v1 parsed stored object. */
  pomodoro: PomodoroStored;
  /** kwanmind.duereminders.v1 {enabled}. */
  dueRemindersEnabled: boolean;
}
export interface StudyConfigInput {
  pomodoroEnabled?: boolean;
  ttsEnabled?: boolean;
  dueRemindersEnabled?: boolean;
  pomodoro?: Partial<PomodoroSettings>;
}
export type StudyResult =
  | { ok: true; snapshot: StudySnapshot; changed: string[] }
  | { ok: false; error: string };

const bool = (v: unknown): v is boolean => typeof v === "boolean";
const intIn = (v: unknown, lo: number, hi: number) =>
  typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;

export function applyStudyConfig(
  snap: StudySnapshot, input: unknown, opts?: { pomodoroLoaded?: boolean },
): StudyResult {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok: false, error: "input must be an object" };
  const it = input as Record<string, unknown>;
  const has = (k: string) => it[k] !== undefined;
  if (!has("pomodoroEnabled") && !has("ttsEnabled") && !has("dueRemindersEnabled") && !has("pomodoro")) {
    return { ok: false, error: "nothing to configure: pass pomodoroEnabled, ttsEnabled, dueRemindersEnabled and/or pomodoro settings" };
  }
  for (const k of ["pomodoroEnabled", "ttsEnabled", "dueRemindersEnabled"]) {
    if (has(k) && !bool(it[k])) return { ok: false, error: `${k} must be a boolean` };
  }
  let settings: PomodoroSettings = snap.pomodoro.settings;
  if (has("pomodoro")) {
    const p = it.pomodoro;
    if (!p || typeof p !== "object" || Array.isArray(p)) return { ok: false, error: "pomodoro must be an object with workMin/breakMin/sound/vibrate" };
    const pr = p as Record<string, unknown>;
    for (const k of Object.keys(pr)) if (!["workMin", "breakMin", "sound", "vibrate"].includes(k)) return { ok: false, error: `unknown pomodoro field "${k}" (real fields: workMin, breakMin, sound, vibrate)` };
    if (pr.workMin !== undefined && !intIn(pr.workMin, WORK_MIN, WORK_MAX)) return { ok: false, error: `pomodoro.workMin must be an integer ${WORK_MIN}-${WORK_MAX}` };
    if (pr.breakMin !== undefined && !intIn(pr.breakMin, BREAK_MIN, BREAK_MAX)) return { ok: false, error: `pomodoro.breakMin must be an integer ${BREAK_MIN}-${BREAK_MAX}` };
    if (pr.sound !== undefined && !bool(pr.sound)) return { ok: false, error: "pomodoro.sound must be a boolean" };
    if (pr.vibrate !== undefined && !bool(pr.vibrate)) return { ok: false, error: "pomodoro.vibrate must be a boolean" };
    settings = {
      workMin: (pr.workMin as number | undefined) ?? settings.workMin,
      breakMin: (pr.breakMin as number | undefined) ?? settings.breakMin,
      sound: (pr.sound as boolean | undefined) ?? settings.sound,
      vibrate: (pr.vibrate as boolean | undefined) ?? settings.vibrate,
    };
    const differs = settings.workMin !== snap.pomodoro.settings.workMin || settings.breakMin !== snap.pomodoro.settings.breakMin
      || settings.sound !== snap.pomodoro.settings.sound || settings.vibrate !== snap.pomodoro.settings.vibrate;
    if (differs && opts?.pomodoroLoaded) {
      return { ok: false, error: "pomodoro is loaded/open — its cached settings cannot be changed from outside; close the pomodoro panel/package first, then retry" };
    }
  }
  const featuresEnabled: Record<string, boolean> = { ...snap.featuresEnabled };
  const changed: string[] = [];
  const setFeature = (id: string, on: unknown, label: string) => {
    if (!bool(on)) return;
    if (on) { if (!featuresEnabled[id]) changed.push(label); featuresEnabled[id] = true; }
    else { if (featuresEnabled[id]) changed.push(label); delete featuresEnabled[id]; }
  };
  setFeature("pomodoro", it.pomodoroEnabled, "pomodoroEnabled");
  setFeature("tts", it.ttsEnabled, "ttsEnabled");
  setFeature("due-reminders", it.dueRemindersEnabled, "dueRemindersEnabled");
  const pomodoro: PomodoroStored = { ...snap.pomodoro, settings };
  if (JSON.stringify(settings) !== JSON.stringify(snap.pomodoro.settings)) changed.push("pomodoroSettings");
  const dueRemindersEnabled = bool(it.dueRemindersEnabled) ? (it.dueRemindersEnabled as boolean) : snap.dueRemindersEnabled;
  return { ok: true, snapshot: { featuresEnabled, pomodoro, dueRemindersEnabled }, changed };
}

export const WEBMCP_STUDY_SCHEMA = {
  type: "object", properties: {
    pomodoroEnabled: { type: "boolean", description: "Enable/disable the pomodoro package (kwanmind.features.v1)" },
    ttsEnabled: { type: "boolean", description: "Enable/disable the read-aloud (tts) package; no separate persistent tts setting exists" },
    dueRemindersEnabled: { type: "boolean", description: "Enable/disable due-date reminders (kwanmind.duereminders.v1 {enabled} + feature toggle)" },
    pomodoro: {
      type: "object", properties: {
        workMin: { type: "integer", minimum: WORK_MIN, maximum: WORK_MAX },
        breakMin: { type: "integer", minimum: BREAK_MIN, maximum: BREAK_MAX },
        sound: { type: "boolean" }, vibrate: { type: "boolean" },
      },
      description: "Pomodoro settings (kwanmind.pomodoro.v1). Rejected while the pomodoro package is loaded/open.",
    },
  },
} as const;
