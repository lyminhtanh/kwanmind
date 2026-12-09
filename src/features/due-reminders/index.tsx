"use client";
import type { FeatureHandle, FeatureModule, FeaturePorts } from "../../lib/features/ports";
import type { StudioStrings } from "../../components/studio/strings";
import { summariseDue, dueBannerText } from "./engine";
import { localTodayISO } from "../../lib/mindmap";

export function createDueRemindersFeature(ports: FeaturePorts): FeatureHandle {
  let disposed = false; let notifiedDay = "";
  const stored = ports.storage.get() as { enabled?: boolean; lastNotifiedDay?: string } | null;
  if (stored?.lastNotifiedDay) notifiedDay = stored.lastNotifiedDay;
  const check = () => {
    if (disposed) return;
    const today = localTodayISO(new Date(ports.clock.now()));
    if (notifiedDay === today) return;
    const counts = summariseDue(ports.map.tasks?.() ?? [], today);
    const text = dueBannerText(counts, "vi") ? dueBannerText(counts, "vi") : null;
    if (!text) return;
    const en = dueBannerText(counts, "en")!;
    ports.notify({ vi: text, en }); notifiedDay = today;
    ports.storage.set({ enabled: true, lastNotifiedDay: today });
    ports.ui.chip.set({ topicId: 0, label: { vi: text, en } });
  };
  ports.ui.palette.register({ id: "due.open", label: { vi: "Nhắc hạn Việc", en: "Task due reminders" }, run: () => ports.ui.openPanel() });
  check();
  const stop = ports.clock.every(60_000, check);
  const onVis = () => { if (!document.hidden) check(); };
  document.addEventListener("visibilitychange", onVis);
  return { runCommand(id) { if (id === "due.open") ports.ui.openPanel(); },
    dispose() { disposed = true; stop(); document.removeEventListener("visibilitychange", onVis); ports.ui.chip.set(null); } };
}
export function DueRemindersPanel({ t, onClose }: { t: StudioStrings; onClose?: () => void }) {
  return (<div className="km-helpwrap" role="dialog" aria-label={t.dueTitle}><div className="km-help"><b>{t.dueTitle}</b><p>{t.dueLabel}: {t.dueToday} · ⚠ {t.dueOverdueDays.replace("{n}", "—")}</p>{onClose ? <button type="button" onClick={onClose}>{t.closeRail}</button> : null}</div></div>);
}
const module_: FeatureModule = { create: createDueRemindersFeature, Panel: DueRemindersPanel };
export default module_;
