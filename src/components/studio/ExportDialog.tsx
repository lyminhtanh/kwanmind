"use client";
import { useEffect, useRef } from "react";
import type { StudioStrings } from "./strings";

// Export dialog (clean More menu): gathers every existing export action in
// one place. Presentation reuses .km-helpwrap/.km-help: centered dialog on
// desktop/tablet, bottom sheet on narrow screens (globals.css
// .km-exportdialog rules, modelled on RecentChangesDialog ADR 0113).
export interface ExportAction {
  testid?: string;
  label: string;
  hint?: string;
  run: () => void;
}

export function ExportDialog({
  t,
  actions,
  onClose,
}: {
  t: StudioStrings;
  actions: ExportAction[];
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
  }, []);
  return (
    <div className="km-helpwrap">
      <button type="button" className="km-helpscrim" aria-label={t.closePanel} onClick={onClose} />
      <div
        className="km-help km-exportdialog"
        role="dialog"
        aria-modal="true"
        aria-label={t.exportDialogTitle}
        data-testid="export-dialog"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onClose();
          }
        }}
      >
        <h2 className="km-rc-title">{t.exportDialogTitle}</h2>
        <div className="km-exportlist" role="menu">
          {actions.map((a) => (
            <button
              key={a.label}
              type="button"
              role="menuitem"
              className="km-exportitem"
              data-testid={a.testid}
              onClick={() => {
                onClose();
                a.run();
              }}
            >
              {a.label}
              {a.hint ? <span className="km-exporthint">{a.hint}</span> : null}
            </button>
          ))}
        </div>
        <button type="button" ref={closeRef} className="km-rc-close" onClick={onClose}>
          {t.closePanel}
        </button>
      </div>
    </div>
  );
}
