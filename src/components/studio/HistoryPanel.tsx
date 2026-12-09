"use client";
import type { SessionState } from "../../lib/studio";
import { historyTimeline } from "../../lib/studio";
import type { StudioStrings } from "./strings";

interface Props { t: StudioStrings; session: SessionState; onJump: (index: number) => void; onClear: () => void; onClose: () => void; }

export default function HistoryPanel({ t, session, onJump, onClear, onClose }: Props) {
  const entries = [...historyTimeline(session)].reverse();
  const kinds: Record<string, string> = { initial: t.histInitial, added: t.histAdded, removed: t.histRemoved, text: t.histText, moved: t.histMoved, changed: t.histChanged };
  return (
    <div className="km-libscrim" role="dialog" aria-modal="true" aria-label={t.historyTitle}>
      <div className="km-lib km-hist">
        <div className="km-libhead">
          <h2>{t.historyTitle}</h2>
          <button aria-label={t.closePanel} onClick={onClose}>×</button>
        </div>
        <p className="km-histnote">{t.historyLocalNote}</p>
        <div className="km-histlist">
          {entries.map((e) => (
            <button key={e.index} className={`km-histrow${e.isCurrent ? " on" : ""}${e.isFuture ? " future" : ""}`}
              disabled={session.locked || e.isCurrent} onClick={() => onJump(e.index)}>
              <span>{e.at ? new Date(e.at).toLocaleTimeString() : "—"}</span>
              <span>{kinds[e.kind] ?? e.kind}{e.topicText ? `: ${e.topicText}` : ""}</span>
              {e.isCurrent ? <span>{t.histCurrent}</span> : null}
            </button>
          ))}
          {entries.length <= 1 ? <p>{t.histEmpty}</p> : null}
        </div>
        <div className="km-libhead">
          <button onClick={onClear}>{t.histClear}</button>
          {session.locked ? <span>{t.lockedReviewHint}</span> : null}
        </div>
      </div>
    </div>
  );
}
