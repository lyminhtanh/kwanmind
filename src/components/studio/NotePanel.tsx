import { lazy, Suspense, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import type { StudioStrings } from "./strings";
import { IconPicker } from "./IconPicker";
import { ShapePicker } from "./ShapePicker";
import { ImageViewer } from "./ImageViewer";
import type { TopicShape } from "@/lib/types";
import {TopicColor} from "@/lib/topic-color";
const TopicColorPicker = lazy(() => import("./TopicColorPicker"));
import type { TopicIconId } from "@/lib/topic-icon-paths";

const GROUPS_KEY = "kwanmind.railGroups";
import {normalizeExternalUrl} from "@/lib/parse";
import {type AttachmentRef} from "@/lib/node-media";
import { type Recurrence, dueQuickPicks, isValidDueDate, localTodayISO } from "@/lib/due";

export interface AsideRow {
  id: number;
  text: string;
  level: number;
  depth: number;
  active: boolean;
}

interface Props {
  t: StudioStrings;
  className?: string;
  style?: CSSProperties;
  crumbs: string[];
  /** Topic ids aligned with `crumbs` (host-built); enables crumb jump. Last/current has no jump. */
  crumbIds?: number[];
  selectedLevel: number;
  selectedIsRoot: boolean;
  parentLevel: number;
  definition: string;
  curLang: string;
  langs: string[];
  rows: AsideRow[];
  onLevelChange: (level: number) => void;
  onDefinitionFocus: () => void;
  onDefinitionBlur: () => void;
  onDefinitionChange: (value: string) => void;
  onDefinitionKeyDown?: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onLangChange: (lang: string) => void;
  onJump: (id: number) => void;
  onClose: () => void;
  locked?: boolean;
  iconValue?: TopicIconId | null;
  iconLabels?: Record<TopicIconId, string>;
  onPickIcon?: (id: TopicIconId) => void;
  onRemoveIcon?: () => void;
  shapeValue?: TopicShape | null;
  shapeLabels?: Record<TopicShape, string>;
  /** ADR 0110: "Default" label naming the active preset it follows. */
  shapeDefaultLabel?: string;
  onPickShape?: (id: TopicShape) => void;
  onRemoveShape?: () => void;
  colorValue?: TopicColor | null;
  colorLabels?: Record<TopicColor, string>;
  onPickColor?: (id: TopicColor) => void;
  onRemoveColor?: () => void;
  onApplyColorToBranch?: () => void;
  externalUrl?: string | null;
  onExternalUrlChange?: (value: string) => void;
  dueValue?: string | null;
  onDueChange?: (value: string | null) => void;
  /** ADR 0096: plain topic due is a neutral milestone date. */
  dueIsMilestone?: boolean;
  rptValue?: Recurrence | null;
  onRptChange?: (value: Recurrence | null) => void;
  /** ADR 0045 amend: non-task (non-root) topics get an explanatory due note + make-task action instead of a hidden due group. */
  onMakeTask?: () => void;
  imageUrl?: string | null;
  imageOverBudget?: boolean;
  onAttachImage?: (file: File) => void;
  onRemoveImage?: () => void;
  attachments?: AttachmentRef[];
  attachmentUrls?: Record<string, string>;
  onAttachFile?: (file: File) => void;
  onRemoveAttachment?: (id: string) => void;
  resizeHandle?: ReactNode;
  sheetHandle?: ReactNode;
  readAloud?: { label: string; speaking?: boolean; paused?: boolean; pauseSupported?: boolean; pauseLabel?: string; onToggle: () => void; onPauseToggle?: () => void; rate?: number; rates?: readonly number[]; onRate?: (rate: number) => void; speedLabel?: string; speedTitle?: string } | null;
  studyToggles?: { id: string; label: string; desc?: string; pressed: boolean; onToggle: () => void }[];
  studyLoadError?: string | null;
  onStudyRetry?: () => void;
  definitionEmptyWarning?: string | null;
  definitionOtherLang?: string | null;
  definitionOtherLangName?: string | null;
}

export function NotePanel({
  t,
  className = "",
  style,
  crumbs,
  crumbIds,
  selectedLevel,
  selectedIsRoot,
  parentLevel,
  definition,
  curLang,
  langs,
  rows,
  onLevelChange,
  onDefinitionFocus,
  onDefinitionBlur,
  onDefinitionChange,
  onDefinitionKeyDown,
  onLangChange,
  onJump,
  onClose,
  locked = false,
  iconValue = null,
  iconLabels,
  onPickIcon,
  onRemoveIcon,
  shapeValue = null,
  shapeLabels,
  shapeDefaultLabel,
  onPickShape,
  onRemoveShape,
  colorValue = null,
  colorLabels,
  onPickColor,
  onRemoveColor,
  onApplyColorToBranch,
  externalUrl = null,
  onExternalUrlChange,
  dueValue = null,
  rptValue = null,
  onRptChange,
  onDueChange,
  dueIsMilestone,
  imageUrl = null,
  imageOverBudget = false,
  onAttachImage,
  onRemoveImage,
  attachments = [],
  attachmentUrls = {},
  onAttachFile,
  onRemoveAttachment,
  resizeHandle,
  sheetHandle,
  readAloud = null,
  studyToggles,
  studyLoadError,
  onStudyRetry,
  definitionEmptyWarning,
  definitionOtherLang,
  definitionOtherLangName,
}: Props) {
  const [urlError, setUrlError] = useState(false);
  const [pendingMediaRemove, setPendingMediaRemove] = useState<"image" | string | null>(null);
  const [imageViewerOpen, setImageViewerOpen] = useState(false);
  const keepMediaBtnRef = useRef<HTMLButtonElement | null>(null);
  const [pendingKey, setPendingKey] = useState("");
  const crumbsKey = crumbs.join(">") + "|" + definition;
  const [secondaryOpenMobile, setSecondaryOpenMobile] = useState(false);
  if (pendingKey !== crumbsKey) { setPendingKey(crumbsKey); if (pendingMediaRemove !== null) setPendingMediaRemove(null); if (secondaryOpenMobile) setSecondaryOpenMobile(false); }
  useEffect(() => { if (pendingMediaRemove !== null) keepMediaBtnRef.current?.focus(); }, [pendingMediaRemove]);
  const [dueError, setDueError] = useState(false);
  const [dueReset, setDueReset] = useState(0);
  const [dueDraft, setDueDraft] = useState<string | null>(null);
  const [prevDueValue, setPrevDueValue] = useState(dueValue);
  if (prevDueValue !== dueValue) { setPrevDueValue(dueValue); setDueDraft(null); }
  const [dueFoldOpen, setDueFoldOpen] = useState<boolean | null>(null);
  const dueInputRef = useRef<HTMLInputElement | null>(null);
  const dueFocusPending = useRef(false);
  // ADR 0096 mở onDueChange cho cả Chủ đề thường (kể cả lúc SSR/prerender):
  // không đọc new Date() trực tiếp khi render — server snapshot null, client mới có hôm nay.
  const dueToday = useSyncExternalStore(
    () => () => {},
    () => localTodayISO(),
    () => null,
  );
  const duePicks = onDueChange && dueToday ? dueQuickPicks(dueToday) : [];
  const dueIsCustom = Boolean(dueValue) && !duePicks.some((p) => p.value === dueValue);
  const dueOpen = dueFoldOpen ?? dueIsCustom;
  useEffect(() => {
    if (dueOpen && dueFocusPending.current) { dueFocusPending.current = false; dueInputRef.current?.focus(); }
  }, [dueOpen]);
  const [hintOpen, setHintOpen] = useState(false);
  const railRef = useRef<HTMLElement | null>(null);
  const [railCanDown, setRailCanDown] = useState(false);
  const measureRail = () => {
    const el = railRef.current;
    if (el) setRailCanDown(el.scrollHeight - el.scrollTop - el.clientHeight > 4);
  };
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [groupsOpen, setGroupsOpen] = useState<{ style: boolean; media: boolean }>(() => {
    try {
      const raw = window.localStorage.getItem(GROUPS_KEY);
      const parsed = raw ? JSON.parse(raw) as { style?: boolean; media?: boolean } : null;
      return { style: Boolean(parsed?.style), media: Boolean(parsed?.media) };
    } catch { return { style: false, media: false }; }
  });
  const toggleGroup = (key: "style" | "media") => {
    setGroupsOpen((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try { window.localStorage.setItem(GROUPS_KEY, JSON.stringify(next)); } catch { /* device-local only */ }
      return next;
    });
  };
  useEffect(() => { measureRail(); }, [groupsOpen, outlineOpen, dueOpen, hintOpen, secondaryOpenMobile]);
  useEffect(() => {
    const el = railRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measureRail);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const styleHasParts: string[] = [
    ...(iconValue ? [`${t.mark}: ${iconLabels?.[iconValue] ?? iconValue}`] : []),
    ...(shapeValue ? [`${t.shape}: ${shapeLabels?.[shapeValue] ?? shapeValue}`] : []),
    ...(colorValue ? [`${t.topicColor}: ${colorLabels?.[colorValue] ?? colorValue}`] : []),
  ];
  const mediaHasParts: string[] = [
    ...(imageUrl ? [t.nodeImage] : []),
    ...(attachments.length ? [t.topicAttachmentsCount.replace("{n}", String(attachments.length))] : []),
    ...(externalUrl ? [t.externalLink] : []),
  ];
  const showStyleGroup = Boolean(
    (iconLabels && onPickIcon && onRemoveIcon && !selectedIsRoot) ||
    (shapeLabels && onPickShape && onRemoveShape) ||
    (colorLabels && onPickColor && onRemoveColor),
  );
  const showMediaGroup = Boolean(onAttachImage || onAttachFile || onExternalUrlChange);
  const commitUrl = (raw: string) => {
    const v = raw.trim();
    if (!v) {
      setUrlError(false);
      if (externalUrl) onExternalUrlChange?.("");
      return;
    }
    const normalized = normalizeExternalUrl(v);
    if (!normalized) {
      setUrlError(true);
      return;
    }
    setUrlError(false);
    onExternalUrlChange?.(normalized);
  };
  return (
    <aside ref={railRef} aria-label={t.outlineAside.replace("{n}", String(rows.length))} className={`km-rail-scroll ${className ?? ""}${railCanDown ? " km-rail-can-down" : ""}`} style={style} onScroll={measureRail}>
      {resizeHandle}
      <div className="km-railhead">
        <div className="km-lb km-railcrumbs" aria-label={crumbs.join(" › ")} title={crumbs.join(" › ")} data-testid="rail-crumbs">{crumbs.map((c, i) => {
          const id = crumbIds?.[i];
          const isLast = i === crumbs.length - 1;
          return (
            <span key={`${i}:${id ?? c}`}>
              {i > 0 ? <span aria-hidden="true">{" › "}</span> : null}
              {!isLast && id !== undefined && crumbIds && crumbIds.length === crumbs.length ? (
                <button type="button" className="km-crumb-btn" data-testid="rail-crumb" onClick={() => onJump(id)}>{c}</button>
              ) : (
                isLast ? <span aria-current="true">{c}</span> : c
              )}
            </span>
          );
        })}</div>
        <div className="km-gripwrap">{sheetHandle}</div>
        {readAloud ? (
          <button
            type="button"
            className="km-railclose"
            aria-label={readAloud.label}
            aria-pressed={readAloud.speaking ?? false}
            title={readAloud.label}
            data-testid="tts-read"
            onClick={readAloud.onToggle}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable={false}>
              <path d="M4 9v6h4l5 4V5L8 9H4Z" />
              <path d="M16.5 8.5a5 5 0 0 1 0 7" />
              <path d="M19 6a8.5 8.5 0 0 1 0 12" />
            </svg>
            <span>{readAloud.label}</span>
          </button>
        ) : null}
        {readAloud?.speaking && !readAloud.paused && readAloud.pauseSupported ? (
          <button type="button" className="km-railclose" aria-label={readAloud.pauseLabel} title={readAloud.pauseLabel} data-testid="tts-pause" onClick={readAloud.onPauseToggle}>
            <span>{readAloud.pauseLabel}</span>
          </button>
        ) : null}
        {readAloud && readAloud.onRate ? (
          <span role="group" aria-label={readAloud.speedLabel} title={readAloud.speedTitle}>
            {(readAloud.rates ?? [0.75, 1, 1.25, 1.5]).map((r) => (
              <button key={r} type="button" className="km-railclose" data-testid={`tts-rate-${r}`} aria-pressed={(readAloud.rate ?? 1) === r} aria-label={`${readAloud.speedLabel ?? ""} ${r}x`} onClick={() => readAloud.onRate?.(r)}>{r}x</button>
            ))}
          </span>
        ) : null}
        <button
          type="button"
          className="km-railclose"
          aria-label={t.closeRail}
          title={t.closeRail}
          onClick={onClose}
        >
          <span aria-hidden="true">{"×"}</span> <span>{t.closeShort}</span>
        </button>
      </div>
      <div className="km-note">
        <label className="km-lb" style={{ display: "block", marginTop: 8 }}>
          {t.definition} ({curLang.toUpperCase()})
        </label>
        <textarea
          readOnly={locked}
          rows={3}
          value={definition}
          placeholder={`${t.definition} (${curLang})`}
          onFocus={() => { setOutlineOpen(false); onDefinitionFocus(); }}
          onBlur={onDefinitionBlur}
          onChange={(e) => onDefinitionChange(e.target.value)}
          onKeyDown={onDefinitionKeyDown}
        />
        {definitionOtherLang ? (() => { const code = definitionOtherLang.toUpperCase(); const langName = definitionOtherLangName ?? code; const msg = t.defInOtherLang.replace("{langName}", langName).replace("{code}", code); return (<div className="km-lb km-def-other" role="note" data-testid="def-other-lang-hint" style={{ marginTop: 4 }}>{msg}{" "}<button type="button" data-testid="def-other-lang-switch" aria-label={msg} onClick={() => onLangChange(definitionOtherLang)} style={{ minHeight: "var(--control-min)" }}>{code}</button></div>); })() : definitionEmptyWarning ? <div className="km-lb" role="note" style={{ marginTop: 4 }}>{definitionEmptyWarning}</div> : null}
        <div className="km-rail-langdepth">
        {langs.length > 1 ? (
          <div className="km-rail-langrow">
          <div className="km-lb" style={{ marginTop: 10, marginBottom: 4 }}>{t.languageGroup}</div>
          <div className="km-seg km-rail-seg" role="group" aria-label={t.languageGroup}>
            {langs.map((lang) => (
              <button
                key={lang}
                className={curLang === lang ? "on" : ""}
                aria-pressed={curLang === lang}
                onClick={() => onLangChange(lang)}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
          </div>
        ) : null}
        <label className="km-lb km-rail-level">
          {t.level}{" "}
          <select
            aria-label={t.levelSelectLabel}
            title={t.levelSelectLabel}
            value={selectedLevel}
            disabled={selectedIsRoot || locked}
            onChange={(e) => onLevelChange(Number(e.target.value))}
          >
            {[1, 2, 3].map((value) => (
              <option key={value} value={value} disabled={value < parentLevel}>
                {value}{value < parentLevel ? ` — ${t.levelBelowParentLocked.replace("{parent}", String(parentLevel))}` : ""}
              </option>
            ))}
          </select>
        </label>
        </div>
        <div className="km-lb" role="note" data-testid="shown-depth-note" style={{ marginTop: 4 }}>{t.shownDepthNote}</div>
        {parentLevel > 1 && !selectedIsRoot ? <div className="km-lb" role="note" data-testid="level-below-parent-note" style={{ marginTop: 4 }}>{t.levelBelowParentLocked.replace("{parent}", String(parentLevel))}</div> : null}
        <button type="button" className="km-rail-secondary-toggle" data-testid="rail-secondary-toggle" aria-expanded={secondaryOpenMobile} aria-controls="km-rail-secondary" onClick={(e) => { const opening = !secondaryOpenMobile; setSecondaryOpenMobile(opening); /* QA C-bottombar #1: on mobile the opened actions (incl. Xoá) sit below the fold under the dock — scroll the toggle clear of the dock so the first action is reachable. */ if (opening) requestAnimationFrame(() => e.currentTarget.scrollIntoView({ block: "nearest" })); }} style={{ minHeight: 48, width: "100%", marginTop: 8, textAlign: "left", whiteSpace: "normal", overflowWrap: "break-word" }}> {t.moreActions} <span aria-hidden="true" className={`km-acc-chev${secondaryOpenMobile ? " open" : ""}`}>▾</span></button>
        <div id="km-rail-secondary" className={`km-rail-secondary${secondaryOpenMobile ? " open" : ""}`}>
        <button type="button" className={`km-info-btn${hintOpen ? " on" : ""}`} aria-label={t.hintLevel} title={t.hintLevel} aria-expanded={hintOpen} aria-controls="km-hint-level" onClick={() => setHintOpen((v) => !v)} style={{ marginTop: 2 }}><span aria-hidden="true">ⓘ</span> {t.explainLevel}</button>
        {hintOpen ? <div id="km-hint-level" className="km-lb" role="note" style={{ marginTop: 4 }}>{t.hintLevel}</div> : null}
        {onDueChange ? (
          <div style={{ marginTop: 10 }}>
            <span className="km-lb" id="km-due-label">{t.dueLabel}</span><div className="km-lb" style={{ marginTop: 4 }}>{dueIsMilestone ? t.dueMilestoneNote : t.dueExplainer}</div>
            <div role="group" aria-labelledby="km-due-label" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginTop: 4, alignItems: "stretch" }}>
              {duePicks.map((pick) => {
                const pressed = dueValue === pick.value;
                const label = pick.key === "today" ? t.dueToday : pick.key === "tomorrow" ? t.dueTomorrow : pick.key === "plus7" ? t.duePlus7 : t.dueWeekendSat;
                const [, mm, dd] = pick.value.split("-");
                const dayLabel = curLang === "en" ? `${mm}/${dd}` : `${dd}/${mm}`;
                return (
                  <button key={pick.key} type="button" aria-pressed={pressed} disabled={locked}
                    onClick={() => { setDueError(false); setDueDraft(null); setDueFoldOpen(false); onDueChange(pick.value); }}
                    style={{ minHeight: "var(--control-min)", height: "100%", whiteSpace: "normal", overflowWrap: "break-word" }}>
                    {label} ({dayLabel}){pressed ? ` ${t.dueSelected}` : ""}
                  </button>
                );
              })}
            </div>
            <button type="button" aria-expanded={dueOpen} aria-controls="km-due" disabled={locked}
              onClick={() => { if (!dueOpen) dueFocusPending.current = true; setDueFoldOpen(!dueOpen); }}
              style={{ minHeight: 48, width: "100%", marginTop: 8, whiteSpace: "normal", overflowWrap: "break-word" }}>
              {dueOpen ? t.dueHideDate : dueIsCustom && dueValue ? t.dueOtherChosen.replace("{date}", curLang === "en" ? `${dueValue.slice(5,7)}/${dueValue.slice(8,10)}` : `${dueValue.slice(8,10)}/${dueValue.slice(5,7)}`) : t.dueOther}
            </button>
            {dueOpen ? (<>
            <div style={{ display: "flex", gap: 8, marginTop: 8, alignItems: "center", flexWrap: "wrap" }}>
              <input ref={dueInputRef} id="km-due" key={`${dueValue ?? ""}:${dueReset}`} type="date" value={dueDraft ?? dueValue ?? ""} aria-label={t.dueLabel} disabled={locked}
                onChange={(e) => { setDueDraft(e.currentTarget.value); setDueError(false); }}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  const v = e.currentTarget.value;
                  if (!v || v === (dueValue ?? "")) { setDueDraft(null); setDueReset((n) => n + 1); return; }
                  if (!isValidDueDate(v)) { setDueError(true); setDueDraft(null); setDueReset((n) => n + 1); return; }
                  setDueError(false); setDueDraft(null); onDueChange(v);
                }}
                onBlur={(e) => {
                  const v = e.currentTarget.value;
                  if (!v || v === (dueValue ?? "")) { setDueDraft(null); if (!v) setDueReset((n) => n + 1); return; }
                  if (!isValidDueDate(v)) { setDueError(true); setDueDraft(null); setDueReset((n) => n + 1); return; }
                  setDueError(false); setDueDraft(null); onDueChange(v);
                }}
                style={{ flex: 1, minWidth: 0, minHeight: "var(--control-min)" }} />
              {dueDraft && dueDraft !== (dueValue ?? "") ? (<button type="button" data-testid="due-save" onMouseDown={(e) => e.preventDefault()} onClick={() => { const v = dueDraft; if (!isValidDueDate(v)) { setDueError(true); setDueDraft(null); setDueReset((n) => n + 1); return; } setDueError(false); setDueDraft(null); onDueChange(v); }} disabled={locked} style={{ minHeight: "var(--control-min)" }}>{t.dueSave}</button>) : null}
              {dueValue || dueDraft ? (<button type="button" data-testid="due-clear" onMouseDown={(e) => e.preventDefault()} onClick={() => { setDueError(false); setDueDraft(null); setDueFoldOpen(false); setDueReset((n) => n + 1); onDueChange(null); }} disabled={locked} style={{ minHeight: "var(--control-min)" }}>{t.dueClear}</button>) : null}
            </div>
            {dueError ? <div className="km-lb" role="alert" style={{ marginTop: 4 }}>{t.dueInvalid}</div> : null}
            {onRptChange ? (<div style={{ marginTop: 8 }} data-testid="rpt-group">
              <label className="km-lb" htmlFor="km-rpt">{t.rptLabel}</label>
              <select id="km-rpt" aria-label={t.rptLabel} disabled={locked || !dueValue} value={rptValue ?? ""} onChange={(e) => onRptChange(e.currentTarget.value ? e.currentTarget.value as Recurrence : null)} style={{ display: "block", width: "100%", marginTop: 4, minHeight: "var(--control-min)" }}>
                <option value="">{t.rptNone}</option><option value="daily">{t.rptDaily}</option><option value="weekly">{t.rptWeekly}</option><option value="monthly">{t.rptMonthly}</option>
              </select>
              {!dueValue ? <div className="km-lb" role="note" style={{ marginTop: 4 }}>{t.rptNeedDue}</div> : null}
            </div>) : null}
            </>) : null}
          </div>
        ) : null}
        {studyToggles && studyToggles.length ? (
          <div style={{ marginTop: 10 }} data-testid="study-focus-group" tabIndex={-1}>
            <div className="km-lb">{t.moreGroupStudy}</div>
            {studyToggles.map((item) => (
              <button key={item.id} type="button" className="km-togrow" data-testid={`study-toggle-${item.id}`} aria-pressed={item.pressed} onClick={item.onToggle}>
                <span className="km-togrow-main"><span className="km-togrow-label">{item.label}</span>{item.desc ? <span className="km-togrow-desc" {...(item.id === "due" ? { "data-testid": "due-open-only-note" } : {})}>{item.desc}</span> : null}</span>
                <span className="km-switchwrap"><span aria-hidden="true" className={`km-switch${item.pressed ? " on" : ""}`}><span className="km-switch-thumb" /></span><span className="km-switch-state">{item.pressed ? t.featureOn : t.featureOff}</span></span>
              </button>
            ))}
            {studyLoadError ? <div className="km-lb" role="alert" style={{ marginTop: 4 }}>{studyLoadError}{onStudyRetry ? <> <button type="button" onClick={onStudyRetry} style={{ minHeight: 48 }}>{t.retryLoad}</button></> : null}</div> : null}
          </div>
        ) : null}
        {showStyleGroup ? (
          <div style={{ marginTop: 10 }}>
            <button type="button" data-testid="rail-style-toggle" aria-expanded={groupsOpen.style} aria-controls="km-rail-style" onClick={() => toggleGroup("style")} style={{ minHeight: 48, width: "100%", textAlign: "left", whiteSpace: "normal", overflowWrap: "break-word" }}>
              {t.styleGroup} <span aria-hidden="true" className={`km-acc-chev${groupsOpen.style ? " open" : ""}`}>▾</span>
            </button>
            {styleHasParts.length ? <div className="km-lb" style={{ marginTop: 4 }}>{t.moreHas.replace("{parts}", styleHasParts.join(", "))}</div> : null}
            <div className="km-lb" data-testid="rail-style-desc" style={{ marginTop: 4 }}>{t.styleGroupDesc}</div>
            {groupsOpen.style ? (<>
              <div className="km-lb" style={{ marginTop: 4 }}>{t.moreHint}</div>
              <div id="km-rail-style">
        {iconLabels && onPickIcon && onRemoveIcon && !selectedIsRoot ? (
          <div style={{ marginTop: 10 }}>
            <IconPicker
              labels={iconLabels}
              value={iconValue}
              noneLabel={t.clearIcon}
              locked={locked}
              onPick={onPickIcon}
              onRemove={onRemoveIcon}
            />
          </div>
        ) : null}
        {shapeLabels && onPickShape && onRemoveShape ? (
          <div style={{ marginTop: 10 }}>
            <span className="km-lb">{t.shape}</span>
            <ShapePicker
              labels={shapeLabels}
              value={shapeValue}
              noneLabel={shapeDefaultLabel ?? t.shapeDefault}
              locked={locked}
              onPick={onPickShape}
              onRemove={onRemoveShape}
            />
          </div>
        ) : null}
        {colorLabels && onPickColor && onRemoveColor ? (
          <div style={{ marginTop: 10 }}>
            <span className="km-lb">{t.topicColor}</span>
            <Suspense fallback={null}><TopicColorPicker labels={colorLabels} value={colorValue} noneLabel={t.topicColorDefault} locked={locked} onPick={onPickColor} onRemove={onRemoveColor} applyBranchLabel={onApplyColorToBranch ? t.topicColorApplyBranch : undefined} onApplyBranch={onApplyColorToBranch} /></Suspense>
          </div>
        ) : null}
                      </div>
            </>) : null}
          </div>
        ) : null}
        {showMediaGroup ? (
          <div style={{ marginTop: 10 }}>
            <button type="button" data-testid="rail-media-toggle" aria-expanded={groupsOpen.media} aria-controls="km-rail-media" onClick={() => toggleGroup("media")} style={{ minHeight: 48, width: "100%", textAlign: "left", whiteSpace: "normal", overflowWrap: "break-word" }}>
              {t.mediaGroup} <span aria-hidden="true" className={`km-acc-chev${groupsOpen.media ? " open" : ""}`}>▾</span>
            </button>
            {mediaHasParts.length ? <div className="km-lb" style={{ marginTop: 4 }}>{t.moreHas.replace("{parts}", mediaHasParts.join(", "))}</div> : null}
            <div className="km-lb" data-testid="rail-media-desc" style={{ marginTop: 4 }}>{t.mediaGroupDesc}</div>
            {groupsOpen.media ? (<>
              <div className="km-lb" style={{ marginTop: 4 }}>{t.moreHint}</div>
              <div id="km-rail-media">
        {onAttachImage ? (
          <div style={{ marginTop: 10 }}>
            <span className="km-lb">{t.nodeImage}</span>
            {imageUrl ? (
              <div>
                <button type="button" className="km-railnodeimg" aria-label={t.viewImageFull} title={t.viewImageFull} onClick={() => setImageViewerOpen(true)}><img src={imageUrl} alt="" style={{ display: "block", width: "100%", height: "100%", maxHeight: 160, objectFit: "cover" }} /></button>
                {imageViewerOpen ? <ImageViewer src={imageUrl} alt={t.viewImageFull} closeLabel={t.closeImageViewer} onClose={() => setImageViewerOpen(false)} /> : null}
                {onRemoveImage ? (pendingMediaRemove === "image" ? (
                  <div role="alert" style={{ marginTop: 6 }} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); setPendingMediaRemove(null); } }}>
                    <div className="km-lb">{t.removeImageConfirm}</div>
                    <div style={{ display: "flex", gap: 6, marginTop: 4, flexWrap: "wrap" }}>
                      <button type="button" ref={keepMediaBtnRef} onClick={() => setPendingMediaRemove(null)}>{t.keepMap}</button>
                      <button type="button" disabled={locked} onClick={() => { setPendingMediaRemove(null); onRemoveImage(); }}>{t.deleteForever}</button>
                    </div>
                  </div>
                ) : (
                  <button type="button" style={{ marginTop: 4 }} onClick={() => setPendingMediaRemove("image")} disabled={locked}>
                    {t.removeImage}
                  </button>
                )) : null}
              </div>
            ) : (
              <div className="km-cloudrow">
                <button type="button" disabled={locked} onClick={() => document.getElementById("km-node-image-input")?.click()}>{t.attachImage}</button>
                <input
                  id="km-node-image-input"
                  type="file"
                  accept="image/*"
                  aria-label={t.attachImage}
                  disabled={locked}
                  hidden
                  onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) onAttachImage(f); e.currentTarget.value = ""; }}
                />
              </div>
            )}
            {imageOverBudget ? (
              <div className="km-lb" role="alert" style={{ marginTop: 4 }}>{t.imageBudgetWarn}</div>
            ) : null}
          </div>
        ) : null}
        {onAttachFile ? (
          <div style={{ marginTop: 10 }}>
            <span className="km-lb">{t.topicAttachments}</span>
            {attachments.map((a) => (
              <div key={a.id} style={{ marginTop: 4, display: "flex", gap: 6, alignItems: "center" }}>
                {a.kind === "image" && attachmentUrls[a.ref] ? (
                  <img src={attachmentUrls[a.ref]} alt="" style={{ width: 40, height: 40, objectFit: "cover", borderRadius: 6 }} />
                ) : null}
                {attachmentUrls[a.ref] ? (
                  <a href={attachmentUrls[a.ref]} target="_blank" rel="noopener noreferrer" download={a.name} aria-label={`${t.openAttachment}: ${a.name}`}>{a.name}</a>
                ) : (
                  <span>{a.name} ({t.attachmentMissing})</span>
                )}
                {onRemoveAttachment ? (pendingMediaRemove === a.id ? (
                  <span role="alert" onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); setPendingMediaRemove(null); } }}>
                    <span className="km-lb">{t.removeAttachmentConfirm.replace("{name}", a.name)}</span>{" "}
                    <button type="button" ref={keepMediaBtnRef} onClick={() => setPendingMediaRemove(null)}>{t.keepMap}</button>{" "}
                    <button type="button" disabled={locked} onClick={() => { setPendingMediaRemove(null); onRemoveAttachment(a.id); }}>{t.deleteForever}</button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setPendingMediaRemove(a.id)} disabled={locked} aria-label={`${t.removeAttachment}: ${a.name}`}>{t.removeAttachment}</button>
                )) : null}
              </div>
            ))}
            <div className="km-cloudrow">
              <button type="button" disabled={locked} onClick={() => document.getElementById("km-node-attach-input")?.click()}>{t.attachFile}</button>
              <input id="km-node-attach-input" type="file" accept="image/png,image/jpeg,image/webp,application/pdf" aria-label={t.attachFile} disabled={locked} hidden
                onChange={(e) => { const f = e.currentTarget.files?.[0]; if (f) onAttachFile(f); e.currentTarget.value = ""; }} />
            </div>
          </div>
        ) : null}
        {onExternalUrlChange ? (
          <div style={{ marginTop: 10 }}>
            <label className="km-lb" htmlFor="km-ext-url">
              {t.externalLink}
            </label>
            <div style={{ display: "flex", gap: 6, marginTop: 4, alignItems: "center" }}>
              <input
                id="km-ext-url"
                key={externalUrl ?? ""}
                type="text"
                inputMode="url"
                defaultValue={externalUrl ?? ""}
                placeholder={t.externalLinkPlaceholder}
                aria-label={t.externalLink}
                aria-invalid={urlError}
                readOnly={locked}
                style={{ flex: 1, minWidth: 0 }}
                onChange={() => setUrlError(false)}
                onBlur={(e) => commitUrl(e.currentTarget.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    commitUrl(e.currentTarget.value);
                  } else if (e.key === "Escape") {
                    e.preventDefault();
                    e.currentTarget.value = externalUrl ?? "";
                    setUrlError(false);
                    e.currentTarget.blur();
                  }
                }}
              />
              {externalUrl ? (
                <button
                  type="button"
                  aria-label={t.openExternalLink}
                  title={t.openExternalLink}
                  onClick={() =>
                    window.open(externalUrl, "_blank", "noopener,noreferrer")
                  }
                >
                  {t.openExternalLink}
                </button>
              ) : null}
            </div>
            {urlError ? (
              <div className="km-lb" role="alert" style={{ color: "var(--danger)", marginTop: 4 }}>
                {t.invalidExternalLink}
              </div>
            ) : null}
          </div>
        ) : null}
              </div>
            </>) : null}
          </div>
        ) : null}
        </div>
      </div>
      <button type="button" data-testid="rail-outline-toggle" aria-expanded={outlineOpen} aria-controls="km-rail-outline" onClick={() => setOutlineOpen((v) => !v)} style={{ minHeight: 48, width: "100%", textAlign: "left", marginTop: 16, whiteSpace: "normal", overflowWrap: "break-word" }}>
        {t.outlineAside.replace("{n}", String(rows.length))}
      </button>
      {outlineOpen ? (
      <div id="km-rail-outline">
        {rows.map((row) => (
          <button
            type="button"
            key={row.id}
            data-testid="rail-outline-row"
            className={`km-outline-item km-rail-outline-row ${row.active ? "on" : ""}`}
            aria-label={`${row.text} (${t.level} ${row.level})`}
            style={{ paddingLeft: 10 + row.depth * 12 }}
            onClick={() => onJump(row.id)}
          >
            <span>{row.text}</span>
          </button>
        ))}
      </div>
      ) : null}
    </aside>
  );
}
