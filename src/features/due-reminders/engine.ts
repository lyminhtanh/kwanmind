// Due reminders engine (ADR 0045): pure counts, local-date only.
import { dueStatus, localTodayISO, sanitizeDueDate } from "../../lib/mindmap.ts";
export interface DueTask { id: number; due: string | null; done: boolean | null }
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
