// Pomodoro storage shape (PO-PM5): settings + completed sessions under the
// package namespace `kwanmind.pomodoro.v1`. Anything corrupt or from the
// wrong version resets to defaults, following the first-map pattern; a
// running session is never persisted.

import {
  BREAK_MAX,
  BREAK_MIN,
  DEFAULT_SETTINGS,
  WORK_MAX,
  WORK_MIN,
  type CompletedSession,
  type PomodoroSettings,
} from "./engine.ts";

export const POMODORO_STORAGE_V = 1;
export const MAX_SESSIONS = 500;

export interface PomodoroStored {
  v: 1;
  settings: PomodoroSettings;
  sessions: CompletedSession[];
}

export function defaultStored(): PomodoroStored {
  return { v: 1, settings: { ...DEFAULT_SETTINGS }, sessions: [] };
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function parseSettings(raw: unknown): PomodoroSettings {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_SETTINGS };
  const value = raw as Record<string, unknown>;
  return {
    workMin: typeof value.workMin === "number" && Number.isFinite(value.workMin) ? clamp(Math.round(value.workMin), WORK_MIN, WORK_MAX) : DEFAULT_SETTINGS.workMin,
    breakMin: typeof value.breakMin === "number" && Number.isFinite(value.breakMin) ? clamp(Math.round(value.breakMin), BREAK_MIN, BREAK_MAX) : DEFAULT_SETTINGS.breakMin,
    sound: typeof value.sound === "boolean" ? value.sound : DEFAULT_SETTINGS.sound,
    vibrate: typeof value.vibrate === "boolean" ? value.vibrate : DEFAULT_SETTINGS.vibrate,
  };
}

function parseSessions(raw: unknown): CompletedSession[] {
  if (!Array.isArray(raw)) return [];
  const out: CompletedSession[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const value = item as Record<string, unknown>;
    if (typeof value.topicId !== "number" || typeof value.endedAt !== "number" || typeof value.workMin !== "number") continue;
    out.push({ topicId: value.topicId, endedAt: value.endedAt, workMin: value.workMin });
  }
  return out.slice(-MAX_SESSIONS);
}

/** Parse the raw storage-port value; corrupt or wrong-version data resets. */
export function parseStoredPomodoro(raw: unknown): PomodoroStored {
  if (!raw || typeof raw !== "object") return defaultStored();
  const value = raw as Record<string, unknown>;
  if (value.v !== POMODORO_STORAGE_V) return defaultStored();
  return { v: 1, settings: parseSettings(value.settings), sessions: parseSessions(value.sessions) };
}

export function appendSession(sessions: CompletedSession[], session: CompletedSession): CompletedSession[] {
  return [...sessions, session].slice(-MAX_SESSIONS);
}

export function countSessionsFor(sessions: CompletedSession[], topicId: number | null): number {
  if (topicId === null) return 0;
  return sessions.filter((s) => s.topicId === topicId).length;
}

/** Most recent completed session for a topic (by stored endedAt), or null. */
export function lastSessionFor(sessions: CompletedSession[], topicId: number | null): CompletedSession | null {
  if (topicId === null) return null;
  let latest: CompletedSession | null = null;
  for (const s of sessions) {
    if (s.topicId === topicId && (latest === null || s.endedAt > latest.endedAt)) latest = s;
  }
  return latest;
}

/** Total work minutes across all completed sessions for a topic. */
export function totalMinutesFor(sessions: CompletedSession[], topicId: number | null): number {
  if (topicId === null) return 0;
  return sessions.filter((s) => s.topicId === topicId).reduce((sum, s) => sum + s.workMin, 0);
}
