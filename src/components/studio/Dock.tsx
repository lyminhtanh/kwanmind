"use client";

import { useEffect, useRef, useState } from "react";
import type { StudioStrings } from "./strings";
import type { ChromeDockPlan } from "@/lib/layout-mode";

interface Props {
  t: StudioStrings;
  mini?: boolean;
  easy?: boolean;
  clean?: boolean;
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
  onZoom100?: () => void;
  onFit: () => void;
  onRoot: () => void;
  rootDisabledReason?: string;
  collapsed?: boolean;
  onCollapsedChange?: (collapsed: boolean) => void;
  wide900?: boolean;
  zoomLevel?: number;
  /** ADR 0151 pure chrome plan; when present it owns the mode×form-factor rows below. */
  dockPlan?: ChromeDockPlan;
  onGuide?: () => void;
  guideOpen?: boolean;
}

function MoreIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="8" cy="3.5" r="1.5" />
      <circle cx="8" cy="8" r="1.5" />
      <circle cx="8" cy="12.5" r="1.5" />
    </svg>
  );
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
function GuideIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="8" cy="8" r="6" />
      <path d="M8 4v4M8 12v1" strokeLinecap="round" />
    </svg>
  );
}
function CollapseIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 8h8M8 4v8" strokeLinecap="round" />
    </svg>
  );
}

export function Dock({
  t,
  mini = false,
  easy = false,
  clean = false,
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
  onZoom100,
  onFit,
  onRoot,
  rootDisabledReason,
  collapsed = false,
  onCollapsedChange,
  wide900 = false,
  zoomLevel = 1,
  dockPlan,
  onGuide,
  guideOpen = false,
}: Props) {
  const [zoomOpen, setZoomOpen] = useState(false);
  const undoReason = undoDisabled ? t.undoNoneReason : null;
  const redoReason = redoDisabled ? t.redoNoneReason : null;
  const zoomBtnRef = useRef<HTMLButtonElement | null>(null);
  const zoomPercent = Math.round(zoomLevel * 100);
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
  // ADR 0117 (audit B-bottombar #1): Undo/Redo use NATIVE disabled when
  // their stack is empty — not clickable, out of tab order, reason carried
  // by aria-label/title. (Other blocked buttons keep the aria-disabled
  // convention per GLOSSARY "Nút bị chặn".)
  const undoProps = {
    disabled: undoDisabled,
    "aria-label": undoReason ? `${t.undone} — ${undoReason}` : t.undone,
    title: undoReason ?? `${t.undone} (Ctrl/⌘+Z)`,
    onClick: onUndo,
  };
  const redoProps = {
    disabled: redoDisabled,
    "aria-label": redoReason ? `${t.redone} — ${redoReason}` : t.redone,
    title: redoReason ?? `${t.redone} (Ctrl/⌘+Shift+Z)`,
    onClick: onRedo,
  };
  // Shared zoom popover (QA C-bottombar #5): the fixed-position pop serves
  // both the narrow "Zoom" button and the desktop % readout, so desktop
  // gains the same 100%/Fit/detail entries instead of only −/+.
  const zoomPop = zoomOpen ? (
    <>
      <button className="km-popscrim" tabIndex={-1} aria-hidden="true" aria-label={t.zoomGroup} onClick={() => setZoomOpen(false)} />
      <div className="km-pop km-zoompop">
        <div className="km-lb">{t.zoomGroup} · {zoomPercent}%</div>
        <div className="km-menucol">
          {narrow480 ? null : (
            <div className="km-seg" role="group" aria-label={t.detailLevel} title={t.levelDetailNote}>
              <button className={maxLevel === 1 ? "on" : ""} aria-pressed={maxLevel === 1} title={`${t.levelGonTip} — ${t.levelDetailNote}`} onClick={() => onLevel(1)}>{t.short}</button>
              <button className={maxLevel === 2 ? "on" : ""} aria-pressed={maxLevel === 2} title={`${t.levelDetailTip} — ${t.levelDetailNote}`} onClick={() => onLevel(2)}>{t.details}</button>
              <button className={maxLevel === 3 ? "on" : ""} aria-pressed={maxLevel === 3} title={`${t.levelFullTip} — ${t.levelDetailNote}`} onClick={() => onLevel(3)}>{t.full}</button>
            </div>
          )}
          <button onClick={() => onZoomIn()}>{"＋ "}{t.zoomIn}</button>
          <button onClick={() => onZoomOut()}>{"− "}{narrow480 ? t.zoomOutNarrow : t.zoomOut}</button>
          <button onClick={() => { onFit(); setZoomOpen(false); }}>{t.fitTip}</button>
          {narrow480 ? <button className="km-dock-redo-pop" disabled={redoDisabled} title={redoReason ?? t.redone} onClick={() => { onRedo(); setZoomOpen(false); }}>{"↷ "}{t.redone}</button> : null}
          {onZoom100 ? <button onClick={() => { onZoom100(); setZoomOpen(false); }}>{t.zoom100}</button> : null}
        </div>
      </div>
    </>
  ) : null;
  if (collapsed) {
    return (
      <div className="km-dockw km-dockw-collapsed">
        <div className="km-dock km-dock-collapsed" role="toolbar" aria-label={t.dockControls}>
          {/* Audit B-mobile #5: in the collapsed pill on narrow screens a
              disabled Undo/Redo is hidden instead of occupying dead space;
              the expanded dock always shows both (ADR 0060). */}
          <button className="km-dock-expand" aria-label={t.showToolbar} title={t.showToolbar} aria-expanded={false} onClick={() => onCollapsedChange?.(false)}><span className="km-docklab">{t.showToolbar}</span></button>
        </div>
      </div>
    );
  }
  return (
    <div className="km-dockw">
      <div className="km-dock" role="toolbar" aria-label={t.dockControls}>
        <button className="km-dock-undo" {...undoProps}>
          <span aria-hidden="true">{"↶"}</span>
          <span className="km-docklab">{t.undone}</span>
        </button>
        {/* Desktop: Redo in row. Mobile: Redo in ⋯ popover (PO-A4) */}
        {!narrow480 ? (
        <button className="km-dock-redo" {...redoProps}>
          <span aria-hidden="true">{"↷"}</span>
          <span className="km-docklab">{t.redone}</span>
        </button>
        ) : null}
        {/* Desktop: Detail level column. Mobile: in ⋯ popover (PO-A4) */}
        {!narrow480 && !mini && !clean ? (
        <div className="km-detailcol">
        <div className="km-seg" role="group" aria-label={t.detailLevel} title={t.levelDetailNote}>
          <button className={maxLevel === 1 ? "on" : ""} aria-pressed={maxLevel === 1} title={`${t.levelGonTip} — ${t.levelDetailNote}`} onClick={() => onLevel(1)}>
            {t.short}
          </button>
          <button className={maxLevel === 2 ? "on" : ""} aria-pressed={maxLevel === 2} title={`${t.levelDetailTip} — ${t.levelDetailNote}`} onClick={() => onLevel(2)}>
            {t.details}
          </button>
          <button className={maxLevel === 3 ? "on" : ""} aria-pressed={maxLevel === 3} title={`${t.levelFullTip} — ${t.levelDetailNote}`} onClick={() => onLevel(3)}>
            {t.full}
          </button>
        </div>
        </div>
        ) : null}
        {/* Zoom group */}
        {narrow480 ? (
          /* Mobile (≤480px): Undo → Fit → ⋯(Zoom/Redo) → Root (PO-A4) */
          <>
            {/* Fit button with FitIcon + label "Vừa khung" (PO-A2) */}
            <button className="km-dock-fit" aria-label={t.fitTip} title={t.fitTip} onClick={onFit}>
              <FitIcon /><span className="km-docklab">{t.fit}</span>
            </button>
            {/* ⋯ menu with MoreIcon SVG (PO-A2), groups Zoom+Redo (PO-A3) */}
            <span className="km-popwrap km-dock-more">
              <button
                ref={zoomBtnRef}
                aria-label={t.zoomRedo}
                title={t.zoomRedo}
                aria-expanded={zoomOpen}
                onClick={() => setZoomOpen((v) => !v)}
              >
                <MoreIcon /><span className="km-docklab">{t.zoomRedo}</span>
              </button>
              {zoomPop}
            </span>
          </>
        ) : (
          /* Desktop: Undo → Redo → Detail → − → zoom% → + → Fit → Root (PO-A4) */
          <>
            {/* Inline zoom segment with zoom% (PO-A1) */}
            <div className="km-seg" role="group" aria-label={t.zoomGroup}>
              <button className="km-zoomstep" aria-label={t.zoomOut} title={t.zoomOut} onClick={onZoomOut}>
                <span aria-hidden="true">{"−"}</span><span className="km-docklab">{t.zoomOut}</span>
              </button>
              {/* Zoom percentage only on desktop (PO-A1) */}
              <span className="km-docklab km-zoomval" aria-label={`${zoomPercent}%`}>{zoomPercent}%</span>
              <button className="km-zoomstep" aria-label={t.zoomIn} title={t.zoomIn} onClick={onZoomIn}>
                <span aria-hidden="true">{"＋"}</span><span className="km-docklab">{t.zoomIn}</span>
              </button>
              <button className="km-zoomfit" aria-label={t.fitTip} title={t.fitTip} onClick={onFit}>
                <FitIcon /><span className="km-docklab">{t.fit}</span>
              </button>
            </div>
          </>
        )}
        {/* Root button: Desktop always in row. Mobile: in row (PO-A4) */}
        <button className="km-dock-root" aria-label={rootDisabledReason ? `${t.rootTip} — ${rootDisabledReason}` : t.rootTip} title={rootDisabledReason ?? t.rootTip} disabled={!!rootDisabledReason} onClick={onRoot}>
          <RootIcon />
          <span className="km-docklab">{t.rootShort}</span>
        </button>
        {/* Guide button: only on desktop when not easy (PO-A4 doesn't mention guide on mobile) */}
        {!narrow480 && !easy && onGuide ? <button className="km-dock-guide" aria-label={t.guideAssistant} title={t.guideAssistant} aria-pressed={guideOpen} onClick={onGuide}><GuideIcon /><span className="km-docklab">{t.guideShort}</span></button> : null}
        {/* Dock break (hide toolbar): only on desktop (PO-A3: Mobile KHÔNG cần nút "Ẩn thanh") */}
        {!narrow480 && !easy ? <span className="km-dock-break" aria-hidden="true" /> : null}
        {/* Hide toolbar button: only on desktop (PO-A3) */}
        {!narrow480 ? <button className="km-dock-collapse" aria-label={t.hideToolbar} title={t.hideToolbar} aria-expanded={!collapsed} onClick={() => onCollapsedChange?.(true)}><CollapseIcon /><span className="km-docklab" aria-hidden="true">{t.hideToolbar}</span></button> : null}
      </div>
    </div>
  );
}
