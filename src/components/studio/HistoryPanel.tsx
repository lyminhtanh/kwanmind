"use client";

import { useEffect, useRef } from "react";
import type { SessionState } from "../../lib/studio";
import { historyTimeline, historyCapStatus, serializeHistory, trimHistory, HISTORY_TRIM_KEEP } from "../../lib/studio";
import type { StudioStrings } from "./strings";

interface Props {
  t: StudioStrings;
  session: SessionState;
  mapName: string;
  persistFailed?: boolean;
  onJump: (index: number) => void;
  onClear: () => void;
  onTrim: (s: SessionState) => void;
  onClose: () => void;
}

export default function HistoryPanel({ t, session, mapName, persistFailed, onJump, onClear, onTrim, onClose }: Props) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const onCloseRef = useRef(onClose);
  const entries = [...historyTimeline(session)].reverse();
  const kinds: Record<string, string> = { initial: t.histInitial, added: t.histAdded, removed: t.histRemoved, text: t.histText, moved: t.histMoved, changed: t.histChanged, def: t.histDef, icon: t.histIcon, shape: t.histShape, color: t.histColor, url: t.histUrl, due: t.histDue, recur: t.histRecur, done: t.histDone, media: t.histMedia, links: t.histLinks };
  const countLabel = (e: (typeof entries)[number]) => {
    const c = e.counts;
    if (!c) return null;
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
    a.click();
    URL.revokeObjectURL(a.href);
  };

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const returnTarget = previous && previous !== document.body
      ? previous
      : document.querySelector<HTMLElement>(".km-node.sel") ?? document.querySelector<HTMLElement>(".km-top button");
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = [...dialog.querySelectorAll<HTMLElement>('button:not(:disabled), select:not(:disabled), input:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])')];
      if (!focusable.length) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !dialog.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !dialog.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      if (returnTarget?.isConnected) returnTarget.focus();
    };
  }, []);

  return (
    <div className="km-helpwrap km-historywrap">
      <button type="button" tabIndex={-1} className="km-helpscrim" aria-label={t.closePanel} onClick={onClose} />
      <div
        ref={dialogRef}
        className="km-help km-hist"
        role="dialog"
        aria-modal="true"
        aria-label={t.historyTitle}
        tabIndex={-1}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <div className="km-histhead">
          <h2>{t.historyTitle}</h2>
          <button ref={closeRef} type="button" aria-label={t.closePanel} onClick={onClose}>{t.closePanel}</button>
        </div>
        <p className="km-histnote">{t.historyLocalNote}</p>
        {capLine ? <p className="km-histnote" role="status" aria-label={`${cap.steps}/${cap.ramCap}`}>{capLine}</p> : null}
        {persistFailed ? <p className="km-histnote" role="alert">{t.histPersistFailed}</p> : null}
        <label className="km-histcap">{t.histRamCap}:{" "}
          <select aria-label={t.histRamCap} value={cap.ramCap} disabled={session.locked}
            onChange={(e) => onTrim({ ...session, historyRamCap: Number(e.target.value) })}>
            <option value={60}>{t.histEdits60}</option>
            <option value={120}>{t.histEdits120}</option>
          </select>{" "}{cap.ramCap > 60 ? t.histRamCapWarn : null}
        </label>
        <div className="km-histlist">
          {entries.map((e) => (
            <button type="button" key={e.index} className={`km-histrow${e.isCurrent ? " on" : ""}${e.isFuture ? " future" : ""}`}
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
        <div className="km-histactions">
          <button type="button" onClick={doClear}>{t.histClear}</button>
          <button type="button" onClick={doTrim} disabled={session.locked || cap.steps <= HISTORY_TRIM_KEEP}>{t.histTrim}</button>
          <button type="button" onClick={doExport} disabled={!cap.steps}>{t.histExport}</button>
          {session.locked ? <span>{t.lockedReviewHint}</span> : null}
        </div>
      </div>
    </div>
  );
}
