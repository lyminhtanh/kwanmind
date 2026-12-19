"use client";
import { useEffect, useRef } from "react";
import {
  RECENT_CHANGES,
  RECENT_CHANGES_RELEASE_DATE,
  formatRecentChangeDate,
  groupRecentChanges,
  recentChangesStamp,
  type RecentChange,
} from "@/lib/recent-changes";
import type { StudioStrings } from "./strings";

// "Thay đổi gần đây" dialog (ADR 0113), modelled on the KwanTalk sheet:
// title, grouped entries "DD/MM/YYYY <short text>", footer version line,
// underlined reload link, one primary Close button. Bottom sheet on narrow
// screens via .km-helpwrap/.km-help + the mobile rule in globals.css;
// token variables only, >=17px text, >=48px targets. Esc / scrim / Close all
// call onClose (the parent saves the last-seen stamp).
export function RecentChangesDialog({
  t,
  lang,
  version,
  build,
  onClose,
}: {
  t: StudioStrings;
  lang: "vi" | "en";
  version: string;
  build: string;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
    // Store reference to canvas for focus restoration
    canvasRef.current = document.querySelector('[data-km-stage]') as HTMLCanvasElement | null;
  }, []);
  
  // Restore focus to canvas when dialog closes
  const handleClose = () => {
    onClose();
    if (canvasRef.current) {
      canvasRef.current.focus({ preventScroll: true });
    }
  };
  const groups = groupRecentChanges();
  const row = (e: RecentChange) => (
    <p key={`${e.date}-${e.kind}-${e.textEN}`} className="km-rc-row">
      <span className="km-rc-date">{formatRecentChangeDate(e.date)}</span>{" "}
      {lang === "vi" ? e.textVI : e.textEN}
    </p>
  );
  return (
    <div className="km-helpwrap">
      <button type="button" className="km-helpscrim" aria-label={t.recentChangesClose} onClick={onClose} />
      <div
        className="km-help km-recentchanges"
        role="dialog"
        aria-modal="true"
        aria-label={t.recentChangesTitle}
        data-testid="recent-changes-dialog"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onClose();
          }
        }}
      >
        <h2 className="km-rc-title">{t.recentChangesTitle}</h2>
        <div className="km-rc-body">
        {groups.feature.length ? (
          <>
            <p className="km-rc-group">{t.recentChangesFeatures}</p>
            {groups.feature.map(row)}
          </>
        ) : null}
        {groups.fix.length ? (
          <>
            <p className="km-rc-group">{t.recentChangesFixes}</p>
            {groups.fix.map(row)}
          </>
        ) : null}
        <p className="km-rc-foot">{recentChangesStamp({ version, build, dateISO: RECENT_CHANGES_RELEASE_DATE || RECENT_CHANGES[0]?.date || "" })}</p>
        <button
          type="button"
          className="km-rc-reload"
          onClick={() => {
            window.location.reload();
          }}
        >
          {t.recentChangesReload}
        </button>
        </div>
        <button type="button" ref={closeRef} className="km-rc-close" onClick={handleClose} style={{ minWidth: '44px', minHeight: '44px' }} aria-label={t.recentChangesClose}>
          {t.recentChangesClose}
        </button>
      </div>
    </div>
  );
}
