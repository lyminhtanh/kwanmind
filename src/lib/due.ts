// ADR 0097 L1/L2 slice 2: extracted verbatim from ./mindmap.ts (due/recurrence
// pure helpers only; setters setDue/setRecurrence/setDone stay in mindmap.ts
// until the mutate-core slice). Behaviour is unchanged; ./mindmap.ts imports
// and re-exports these from here until the L3 barrel removal.

import type { Topic } from "./mindmap.ts";

export type Recurrence = "daily" | "weekly" | "monthly";
export const RECURRENCES: readonly Recurrence[] = ["daily", "weekly", "monthly"];
export function sanitizeRecurrence(v: unknown): Recurrence | null {
  return typeof v === "string" && (RECURRENCES as readonly string[]).includes(v) ? v as Recurrence : null;
}
/** ADR 0095: next due from current due if on/early, else today+period; monthly clamps to month-end. */
export function nextDueDate(due: string, rpt: Recurrence, todayISO: string): string {
  const base = due < todayISO ? todayISO : due;
  if (rpt === "daily") return addDueDays(base, 1);
  if (rpt === "weekly") return addDueDays(base, 7);
  const [y,m,d] = base.split("-").map(Number);
  const nm = m === 12 ? 1 : m + 1, ny = m === 12 ? y + 1 : y;
  const last = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  const pad=(n:number)=>String(n).padStart(2,"0");
  return `${ny}-${pad(nm)}-${pad(Math.min(d,last))}`;
}
/** Hạn validity (ADR 0045): YYYY-MM-DD and a real calendar day. */
export function isValidDueDate(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y,m,d] = v.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m-1, d));
  return dt.getUTCFullYear()===y && dt.getUTCMonth()===m-1 && dt.getUTCDate()===d;
}
export function sanitizeDueDate(v: unknown): string | null { return isValidDueDate(v) ? v : null; }
/** ADR 0052 quick-pick arithmetic on local YYYY-MM-DD days (UTC noon-free math). */
export function addDueDays(iso: string, days: number): string {
  const [y,m,d]=iso.split("-").map(Number); const dt=new Date(Date.UTC(y,m-1,d+days));
  const pad=(n:number)=>String(n).padStart(2,"0");
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth()+1)}-${pad(dt.getUTCDate())}`;
}
/** Nearest Saturday from today inclusive; Sunday -> next Saturday (+6). */
export function nextSaturdayISO(iso: string): string {
  const [y,m,d]=iso.split("-").map(Number); const dow=new Date(Date.UTC(y,m-1,d)).getUTCDay();
  return addDueDays(iso, dow===0 ? 6 : 6-dow);
}
export function dueQuickPicks(todayISO: string): {key:"today"|"tomorrow"|"plus7"|"weekend"; value:string}[] {
  const weekend = nextSaturdayISO(todayISO);
  const picks: {key:"today"|"tomorrow"|"plus7"|"weekend"; value:string}[] = [{key:"today",value:todayISO},{key:"tomorrow",value:addDueDays(todayISO,1)},{key:"plus7",value:addDueDays(todayISO,7)}];
  if (weekend !== todayISO) picks.push({key:"weekend",value:weekend});
  return picks;
}
export function localTodayISO(now: Date = new Date()): string {
  const pad=(n:number)=>String(n).padStart(2,"0");
  return `${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
}
export function dueDayDiff(due: string, today: string): number {
  const p=(x:string)=>{const [y,m,d]=x.split("-").map(Number); return Date.UTC(y,m-1,d);};
  return Math.round((p(due)-p(today))/86400000);
}
export type DueStatus = "none" | "done" | "overdue" | "today" | "upcoming" | "milestone";
export function dueStatus(topic: Pick<Topic,"done"|"due">, today: string = localTodayISO()): DueStatus {
  const due = sanitizeDueDate(topic.due); if (!due) return "none";
  if (topic.done === true) return "done";
  if (topic.done === null) return "milestone"; // ADR 0096: Chủ đề thường = mốc ngày trung tính, không Quá hạn/Đã xong
  if (topic.done !== false) return "none";
  const diff = dueDayDiff(due, today);
  return diff < 0 ? "overdue" : diff === 0 ? "today" : "upcoming";
}
export function compareDue(a: Topic, b: Topic, today: string = localTodayISO()): number {
  const rank=(t:Topic)=>{const s=dueStatus(t,today); return s==="overdue"?0:s==="today"?1:s==="upcoming"?2:s==="milestone"?3:s==="done"?4:5;};
  const r=rank(a)-rank(b); if(r) return r;
  return (sanitizeDueDate(a.due) ?? "9999-12-31").localeCompare(sanitizeDueDate(b.due) ?? "9999-12-31");
}
