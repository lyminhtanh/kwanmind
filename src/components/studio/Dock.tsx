"use client";

import { useEffect, useRef, useState } from "react";
import type { StudioStrings } from "./strings";

interface Props {
  t: StudioStrings;
  mini?: boolean;
  easy?: boolean;
  narrow480?: boolean;
  undoDisabled: boolean;
  redoDisabled: boolean;
  maxLevel: number;
  onUndo: () => void;
  onRedo: () => void;
  onLevel: (level: number) => void;
  onZoomOut: () => void;
  onZoomMenuOpenChange?: (open: boolean) => void;
  onZoomIn: () => void;
  onFit: () => void;
  onRoot: () => void;
}

function FitIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function RootIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="8" cy="8" r="3.2" />
      <path d="M8 1v3M8 12v3M1 8h3M12 8h3" strokeLinecap="round" />
    </svg>
  );
}

export function Dock({
  t,
  mini = false,
  easy = false,
  narrow480 = false,
  undoDisabled,
  redoDisabled,
  maxLevel,
  onUndo,
  onRedo,
  onLevel,
  onZoomOut,
  onZoomMenuOpenChange,
  onZoomIn,
  onFit,
  onRoot,
}: Props) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const zoomBtnRef = useRef<HTMLButtonElement | null>(null);
  const bottomMore = narrow480 && !mini && !easy;
  useEffect(() => {
    onZoomMenuOpenChange?.(zoomOpen);
  }, [zoomOpen, onZoomMenuOpenChange]);
  useEffect(() => {
    if (!zoomOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setZoomOpen(false);
        zoomBtnRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [zoomOpen]);
  return (
    <div className="km-dockw">
      <div className="km-dock" role="toolbar" aria-label={t.dockControls}>
        <button aria-label={t.undone} title={`${t.undone} (Ctrl/⌘+Z)`} disabled={undoDisabled} onClick={onUndo}>
          <span aria-hidden="true">{"↶"}</span>
          <span className="km-docklab">{t.undone}</span>
        </button>
        {bottomMore ? null : (
        <button aria-label={t.redone} title={`${t.redone} (Ctrl/⌘+Shift+Z)`} disabled={redoDisabled} onClick={onRedo}>
          <span aria-hidden="true">{"↷"}</span>
          <span className="km-docklab">{t.redone}</span>
        </button>
        )}
        {mini ? null : (
        <div className="km-detailcol">
        <div className="km-seg" role="group" aria-label={t.detailLevel}>
          <button className={maxLevel === 1 ? "on" : ""} aria-pressed={maxLevel === 1} title={t.levelGonTip} onClick={() => onLevel(1)}>
            {t.short}
          </button>
          <button className={maxLevel === 2 ? "on" : ""} aria-pressed={maxLevel === 2} title={t.levelDetailTip} onClick={() => onLevel(2)}>
            {t.details}
          </button>
          <button className={maxLevel === 3 ? "on" : ""} aria-pressed={maxLevel === 3} title={t.levelFullTip} onClick={() => onLevel(3)}>
            {t.full}
          </button>
        </div>
        <span className="km-detailnote">{t.levelDetailNote}</span>
        </div>
        )}
        {mini || easy ? (
          <div className="km-seg" role="group" aria-label={t.zoomGroup}>
            <button aria-label={t.zoomOut} onClick={onZoomOut}>
              <span aria-hidden="true">{"−"}</span><span className="km-docklab">{t.zoomOut}</span>
            </button>
            <button aria-label={t.fit} title={t.fit} onClick={onFit}>
              <FitIcon />
              <span className="km-docklab">{t.fit}</span>
            </button>
            <button aria-label={t.zoomIn} onClick={onZoomIn}>
              <span aria-hidden="true">{"＋"}</span><span className="km-docklab">{t.zoomIn}</span>
            </button>
          </div>
        ) : (
          <>
            <button aria-label={t.fit} title={t.fit} onClick={onFit}>
              <FitIcon /><span className="km-docklab">{t.fit}</span>
            </button>
            <span className="km-popwrap">
              <button
                ref={zoomBtnRef}
                aria-label={bottomMore ? t.zoomRedo : t.zoomGroup}
                title={bottomMore ? t.zoomRedo : t.zoomGroup}
                aria-expanded={zoomOpen}
                onClick={() => setZoomOpen((v) => !v)}
              >
                {"⋯"}<span className="km-docklab">{bottomMore ? t.zoomRedo : t.zoomGroup}</span>
              </button>
              {zoomOpen ? (
                <>
                  <button
                    className="km-popscrim"
                    aria-label={t.zoomGroup}
                    onClick={() => setZoomOpen(false)}
                  />
                  <div className="km-pop km-zoompop">
                    <div className="km-lb">{bottomMore ? t.zoomRedo : t.zoomGroup}</div>
                    <div className="km-menucol">
                      {bottomMore ? (
                        <>
                          <button onClick={() => { onZoomIn(); setZoomOpen(false); }}>{"＋ "}{t.zoomIn}</button>
                          <button onClick={() => { onZoomOut(); setZoomOpen(false); }}>{"− "}{t.zoomOutNarrow}</button>
                          <span className="km-sep km-seph" aria-hidden="true" />
                          <button disabled={redoDisabled} onClick={() => { onRedo(); setZoomOpen(false); }}>{"↷ "}{t.redone}</button>
                        </>
                      ) : (
                        <>
                      <button
                        onClick={() => {
                          onZoomOut();
                          setZoomOpen(false);
                        }}
                      >
                        {"− "}{t.zoomOut}
                      </button>
                      <button
                        onClick={() => {
                          onZoomIn();
                          setZoomOpen(false);
                        }}
                      >
                        {"＋ "}{t.zoomIn}
                      </button>
                        </>
                      )}
                    </div>
                  </div>
                </>
              ) : null}
            </span>
          </>
        )}
        <button aria-label={t.rootTip} title={t.rootTip} onClick={onRoot}>
          <RootIcon />
          <span className="km-docklab">{t.rootShort}</span>
        </button>
      </div>
    </div>
  );
}
