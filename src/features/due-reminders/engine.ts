// Due reminders engine (ADR 0045): pure counts, local-date only.
import { dueStatus, localTodayISO, sanitizeDueDate } from "../../lib/mindmap.ts";
export interface DueTask { id: number; due: string | null; done: boolean | null; text?: string }
export interface ListedDueTask extends DueTask { due: string; status: "overdue" | "today" }
/** Overdue+today unfinished tasks, earliest due first (then id) for stable rendering. */
export function listDueTasks(tasks: readonly DueTask[], today: string = localTodayISO()): ListedDueTask[] {
  const out: ListedDueTask[] = [];
  for (const t of tasks) {
    if (!sanitizeDueDate(t.due)) continue;
    const st = dueStatus({ done: t.done, due: t.due }, today);
    if (st === "overdue" || st === "today") out.push({ ...t, due: t.due as string, status: st });
  }
  out.sort((a, b) => a.due.localeCompare(b.due) || a.id - b.id);
  return out;
}
export function summariseDue(tasks: readonly DueTask[], today: string = localTodayISO()) {
  let overdue = 0, todayCount = 0;
  for (const t of tasks) {
    if (!sanitizeDueDate(t.due)) continue;
    const st = dueStatus({ done: t.done, due: t.due }, today);
    if (st === "overdue") overdue++; else if (st === "today") todayCount++;
  }
  return { overdue, today: todayCount };
}
export function dueBannerText(c: { overdue: number; today: number }, lang: "vi" | "en"): string | null {
  if (!c.overdue && !c.today) return null;
  return lang === "en" ? `${c.overdue} overdue · ${c.today} due today` : `${c.overdue} việc quá hạn · ${c.today} việc hôm nay`;
}
