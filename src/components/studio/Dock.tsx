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

function FitIcon() {
  return (
    <svg className="km-dock-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function RootIcon() {
  return (
    <svg className="km-dock-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
      <circle cx="8" cy="8" r="3.2" />
      <path d="M8 1v3M8 12v3M1 8h3M12 8h3" strokeLinecap="round" />
    </svg>
  );
}
function GuideIcon() {
  return (
    <svg className="km-dock-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M6.2 6a2 2 0 1 1 2.8 1.85c-.7.35-1 .8-1 1.65v.3" strokeLinecap="round" />
      <circle cx="8" cy="12.5" r=".8" fill="currentColor" stroke="none" />
    </svg>
  );
}
function CollapseIcon() {
  return (
    <svg className="km-dock-icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M4 6l4 4 4-4" strokeLinecap="round" strokeLinejoin="round" />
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
  // ADR 0104 lát 3 (supersedes the ADR 0060 two-row narrow layout): on
  // narrow screens the dock is ONE row — Undo/Redo/Fit/Hide/Root stay
  // visible, the detail level moves into the "…" popover with zoom.
  const narrowDock = dockPlan ? dockPlan.narrowDock : narrow480 && easy;
  // ADR 0132 (audit B #3/#5): OFF at ≤480px gets the same −/Fit/+ zoom
  // segmented as ON desktop, so row 2 is Undo/Redo + Thu phóng −/Vừa khung/+.
  const offNarrow = dockPlan ? dockPlan.offNarrow : narrow480 && !easy;
  // PO-M2 (ADR 0123): narrow dock is ONE priority row — Hoàn tác / Vừa khung /
  // Thu phóng / Ẩn thanh công cụ. Redo, Root and the detail level move into
  // the Thu phóng popover so nothing is lost and no edit/delete sits on row 2.
  const detailInMore = dockPlan ? dockPlan.detailInMore : (narrowDock || offNarrow) && !clean;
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
        <div className="km-lb">{t.zoomGroup} · {Math.round(zoomLevel * 100)}%</div>
        <div className="km-menucol">
          {detailInMore ? (
            <div className="km-seg" role="group" aria-label={t.detailLevel} title={t.levelDetailNote}>
              <button className={maxLevel === 1 ? "on" : ""} aria-pressed={maxLevel === 1} title={`${t.levelGonTip} — ${t.levelDetailNote}`} onClick={() => onLevel(1)}>{t.short}</button>
              <button className={maxLevel === 2 ? "on" : ""} aria-pressed={maxLevel === 2} title={`${t.levelDetailTip} — ${t.levelDetailNote}`} onClick={() => onLevel(2)}>{t.details}</button>
              <button className={maxLevel === 3 ? "on" : ""} aria-pressed={maxLevel === 3} title={`${t.levelFullTip} — ${t.levelDetailNote}`} onClick={() => onLevel(3)}>{t.full}</button>
            </div>
          ) : null}
          <button onClick={() => onZoomIn()}>{"＋ "}{t.zoomIn}</button>
          <button onClick={() => onZoomOut()}>{"− "}{narrowDock ? t.zoomOutNarrow : t.zoomOut}</button>
          <button onClick={() => { onFit(); setZoomOpen(false); }}>{t.fitTip}</button>
          {narrowDock ? <button className="km-dock-root-pop" disabled={!!rootDisabledReason} title={rootDisabledReason ?? t.rootTip} onClick={() => { onRoot(); setZoomOpen(false); }}>{t.rootTip}</button> : null}
          {narrowDock ? <button className="km-dock-redo-pop" disabled={redoDisabled} title={redoReason ?? t.redone} onClick={() => { onRedo(); setZoomOpen(false); }}>{"↷ "}{t.redone}</button> : null}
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
      <div className={narrowDock ? "km-dock km-dock-narrow" : "km-dock"} role="toolbar" aria-label={t.dockControls}>
        <button className="km-dock-undo" {...undoProps}>
          <span aria-hidden="true">{"↶"}</span>
          <span className="km-docklab">{t.undone}</span>
        </button>
        {(dockPlan ? dockPlan.showRedoInRow : !narrowDock) ? (
        <button className="km-dock-redo" {...redoProps}>
          <span aria-hidden="true">{"↷"}</span>
          <span className="km-docklab">{t.redone}</span>
        </button>
        ) : null}
        {((mini || easy) && !narrowDock) || offNarrow ? (
          <div className="km-seg" role="group" aria-label={t.zoomGroup}>
            <button className="km-zoomstep" aria-label={t.zoomOut} title={t.zoomOut} onClick={onZoomOut}>
              <span aria-hidden="true">{"−"}</span><span className="km-docklab">{t.zoomOut}</span>
            </button>
            {easy && !narrow480 ? (
              <span className="km-popwrap">
                <button ref={zoomBtnRef} className="km-scaleval km-scaleval-btn" aria-label={`${t.zoomGroup} · ${Math.round(zoomLevel * 100)}%`} title={`${t.zoomGroup} · ${Math.round(zoomLevel * 100)}%`} aria-expanded={zoomOpen} onClick={() => setZoomOpen((v) => !v)}>{Math.round(zoomLevel * 100)}%</button>
                {zoomPop}
              </span>
            ) : null}
            <button className="km-zoomfit" aria-label={t.fitTip} title={t.fitTip} onClick={onFit}>
              <FitIcon />
              <span className="km-docklab">{t.fit}</span>
            </button>
            <button className="km-zoomstep" aria-label={t.zoomIn} title={t.zoomIn} onClick={onZoomIn}>
              <span aria-hidden="true">{"＋"}</span><span className="km-docklab">{t.zoomIn}</span>
            </button>
          </div>
        ) : (
          <>
            {(dockPlan ? dockPlan.wide900 : wide900) ? (
              <div className="km-seg" role="group" aria-label={t.zoomGroup}>
                <button aria-label={t.zoomOut} title={t.zoomOut} onClick={onZoomOut}>
                  <span aria-hidden="true">{"−"}</span><span className="km-docklab">{t.zoomOut}</span>
                </button>
                <span className="km-popwrap">
                  <button ref={zoomBtnRef} className="km-scaleval km-scaleval-btn" aria-label={`${t.zoomGroup} · ${Math.round(zoomLevel * 100)}%`} title={`${t.zoomGroup} · ${Math.round(zoomLevel * 100)}%`} aria-expanded={zoomOpen} onClick={() => setZoomOpen((v) => !v)}>{Math.round(zoomLevel * 100)}%</button>
                  {zoomPop}
                </span>
                <button aria-label={t.zoomIn} title={t.zoomIn} onClick={onZoomIn}>
                  <span aria-hidden="true">{"＋"}</span><span className="km-docklab">{t.zoomIn}</span>
                </button>
              </div>
            ) : null}
            <button className="km-dock-fit" aria-label={t.fitTip} title={t.fitTip} onClick={onFit}>
              <FitIcon /><span className="km-docklab">{t.fit}</span>
            </button>
            {(dockPlan ? dockPlan.wide900 : wide900) ? null : (
            <span className="km-popwrap km-dock-more">
              <button
                ref={zoomBtnRef}
                aria-label={`${t.zoomGroup} · ${Math.round(zoomLevel * 100)}%`}
                title={`${t.zoomGroup} · ${Math.round(zoomLevel * 100)}%`}
                aria-expanded={zoomOpen}
                onClick={() => setZoomOpen((v) => !v)}
              >
                <span className="km-docklab">{narrowDock ? t.zoomGroup : `${t.zoomGroup} · ${Math.round(zoomLevel * 100)}%`}</span>
              </button>
              {zoomPop}
            </span>
            )}
          </>
        )}

        {(dockPlan ? !dockPlan.showDetailCol : mini || detailInMore || clean) ? null : (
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
        )}

        {(dockPlan ? dockPlan.showRootInRow : !narrowDock) ? (
        <button className="km-dock-root" aria-label={rootDisabledReason ? `${t.rootTip} — ${rootDisabledReason}` : t.rootTip} title={rootDisabledReason ?? t.rootTip} disabled={!!rootDisabledReason} onClick={onRoot}>
          <RootIcon />
          <span className="km-docklab">{t.rootShort}</span>
        </button>
        ) : null}
        {((dockPlan ? dockPlan.showGuideInRow : !easy && narrow480) && onGuide) ? <button className="km-dock-guide" aria-label={t.guideAssistant} title={t.guideAssistant} aria-pressed={guideOpen} onClick={onGuide}><GuideIcon /><span className="km-docklab">{t.guideShort}</span></button> : null}
        {(dockPlan ? dockPlan.showDockBreak : !easy) ? <span className="km-dock-break" aria-hidden="true" /> : null}
        <button className="km-dock-collapse" aria-label={t.hideToolbar} title={t.hideToolbar} aria-expanded={!collapsed} onClick={() => onCollapsedChange?.(true)}><CollapseIcon /><span className="km-docklab" aria-hidden="true">{t.hideToolbar}</span></button>
      </div>
    </div>
  );
}
