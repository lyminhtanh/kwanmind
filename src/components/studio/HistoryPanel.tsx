"use client";
import type { SessionState } from "../../lib/studio";
import { historyTimeline, historyCapStatus, serializeHistory, trimHistory, HISTORY_TRIM_KEEP } from "../../lib/studio";
import type { StudioStrings } from "./strings";

interface Props { t: StudioStrings; session: SessionState; mapName: string; persistFailed?: boolean; onJump: (index: number) => void; onClear: () => void; onTrim: (s: SessionState) => void; onClose: () => void; }

export default function HistoryPanel({ t, session, mapName, persistFailed, onJump, onClear, onTrim, onClose }: Props) {
  const entries = [...historyTimeline(session)].reverse();
  const kinds: Record<string, string> = { initial: t.histInitial, added: t.histAdded, removed: t.histRemoved, text: t.histText, moved: t.histMoved, changed: t.histChanged, def: t.histDef, icon: t.histIcon, shape: t.histShape, color: t.histColor, url: t.histUrl, due: t.histDue, recur: t.histRecur, done: t.histDone, media: t.histMedia, links: t.histLinks };
  const countLabel = (e: (typeof entries)[number]) => {
    const c = e.counts; if (!c) return null;
    const parts = Object.entries(c).filter(([, n]) => n).map(([k, n]) => k === "added" || k === "removed" ? `${kinds[k]} ${n} ${t.histTopics}` : `${n} ${kinds[k] ?? k}`);
    return parts.length > 1 ? parts.join(", ") : null;
  };
  const cap = historyCapStatus(session);
  const capLine = cap.atCap ? t.histCapFull.replace("{cap}", String(cap.ramCap)) : cap.near ? t.histCapNear.replace("{n}", String(cap.steps)).replace("{cap}", String(cap.ramCap)) : null;
  const doTrim = () => { if (window.confirm(t.histTrimConfirm.replace("{keep}", String(HISTORY_TRIM_KEEP)))) onTrim(trimHistory(session)); };
  const doClear = () => { if (window.confirm(t.histClearConfirm)) onClear(); };
  const doJump = (e: (typeof entries)[number]) => {
    if (!e.isFuture && session.redoStack.length > 0 && !window.confirm(t.histJumpConfirm)) return;
    onJump(e.index);
  };
  const doExport = () => {
    if (!window.confirm(t.histExportConfirm)) return;
    const slug = mapName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "map";
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(serializeHistory(session))], { type: "application/json" }));
    a.download = `kwanmind-history-${slug}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click(); URL.revokeObjectURL(a.href);
  };
  return (
    <div className="km-libscrim" role="dialog" aria-modal="true" aria-label={t.historyTitle}>
      <div className="km-lib km-hist">
        <div className="km-libhead">
          <h2>{t.historyTitle}</h2>
          <button aria-label={t.closePanel} onClick={onClose}>×</button>
        </div>
        <p className="km-histnote">{t.historyLocalNote}</p>
        {capLine ? <p className="km-histnote" role="status" aria-label={`${cap.steps}/${cap.ramCap}`}>{capLine}</p> : null}
        {persistFailed ? <p className="km-histnote" role="alert">{t.histPersistFailed}</p> : null}
        <label>{t.histRamCap}:{" "}
          <select aria-label={t.histRamCap} value={cap.ramCap} disabled={session.locked}
            onChange={(e) => onTrim({ ...session, historyRamCap: Number(e.target.value) })}>
            <option value={60}>{t.histEdits60}</option><option value={120}>{t.histEdits120}</option>
          </select>{" "}{cap.ramCap > 60 ? t.histRamCapWarn : null}
        </label>
        <div className="km-histlist">
          {entries.map((e) => (
            <button key={e.index} className={`km-histrow${e.isCurrent ? " on" : ""}${e.isFuture ? " future" : ""}`}
              disabled={session.locked || e.isCurrent} onClick={() => doJump(e)}>
              <span>{e.at ? new Date(e.at).toLocaleString(undefined, { year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }) : "—"}</span>
              <span>{countLabel(e) ?? `${kinds[e.kind] ?? e.kind}${(e.counts?.[e.kind as keyof typeof e.counts] ?? 0) > 1 ? ` ×${e.counts?.[e.kind as keyof typeof e.counts]}` : ""}`}{e.beforeText && e.afterText && e.beforeText !== e.afterText ? `: ${e.beforeText} → ${e.afterText}` : e.topicText && !countLabel(e) ? `: ${e.topicText}` : ""}</span>
              {e.isCurrent ? <span>{t.histCurrent}</span> : null}
              {e.isFuture ? <span>{t.histFutureLabel}</span> : null}
            </button>
          ))}
          {entries.length <= 1 ? <p>{t.histEmpty}</p> : null}
        </div>
        <p className="km-histnote">{t.histJumpNote}</p>
        <div className="km-libhead">
          <button onClick={doClear}>{t.histClear}</button>
          <button onClick={doTrim} disabled={session.locked || cap.steps <= HISTORY_TRIM_KEEP}>{t.histTrim}</button>
          <button onClick={doExport} disabled={!cap.steps}>{t.histExport}</button>
          {session.locked ? <span>{t.lockedReviewHint}</span> : null}
        </div>
      </div>
    </div>
  );
}
