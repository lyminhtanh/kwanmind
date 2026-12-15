"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LinkIcon, TopicIcon } from "./TopicIcon";
import type { TopicIconId } from "@/lib/topic-icon-paths";
import { isImeComposing } from "@/lib/studio";
import type { MapState, Topic } from "@/lib/types";
import { countHiddenSearchMatches } from "@/lib/mindmap";
import {childrenOf, getTopic} from "@/lib/tree";
import {topicColorDimmedIds, topicColorsInState, normalizeTopicColor, type TopicColor} from "@/lib/topic-color";
import { flattenOutline } from "@/lib/outline-flatten";
import { foldForSearch, highlightIntervals, searchOutlineDetailed, type OutlineSearchMatch } from "@/lib/outline-search";
import { countTopicsHiddenByDetailLevel } from "@/lib/visibility";
import { outlinePositionPath, outlineExtraKinds } from "@/lib/mindmap";
import { localTodayISO, dueStatus, dueDayDiff, compareDue } from "@/lib/due";

interface Props {
  displayMap: MapState;
  root: Topic;
  maxLevel: number;
  onlyUnfinished: boolean;
  /** Display-only sort (tree order stays stored order). Default "tree". */
  outlineSort?: "tree" | "due";
  emptyText: string;
  query: string;
  noResultsText: string;
  textOf: (topic: Topic) => string;
  /** Second-language line under the topic name (null = none for that topic). */
  secondTextOf?: (topic: Topic) => string | null;
  secondLangCode?: string | null;
  /** Current UI language code; matches only there need no badge. */
  currentLang?: string;
  /** Template with {lang}/{where} naming where a hit matched (multi-language search). */
  searchMatchedIn?: string;
  searchWhereText?: string;
  searchWhereDef?: string;
  onToggleDone: (id: number, done: boolean) => void;
  onJump: (id: number) => void;
  onResultJump: (id: number) => void;
  iconLabels?: Record<TopicIconId, string>;
  externalLinkLabel?: string;
  colorFilter?: TopicColor | null;
  onColorFilter?: (c: TopicColor | null) => void;
  colorLabels?: Record<TopicColor, string>;
  allColorLabel?: string;
  dueLabels?: { today: string; overdue1: string; overdue: string; in1: string; inDays: string; done: string; milestone?: string; recurDaily?: string; recurWeekly?: string; recurMonthly?: string };
  // ADR 0048 inline editing (host wires these through commit()).
  selectedId?: number;
  locked?: boolean;
  /** Shared-map view-only: edit tools are not rendered at all (not CSS-hidden). */
  readOnly?: boolean;
  onSelect?: (id: number) => void;
  onRename?: (id: number, value: string) => void;
  onAddSibling?: (id: number, value: string) => number;
  onSplit?: (id: number, value: string, pos: number) => number;
  keptPreviousLabel?: string;
  onAddChild?: (id: number, value: string) => number;
  onIndent?: (id: number, value: string) => boolean;
  onOutdent?: (id: number, value: string) => boolean;
  onMove?: (id: number, targetId: number) => void;
  filteredHint?: string;
  hiddenByDetailLabel?: string;
  hiddenSearchLabel?: string;
  expandDetailLabel?: string;
  onExpandDetail?: () => void;
  showAllLevelsLabel?: string;
  onShowAllLevels?: () => void;
  childCountLabel?: string;
  collapseBranchLabel?: string;
  expandBranchLabel?: string;
  collapseBranchShort?: string;
  expandBranchShort?: string;
  showDefinitionsLabel?: string;
  showDefOnLabel?: string;
  showDefOffLabel?: string;
  definitionLabel?: string;
  srLabelTemplate?: string;
  taskDoneLabel?: string;
  taskUndoneLabel?: string;
  hasDefinitionLabel?: string;
  hasImageLabel?: string;
  hasAttachmentLabel?: string;
  definitionOf?: (topic: Topic) => string;
  onToggleBranch?: (id: number, collapsed: boolean) => void;
  editTopicLabel?: string;
  keysHint?: string;
  /** Outline smart hint, rendered in-flow inside the panel (never an overlay). */
  outlineHint?: ReactNode;
  searchResultsLabel?: string;
  selectedTopicLabel?: string;
  onEditStart?: () => void;
  onGripEngage?: () => void;
  lockedNote?: string;
  blockedLockedReason?: string;
  blockedFilteredReason?: string;
  editHint?: string;
  editAddChildLabel?: string;
  editAddSiblingLabel?: string;
  editDoneLabel?: string;
  editCancelLabel?: string;
  editHintFiltered?: string;
  editTouchHint?: string;
  touchKeysHint?: string;
  splitTopicLabel?: string;
  filteredCountLabel?: string;
  filteredDueOrderLabel?: string;
  jumpLabel?: string;
  addChildLabel?: string;
  addSiblingLabel?: string;
  indentLabel?: string;
  outdentLabel?: string;
  dragLabel?: string;
  jumpShort?: string; addChildShort?: string; addSiblingShort?: string; indentShort?: string; outdentShort?: string; dragShort?: string;
  moveUpShort?: string; moveDownShort?: string; moveUpLabel?: string; moveDownLabel?: string;
  movedToLabel?: string; movedUndoLabel?: string; undoLabel?: string;
  onMoveStep?: (id: number, dir: -1 | 1) => void;
  onUndoMove?: () => void;
  onMergePrevious?: (id: number, value: string) => { id: number; text: string; cursor: number } | null;
  onBatchRemove?: (ids: number[]) => void;
  onBatchSetDone?: (ids: number[], done: boolean) => void;
  multiSelectedLabel?: string;
  multiDeleteLabel?: string;
  multiDoneLabel?: string;
  dragLevelLabel?: string;
  // PO-O4: inline Ảnh trong node thumbnails from the per-device media store.
  imageUrls?: Record<string, string>;
  imageMissingLabel?: string;
  // PO-O10: text-outline PDF export with Định nghĩa / Nhãn màu options.
  onExportOutlinePdf?: (opts: { includeDef: boolean; includeColor: boolean }) => void;
  outlinePdfLabel?: string;
  outlinePdfIncludeDefLabel?: string;
  outlinePdfIncludeColorLabel?: string;
  outlineToolsLabel?: string;
}

export function OutlineView(p: Props) {
  const { displayMap, root, maxLevel, onlyUnfinished, emptyText, query, noResultsText, textOf, onToggleDone, onJump, onResultJump, colorFilter = null, onColorFilter } = p;
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const composingRef = useRef(false);
  const finishingRef = useRef<number | null>(null); // id currently finishing; guards only that editor's blur/double-finish, never a sibling editor opened by its Enter/Alt+Enter
  const lastTapRef = useRef<{ id: number; t: number }>({ id: -1, t: 0 });
  const [blockedNote, setBlockedNote] = useState<{ id: number; text: string } | null>(null);
  const [keptNote, setKeptNote] = useState<{ id: number; text: string } | null>(null);
  const [moveNotice, setMoveNotice] = useState<{ text: string; undo: boolean } | null>(null);
  const [collapsedBranches, setCollapsedBranches] = useState<ReadonlySet<number>>(new Set());
  const [showDefs, setShowDefs] = useState<boolean>(() => { try { return window.localStorage.getItem("kwanmind.outlineShowDefs.v1") === "1"; } catch { return false; } });
  const toggleShowDefs = () => setShowDefs((v) => { const nv = !v; try { window.localStorage.setItem("kwanmind.outlineShowDefs.v1", nv ? "1" : "0"); } catch { /* private mode */ } return nv; });
  const isCollapsed = (n: Topic) => !!n.collapsed || collapsedBranches.has(n.id);
  const toggleBranch = (n: Topic) => {
    if (editing !== null && (editing === n.id || displayMap.nodes.some((x) => x.id === editing && (x.parent === n.id)))) setEditing(null);
    if (p.onToggleBranch) { p.onToggleBranch(n.id, !isCollapsed(n)); return; }
    setCollapsedBranches((prev) => { const next = new Set(prev); if (next.has(n.id)) next.delete(n.id); else next.add(n.id); return next; });
  };
  const extraLabel = (n: Topic): string => {
    const parts: string[] = [];
    for (const k of outlineExtraKinds(n)) {
      if (k === "definition") parts.push(p.hasDefinitionLabel ?? "có Định nghĩa");
      else if (k === "image") parts.push(p.hasImageLabel ?? "có ảnh");
      else if (k === "attachment") parts.push(p.hasAttachmentLabel ?? "có file đính kèm");
      else if (k === "link") parts.push(p.externalLinkLabel ?? "Liên kết ngoài");
    }
    return parts.join(", ");
  };
  const extras = (n: Topic) => {
    const kinds = outlineExtraKinds(n);
    if (!kinds.length) return null;
    const glyph = { definition: "▤", image: "▣", attachment: "⎘", link: "🔗" } as const;
    const labels = { definition: p.hasDefinitionLabel ?? "có Định nghĩa", image: p.hasImageLabel ?? "có ảnh", attachment: p.hasAttachmentLabel ?? "có file đính kèm", link: p.externalLinkLabel ?? "Liên kết ngoài" } as const;
    const showText = p.selectedId === n.id;
    return (<span className="km-ol-extra" title={extraLabel(n)} aria-label={extraLabel(n)}>{kinds.map((k) => <span key={k} aria-hidden="true">{glyph[k]}{showText ? <span className="km-ol-extra-label"> {labels[k]}</span> : null} </span>)}</span>);
  };
  const srLabel = (n: Topic): string => {
    const path = outlinePositionPath(displayMap, n.id) ?? "";
    const depth = path ? path.split(".").length : n.level;
    let base = (p.srLabelTemplate ?? "Mức {level}, Chủ đề {path}: {text}").replace("{level}", String(depth)).replace("{path}", path).replace("{text}", textOf(n));
    if (n.done !== null) base += ` (${n.done ? (p.taskDoneLabel ?? "đã xong") : (p.taskUndoneLabel ?? "chưa xong")})`;
    if (n.due) base += `, ${n.due}`;
    const ex = extraLabel(n); if (ex) base += `, ${ex}`;
    return base;
  };
  const defPreview = (n: Topic) => {
    if (!showDefs || editing === n.id) return null;
    const d = p.definitionOf?.(n)?.trim(); if (!d) return null;
    return <span className="km-ol-defpreview"><span className="km-ol-deflabel">{p.definitionLabel ?? "Định nghĩa"}:</span> {d}</span>;
  };
  const showDefsToggle = p.showDefinitionsLabel ? (<button type="button" className={`km-ol-showdefs${showDefs ? " km-ol-on" : ""}`} aria-pressed={showDefs} onClick={(e) => { e.stopPropagation(); toggleShowDefs(); }}>{p.showDefinitionsLabel} · {showDefs ? (p.showDefOnLabel ?? "Bật") : (p.showDefOffLabel ?? "Tắt")}</button>) : null;
  const levelPath = (n: Topic) => { const path = outlinePositionPath(displayMap, n.id); return path ? <span className="km-ol-level" aria-hidden="true">{path}</span> : null; };
  const [multiSel, setMultiSel] = useState<number[]>([]);
  const multiAnchorRef = useRef<number | null>(null);
  const pendingCursorRef = useRef<number | null>(null);
  const suppressClickRef = useRef(false);
  useEffect(() => {
    if (editing === null || pendingCursorRef.current === null) return;
    const cur = pendingCursorRef.current; pendingCursorRef.current = null;
    const input = document.querySelector<HTMLInputElement>(`[data-outline-edit="${editing}"]`);
    if (input) { input.focus(); try { input.setSelectionRange(cur, cur); } catch { /* noop */ } }
  }, [editing, draft]);
  const clearMulti = () => { setMultiSel([]); multiAnchorRef.current = null; };
  const noteMoved = (text: string) => {
    setMoveNotice({ text, undo: !!p.onUndoMove });
    window.setTimeout(() => setMoveNotice((cur) => (cur && cur.text === text ? null : cur)), 8000);
  };
  const filtered = !!foldForSearch(query.trim()) || onlyUnfinished;
  const canEdit = !p.readOnly && !!p.onRename && !p.locked && !filtered; // structural ops
  const canRename = !p.readOnly && !!p.onRename && !p.locked; // ADR 0049: rename allowed while filtered

  const dimmed = topicColorDimmedIds(displayMap, colorFilter);
  const present = topicColorsInState(displayMap).colors.filter((c) => c !== "neutral");
  const colorChip = (n: Topic) => { const c = normalizeTopicColor(n.color); return c !== "neutral" && p.colorLabels ? (<span><span aria-hidden="true" className="km-topiccolor-dot" data-topic-color={c} /> {p.colorLabels[c]}</span>) : null; };
  const filterBar = onColorFilter && present.length ? (<div role="group" aria-label={p.allColorLabel}><button type="button" aria-pressed={colorFilter === null} onClick={() => onColorFilter(null)}>{p.allColorLabel}</button>{present.map((c) => (<button key={c} type="button" aria-pressed={colorFilter === c} onClick={() => onColorFilter(colorFilter === c ? null : c)}><span aria-hidden="true" className="km-topiccolor-dot" data-topic-color={c} /> {p.colorLabels?.[c] ?? c}</button>))}</div>) : null;
  const icon = (n: Topic) => n.icon ? (<span className="km-nodeicon" title={p.iconLabels?.[n.icon]}><TopicIcon id={n.icon} size={14} /></span>) : null;
  const linkIcon = (n: Topic) => n.url ? (
    <a className="km-nodeicon" href={n.url} target="_blank" rel="noopener noreferrer" aria-label={p.externalLinkLabel} title={p.externalLinkLabel} onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}><LinkIcon size={14} /></a>) : null;
  const unfinishedIds = new Set(flattenOutline(displayMap, maxLevel, onlyUnfinished).map((n) => n.id));
  const today = localTodayISO();
  const dueBadge = (n: Topic) => {
    if (!p.dueLabels || !n.due) return null; // ADR 0096: badge mốc trung tính cho Chủ đề thường
    const st = dueStatus(n, today); const diff = dueDayDiff(n.due, today);
    const text = st === "milestone" ? (diff < 0 ? (p.dueLabels.milestone ?? n.due) : diff === 0 ? p.dueLabels.today : diff === 1 ? p.dueLabels.in1 : p.dueLabels.inDays.replace("{n}", String(diff))) : st === "overdue" ? (diff === -1 ? p.dueLabels.overdue1 : p.dueLabels.overdue.replace("{n}", String(-diff))) : st === "today" ? p.dueLabels.today : st === "upcoming" ? (diff === 1 ? p.dueLabels.in1 : p.dueLabels.inDays.replace("{n}", String(diff))) : st === "done" ? p.dueLabels.done : null;
    if (!text) return null;
    const recur = n.rpt === "daily" ? p.dueLabels.recurDaily : n.rpt === "weekly" ? p.dueLabels.recurWeekly : n.rpt === "monthly" ? p.dueLabels.recurMonthly : undefined;
    const prefix = recur ? `↻ ${recur} · ` : "";
    return (<span className="km-duebadge" data-due-status={st} aria-label={`${prefix}${n.due}: ${text}`}>{st === "overdue" ? "⚠ " : ""}{prefix}{n.due} · {text}</span>);
  };
  const secondLine = (n: Topic) => {
    if (editing === n.id) return null;
    const t = p.secondTextOf?.(n);
    return t ? <span className="km-ol-second" lang={p.secondLangCode ?? undefined}>{t}</span> : null;
  };
  const checkbox = (n: Topic) => !p.readOnly && n.done !== null ? (<input type="checkbox" aria-label={srLabel(n)} checked={n.done} onChange={(e) => onToggleDone(n.id, e.target.checked)} />) : null;
  const [pdfDef, setPdfDef] = useState(false);
  // Mobile audit 2026-12-15: collapse filter/export tools by default on small screens so the first row is visible.
  const [toolsOpen, setToolsOpen] = useState<boolean>(() => { try { return !window.matchMedia("(max-width: 720px)").matches; } catch { return true; } });
  const [pdfColor, setPdfColor] = useState(false);
  const exportBar = p.onExportOutlinePdf ? (
    <div className="km-ol-exportbar">
<label className="km-ol-checklabel"><input type="checkbox" checked={pdfDef} onChange={(e) => setPdfDef(e.target.checked)} /> {p.outlinePdfIncludeDefLabel ?? "Định nghĩa"}</label>
      <label className="km-ol-checklabel"><input type="checkbox" checked={pdfColor} onChange={(e) => setPdfColor(e.target.checked)} /> {p.outlinePdfIncludeColorLabel ?? "Nhãn màu"}</label>
      <button type="button" className="km-ol-exportbtn" onClick={() => p.onExportOutlinePdf?.({ includeDef: pdfDef, includeColor: pdfColor })}>{p.outlinePdfLabel ?? "Xuất PDF Dàn ý"}</button>
    </div>
  ) : null;
  const toolsBar = (showDefsToggle || filterBar || exportBar) ? (
    <div className="km-ol-tools">
      <button type="button" className="km-ol-toolstoggle" aria-expanded={toolsOpen} onClick={() => setToolsOpen((v) => !v)}>{toolsOpen ? "▾ " : "▸ "}{p.outlineToolsLabel ?? "Lọc và xuất PDF Dàn ý"}</button>
      {toolsOpen ? <div className="km-ol-toolsbody">{showDefsToggle}{filterBar}{exportBar}</div> : null}
    </div>
  ) : null;
  const imageThumb = (n: Topic) => {
    if (!n.image) return null;
    const url = p.imageUrls?.[n.image.ref];
    if (url) return <img className="km-ol-thumb" src={url} alt="" draggable={false} loading="lazy" onClick={(e) => e.stopPropagation()} />;
    return <span className="km-ol-thumbmissing" role="img" aria-label={p.imageMissingLabel ?? "Ảnh trên máy khác"} title={p.imageMissingLabel ?? "Ảnh trên máy khác"}>🖼 {p.imageMissingLabel ?? "Ảnh trên máy khác"}</span>;
  };

  const startEdit = (n: Topic, initial?: string) => {
    if (!canRename) return;
    p.onSelect?.(n.id);
    setDraft(initial ?? textOf(n));
    setEditing(n.id);
    p.onEditStart?.();
  };
  const commitDraft = (id: number, value: string) => { const v = value.trim(); if (v) p.onRename?.(id, v); };
  const noteKeptPrevious = (id: number) => { const text = p.keptPreviousLabel ?? "Giữ chữ cũ vì dòng trống"; setKeptNote({ id, text }); window.setTimeout(() => setKeptNote((cur) => (cur && cur.id === id && cur.text === text ? null : cur)), 6000); };
  const beginFinish = (id: number) => { finishingRef.current = id; window.setTimeout(() => { if (finishingRef.current === id) finishingRef.current = null; }, 0); };
  const finish = (value?: string) => { if (editing === null || finishingRef.current === editing) return; beginFinish(editing); const v = value ?? draft; const topic = displayMap.nodes.find((t) => t.id === editing); if (!v.trim() && topic && textOf(topic).trim()) noteKeptPrevious(editing); commitDraft(editing, v); setEditing(null); };
  const cancelEdit = () => { if (editing === null || finishingRef.current === editing) return; beginFinish(editing); setEditing(null); };

  const onRowClick = (n: Topic, now: number) => {
    clearMulti();
    p.onSelect?.(n.id);
    if (canRename) {
      if (lastTapRef.current.id === n.id && now - lastTapRef.current.t < 400) { lastTapRef.current = { id: -1, t: 0 }; startEdit(n); return; }
      lastTapRef.current = { id: n.id, t: now };
    }
  };

  // QA D: the Enter/F2/↑↓ handler lives on the topic text span, but a real
  // click often lands on row padding/buttons around it, leaving focus on
  // <body> so the advertised keys did nothing. Any click on the row must
  // select it AND move keyboard focus to its span (clicks on inner buttons
  // stopPropagation, so they are unaffected).
  const focusRow = (n: Topic) => {
    p.onSelect?.(n.id);
    document.querySelector<HTMLElement>(`[data-outline-row="${n.id}"]`)?.focus();
  };

  const [dragPreview, setDragPreview] = useState<{ id: number; dx: number } | null>(null);
  const rowDragLevel = (n: Topic) => ({
    style: { touchAction: "pan-y" as const, transform: dragPreview?.id === n.id ? `translateX(${Math.max(-120, Math.min(120, dragPreview.dx))}px)` : undefined },
    "data-drag-level": dragPreview?.id === n.id ? (dragPreview.dx >= 56 ? "in" : dragPreview.dx <= -56 ? "out" : "near") : undefined,
    onPointerDown: (e: React.PointerEvent) => {
      if (!canEdit || n.id === 1 || editing !== null || e.pointerType === "mouse" && e.button !== 0) return;
      const t = e.target as HTMLElement;
      if (t.closest("li") !== e.currentTarget) return; // nested rows: only the pressed row drags, not ancestors (bubbling)
      if (t.closest(".km-ol-grip,a,input,button,.km-ol-editwrap")) return;
      const startX = e.clientX; let fired = false;
      const move = (ev: PointerEvent) => setDragPreview({ id: n.id, dx: ev.clientX - startX });
      const up = (ev: PointerEvent) => {
        window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up); window.removeEventListener("pointermove", move);
        setDragPreview(null);
        const dx = ev.clientX - startX;
        if (Math.abs(dx) >= 56) {
          fired = true; suppressClickRef.current = true;
          if (dx > 0) p.onIndent?.(n.id, textOf(n)); else p.onOutdent?.(n.id, textOf(n));
          window.setTimeout(() => { suppressClickRef.current = false; }, 0);
        }
      };
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
      void fired;
    },
  });
  const doDrop = (dragId: number, targetId: number) => {
    if (canEdit && dragId !== targetId) { p.onMove?.(dragId, targetId); noteMoved(p.movedUndoLabel ?? ""); }
  };
  const moveStep = (n: Topic, dir: -1 | 1) => {
    if (!canEdit || n.id === 1 || !p.onMoveStep) return;
    const sibs = childrenOf(displayMap, n.parent);
    const at = sibs.findIndex((c) => c.id === n.id);
    if (at < 0 || at + dir < 0 || at + dir >= sibs.length) return;
    p.onMoveStep(n.id, dir);
    const pos = at + dir + 1;
    noteMoved((p.movedToLabel ?? "Vị trí {n}").replace("{n}", String(pos)));
  };

  const blockedReasonFor = (label: string) =>
    p.locked ? (p.blockedLockedReason ?? "{label}").replace("{label}", label)
    : filtered ? (p.blockedFilteredReason ?? "{label}").replace("{label}", label)
    : null;
  const blockedClick = (n: Topic, label: string) => {
    const r = blockedReasonFor(label);
    if (r) setBlockedNote({ id: n.id, text: p.locked ? (p.lockedNote ?? r) : r });
    return r;
  };
  const branchToggle = (n: Topic, kidCount: number) => {
    if (!kidCount) return <span className="km-ol-branchspacer" aria-hidden="true" />;
    const open = !isCollapsed(n);
    const label = (open ? p.collapseBranchLabel : p.expandBranchLabel) ?? (open ? "Thu gọn Nhánh" : "Mở rộng Nhánh");
    const short = open ? p.collapseBranchShort : p.expandBranchShort;
    const labelled = p.selectedId === n.id && short ? short : null;
    return (
      <button type="button" className={`km-ol-branchbtn${labelled ? " km-ol-branchbtn-labelled" : ""}`} aria-expanded={open} aria-label={`${label}: ${textOf(n)}`} title={label}
        onClick={(e) => { e.stopPropagation(); toggleBranch(n); }}>{open ? "▾" : "▸"}{labelled ? <span className="km-ol-branchlabel"> {labelled}</span> : null}</button>
    );
  };
  const grip = (n: Topic) => {
    if (p.readOnly) return null;
    if (n.id === 1) return null;
    if (!canEdit) {
      const label = p.dragLabel ?? "⋮⋮";
      return (
        <span className="km-ol-grip km-ol-blocked" role="button" tabIndex={-1} aria-disabled="true" aria-label={blockedReasonFor(label) ?? label} title={blockedReasonFor(label) ?? label}
          onClick={(e) => { e.stopPropagation(); blockedClick(n, label); }}>⋮⋮</span>
      );
    }
    const active = editing === n.id || (editing === null && p.selectedId === n.id);
    return (
      <span
        className="km-ol-grip" role="button" tabIndex={-1} aria-label={p.dragLabel ?? "⋮⋮"} title={p.dragLabel ?? "⋮⋮"}
        draggable
        onMouseEnter={() => p.onGripEngage?.()}
        onFocus={() => p.onGripEngage?.()}
        onDragStart={(e) => { e.dataTransfer.setData("text/plain", String(n.id)); e.dataTransfer.effectAllowed = "move"; }}
        onPointerDown={(e) => {
          if (e.pointerType === "mouse") return; // HTML5 DnD covers mouse.
          const startId = n.id; const el = e.currentTarget as HTMLElement;
          const up = (ev: PointerEvent) => {
            window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
            const els = document.elementsFromPoint(ev.clientX, ev.clientY) as HTMLElement[];
            const li = els.find((x) => x.dataset && x.dataset.outlineId);
            if (li) doDrop(startId, Number(li.dataset.outlineId));
          };
          window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
          el.setPointerCapture?.(e.pointerId);
        }}
        onClick={(e) => e.stopPropagation()}
      >⋮⋮</span>
    );
  };

  const rowButtons = (n: Topic) => {
    const active = editing === n.id || (editing === null && p.selectedId === n.id);
    if (!active) return null;
    const val = editing === n.id ? draft : textOf(n);
    const btn = (visible: string, title: string | undefined, fn: () => void, blocked = false) => {
      const reason = blocked ? blockedReasonFor(title ?? visible) : null;
      return (
        <button key={visible} type="button" className={blocked ? "km-ol-btn km-ol-blocked" : "km-ol-btn"} aria-disabled={blocked || undefined} aria-label={reason ?? title ?? visible} title={reason ?? title ?? visible} onPointerDown={(e) => e.stopPropagation()} onClick={(e) => { e.stopPropagation(); if (blocked) blockedClick(n, title ?? visible); else fn(); }}>{visible}</button>
      );
    };
    const blocked = !canEdit;
    return (
      <span className="km-ol-actions">
        {!p.readOnly && p.dragShort ? <span className="km-ol-griplabel">⋮⋮ {p.dragShort}</span> : null}
        {!p.readOnly && canRename && editing !== n.id ? btn(`✎ ${p.editTopicLabel ?? "Sửa"}`, p.editTopicLabel, () => startEdit(n)) : null}
        {btn(`⤢ ${p.jumpShort ?? "Bản đồ"}`, p.jumpLabel, () => onJump(n.id))}
        {!p.readOnly ? btn(`＋ ${p.addChildShort ?? "Con"}`, p.addChildLabel, () => { const id = p.onAddChild?.(n.id, val); if (id && id > 0) { setDraft(""); setEditing(id); } }, blocked) : null}
        {!p.readOnly && n.id !== 1 ? btn(`＋ ${p.addSiblingShort ?? "Ngang hàng"}`, p.addSiblingLabel, () => { const id = p.onAddSibling?.(n.id, val); if (id && id > 0) { setDraft(""); setEditing(id); } }, blocked) : null}
        {!p.readOnly && n.id !== 1 ? btn(`↪ ${p.indentShort ?? "Thụt"}`, p.indentLabel, () => { p.onIndent?.(n.id, val); }, blocked) : null}
        {!p.readOnly && n.id !== 1 ? btn(`↩ ${p.outdentShort ?? "Lùi"}`, p.outdentLabel, () => { p.onOutdent?.(n.id, val); }, blocked) : null}
        {!p.readOnly && n.id !== 1 && p.onMoveStep ? btn(`↑ ${p.moveUpShort ?? "Lên"}`, p.moveUpLabel, () => moveStep(n, -1), blocked) : null}
        {!p.readOnly && n.id !== 1 && p.onMoveStep ? btn(`↓ ${p.moveDownShort ?? "Xuống"}`, p.moveDownLabel, () => moveStep(n, 1), blocked) : null}
        {blockedNote?.id === n.id ? <span className="km-ol-blockednote" role="status">{blockedNote.text}</span> : null}
      </span>
    );
  };

  const splitAtCaret = (n: Topic) => {
    if (!canEdit || filtered || n.id === 1 || !p.onSplit) return;
    const input = document.querySelector<HTMLInputElement>(`[data-outline-edit="${n.id}"]`);
    const val = input?.value ?? draft;
    let pos = val.length;
    try { pos = input?.selectionStart ?? val.length; } catch { pos = val.length; }
    const right = val.slice(pos).trim();
    beginFinish(n.id);
    const newId = p.onSplit(n.id, val, pos);
    if (newId && newId > 0) { setDraft(right || "Ý mới"); setEditing(newId); } else setEditing(null);
  };
  const topicSpan = (n: Topic, extra?: ReactNode, onActivate?: () => void) => {
    if (editing === n.id && canRename) {
      return (
        <span className="km-ol-editwrap">
          <input
            className="ot km-ol-edit" data-outline-edit={n.id} autoFocus value={draft} aria-label={srLabel(n)}
            onChange={(e) => setDraft(e.target.value)}
            onFocus={(e) => e.target.select()}
            onBlur={(e) => finish(e.currentTarget.value)}
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onCompositionStart={() => { composingRef.current = true; }}
            onCompositionEnd={() => { composingRef.current = false; }}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (isImeComposing(e.nativeEvent) || composingRef.current) { if (e.key === "Tab") e.preventDefault(); return; }
              if (e.key === "Escape") { e.preventDefault(); beginFinish(n.id); setEditing(null); }
              else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); finish(e.currentTarget.value); }
              else if (e.key === "Enter" && filtered) { e.preventDefault(); finish(e.currentTarget.value); }
              else if (e.key === "Enter") {
                // ADR 0143: Enter (and Alt+Enter) split at caret; Ctrl+Enter above still finishes.
                e.preventDefault();
                if (!filtered && n.id !== 1 && p.onSplit) {
                  beginFinish(n.id);
                  const pos = e.currentTarget.selectionStart ?? e.currentTarget.value.length;
                  const val = e.currentTarget.value;
                  const right = val.slice(pos).trim();
                  const newId = p.onSplit(n.id, val, pos);
                  if (newId && newId > 0) { setDraft(right || "Ý mới"); setEditing(newId); } else setEditing(null);
                } else finish(e.currentTarget.value);
              } else if (e.key === "Backspace" && e.currentTarget.selectionStart === 0 && e.currentTarget.selectionEnd === 0) {
                if (!filtered && !p.locked && n.id !== 1 && p.onMergePrevious) {
                  const merged = p.onMergePrevious(n.id, e.currentTarget.value);
                  if (merged) {
                    e.preventDefault(); beginFinish(n.id);
                    pendingCursorRef.current = merged.cursor;
                    setDraft(merged.text); setEditing(merged.id);
                  }
                }
              } else if (e.key === "Tab" && e.shiftKey) {
                e.preventDefault(); if (!filtered) p.onOutdent?.(n.id, e.currentTarget.value);
              } else if (e.key === "Tab") {
                e.preventDefault(); if (!filtered) p.onIndent?.(n.id, e.currentTarget.value);
              }
            }}
          />
          <span className="km-edit-actions">
            {canEdit && n.id !== 1 && p.onSplit ? <button type="button" className="km-edit-btn km-ol-splitbtn" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); splitAtCaret(n); }}>{p.splitTopicLabel ?? "Tách thành hai"}</button> : null}
            {canEdit ? <button type="button" className="km-edit-btn" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); beginFinish(n.id); const id = p.onAddChild?.(n.id, draft); if (id && id > 0) { setDraft(""); setEditing(id); } }}>{p.editAddChildLabel ?? "Thêm Chủ đề con"}</button> : null}
            {canEdit && n.id !== 1 ? <button type="button" className="km-edit-btn" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); beginFinish(n.id); const id = p.onAddSibling?.(n.id, draft); if (id && id > 0) { setDraft(""); setEditing(id); } }}>{p.editAddSiblingLabel ?? "Thêm Chủ đề cùng cấp"}</button> : null}
            <button type="button" className="km-edit-btn" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); finish(draft); }}>{p.editDoneLabel ?? "Xong"}</button>
            <button type="button" className="km-edit-btn" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); cancelEdit(); }}>{p.editCancelLabel ?? "Hủy"}</button>
          </span>
          {p.editTouchHint ? <span className="km-ol-edittouchhint">{p.editTouchHint}</span> : null}
        </span>
      );
    }
    return (
      <span className="ot" tabIndex={0} role="button" aria-label={srLabel(n)} data-outline-row={n.id}
        onClick={(e) => { e.stopPropagation(); e.currentTarget.focus(); (onActivate ?? (() => onRowClick(n, e.timeStamp)))(); }}
        onDoubleClick={(e) => { e.stopPropagation(); startEdit(n); }}
        onKeyDown={(e) => {
          if (e.key === "F2" || e.key === "Enter") { e.preventDefault(); p.onSelect?.(n.id); startEdit(n); }
          else if ((e.key === "ArrowDown" || e.key === "ArrowUp") && e.shiftKey) {
            e.preventDefault(); e.stopPropagation();
            const scope = e.currentTarget.closest(".km-ol") ?? document;
            const rows = Array.from(scope.querySelectorAll<HTMLElement>("[data-outline-row]"));
            const at = rows.indexOf(e.currentTarget as HTMLElement);
            if (at < 0) return;
            const anchorRow = rows.find((r) => Number(r.dataset.outlineRow) === multiAnchorRef.current);
            const anchorAt = anchorRow ? rows.indexOf(anchorRow) : at;
            if (multiAnchorRef.current === null) multiAnchorRef.current = n.id;
            const nextAt = at + (e.key === "ArrowDown" ? 1 : -1);
            if (nextAt < 0 || nextAt >= rows.length) return;
            const lo = Math.min(anchorAt, nextAt), hi = Math.max(anchorAt, nextAt);
            setMultiSel(rows.slice(lo, hi + 1).map((r) => Number(r.dataset.outlineRow)));
            p.onSelect?.(Number(rows[nextAt].dataset.outlineRow));
            rows[nextAt].focus();
          }
          else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            // ADR 0094: not while editing (this span only renders when not editing);
            // walk the rows actually displayed in DOM order (filtered/collapsed
            // rows are absent), stop at either end (no wrap), reuse the host's
            // select path (onSelect, or the row's own activate in search mode).
            e.preventDefault(); e.stopPropagation();
            const scope = e.currentTarget.closest(".km-ol") ?? document;
            const rows = Array.from(scope.querySelectorAll<HTMLElement>("[data-outline-row]"));
            const at = rows.indexOf(e.currentTarget as HTMLElement);
            if (at < 0) return;
            const next = rows[at + (e.key === "ArrowDown" ? 1 : -1)];
            if (!next) return; // at first/last row: stay put
            const targetId = Number(next.dataset.outlineRow);
            p.onSelect?.(targetId);
            next.focus();
          }
        }}
      >{extra ?? textOf(n)}</span>
    );
  };

  const multiBar = multiSel.length > 1 && !p.readOnly ? (
    <div className="km-ol-multibar" role="status">
      <span>{(p.multiSelectedLabel ?? "{n} Chủ đề đã chọn").replace("{n}", String(multiSel.length))}</span>
      {p.onBatchSetDone ? <button type="button" onClick={() => { p.onBatchSetDone?.(multiSel, true); clearMulti(); }}>{p.multiDoneLabel ?? "Đánh dấu Việc đã xong"}</button> : null}
      {p.onBatchRemove ? <button type="button" onClick={() => { p.onBatchRemove?.(multiSel); clearMulti(); }}>{p.multiDeleteLabel ?? "Xóa các Chủ đề đã chọn"}</button> : null}
      <button type="button" onClick={clearMulti}>{p.editCancelLabel ?? "Hủy"}</button>
    </div>
  ) : null;
  const dropHandlers = {
    onDragOver: (e: React.DragEvent) => { if (canEdit) e.preventDefault(); },
    onDrop: (e: React.DragEvent, targetId: number) => {
      if (!canEdit) return;
      e.preventDefault(); e.stopPropagation();
      const dragId = Number(e.dataTransfer.getData("text/plain"));
      if (dragId) doDrop(dragId, targetId);
    },
  };

  const hiddenLine = (count: number, label?: string) => count > 0 && label && p.onExpandDetail && maxLevel < 3 ? (
    <div className="km-hidden-count" role="status"><span>{label.replace("{n}", String(count))}</span>{p.onShowAllLevels && p.showAllLevelsLabel ? <button type="button" onClick={() => p.onShowAllLevels?.()}>{p.showAllLevelsLabel}</button> : null}<button type="button" aria-label={p.expandDetailLabel} onClick={() => p.onExpandDetail?.()}>{p.expandDetailLabel}</button></div>
  ) : null;
  const keysHintLine = p.keysHint && !p.readOnly ? <p className="km-ol-hint km-ol-keyshint">{p.keysHint}</p> : null;
  const touchHintLine = p.touchKeysHint && !p.readOnly ? <p className="km-ol-hint km-ol-touchhint">{p.touchKeysHint}</p> : null;
  const filteredCountLine = onlyUnfinished && p.filteredCountLabel ? <p className="km-ol-filtered" role="status">{p.filteredCountLabel.replace("{n}", String(displayMap.nodes.filter((x) => x.id !== 1 && unfinishedIds.has(x.id)).length))}{p.filteredDueOrderLabel ? ` · ${p.filteredDueOrderLabel}` : ""}</p> : null;
  const selectedLine = p.selectedTopicLabel && p.selectedId ? (() => { const sel = displayMap.nodes.find((t) => t.id === p.selectedId); return sel ? <p className="km-ol-hint km-ol-selectedline" role="status">{p.selectedTopicLabel.replace("{text}", textOf(sel))}</p> : null; })() : null;
  const foldedQuery = foldForSearch(query.trim());
  if (foldedQuery) {
    const hits = searchOutlineDetailed(displayMap, maxLevel, foldedQuery, onlyUnfinished, textOf);
    const pathOf = (n: Topic): string[] => { const parts: string[] = []; for (let cur = getTopic(displayMap, n.parent); cur; cur = getTopic(displayMap, cur.parent)) parts.unshift(textOf(cur)); return parts; };
    const highlightedText = (text: string): ReactNode => {
      const intervals = highlightIntervals(text, foldedQuery);
      if (!intervals.length) return text;
      const out: ReactNode[] = []; let pos = 0;
      intervals.forEach(([a, b], i) => { if (a > pos) out.push(text.slice(pos, a)); out.push(<mark key={i}>{text.slice(a, b)}</mark>); pos = b; });
      if (pos < text.length) out.push(text.slice(pos));
      return out;
    };
    const matchNote = (matches: OutlineSearchMatch[]): string | null => {
      if (!p.searchMatchedIn) return null;
      const notable = matches.filter((m) => m.field === "def" || (m.lang !== null && m.lang !== p.currentLang));
      if (!notable.length) return null;
      return notable.map((m) => p.searchMatchedIn!.replace("{lang}", m.lang ?? "").replace("{where}", m.field === "def" ? (p.searchWhereDef ?? "Định nghĩa") : (p.searchWhereText ?? "tên Chủ đề"))).join("; ");
    };
    return (
      <div className="km-ol">{toolsBar}{moveNotice ? (<div className="km-moveundo" role="status"><span>{moveNotice.text}</span>{moveNotice.undo ? <button type="button" onClick={() => { p.onUndoMove?.(); setMoveNotice(null); }}>{p.undoLabel ?? "Hoàn tác"}</button> : null}</div>) : null}
        {p.filteredHint ? <p className="km-ol-filtered">{p.filteredHint}</p> : null}
        {keysHintLine}{touchHintLine}{p.outlineHint}{selectedLine}{multiBar}
        {p.searchResultsLabel ? <p className="km-ol-hint" role="status">{p.searchResultsLabel.replace("{n}", String(hits.length))}</p> : null}
        {hiddenLine(countHiddenSearchMatches(displayMap, maxLevel, foldedQuery, onlyUnfinished, textOf), p.hiddenSearchLabel)}
        {hits.length ? (
          <ul className="km-search">{hits.map(({ topic: n, matches }) => { const path = pathOf(n); const shown = textOf(n); const alt = matches.find((m) => m.field === "text" && m.text !== shown) ?? matches.find((m) => m.text !== shown); const note = matchNote(matches); return (
            <li key={n.id} data-outline-id={n.id} aria-current={p.selectedId === n.id ? true : undefined} className={`${dimmed.has(n.id) ? "color-dim " : ""}${p.selectedId === n.id ? "km-ol-sel" : ""}${multiSel.includes(n.id) ? " km-ol-multi" : ""}${editing === n.id ? " km-ol-editing" : ""}`.trim() || undefined} onClick={() => { if (suppressClickRef.current) return; focusRow(n); }}>
              {checkbox(n)}{colorChip(n)}{icon(n)}{linkIcon(n)}{extras(n)}{imageThumb(n)}{levelPath(n)}
              {topicSpan(n, highlightedText(shown), () => onResultJump(n.id))}{defPreview(n)}{keptNote?.id === n.id ? <span className="km-ol-blockednote" role="status">{keptNote.text}</span> : null}{dueBadge(n)}{rowButtons(n)}
              {alt ? <div className="km-path" onClick={() => onResultJump(n.id)}>{highlightedText(alt.text)}</div> : null}
              {note ? <div className="km-path">{note}</div> : null}
              {path.length ? <div className="km-path" onClick={() => onResultJump(n.id)}>{path.join(" › ")}</div> : null}
            </li>); })}
          </ul>) : (<p className="km-lb">{noResultsText}</p>)}
      </div>
    );
  }

  const renderNode = (n: Topic): ReactNode => {
    const allKids = childrenOf(displayMap, n.id);
    const kids = allKids.filter((c) => c.level <= maxLevel);
    const ordered = p.outlineSort === "due" ? [...kids].sort((a, b) => compareDue(a, b, today)) : kids;
    const collapsed = isCollapsed(n);
    return (
      <li key={n.id} data-outline-id={n.id} aria-current={p.selectedId === n.id ? true : undefined} className={`${dimmed.has(n.id) ? "color-dim " : ""}${p.selectedId === n.id ? "km-ol-sel" : ""}${multiSel.includes(n.id) ? " km-ol-multi" : ""}${editing === n.id ? " km-ol-editing" : ""}`.trim() || undefined} {...rowDragLevel(n)}
        onDragOver={(e) => dropHandlers.onDragOver(e)} onDrop={(e) => dropHandlers.onDrop(e, n.id)} onClick={() => focusRow(n)}>
        {dragPreview?.id === n.id ? <span className="km-ol-draghint" role="status" aria-label={p.dragLevelLabel ?? "Kéo để đổi cấp"}>{dragPreview.dx >= 56 ? `↪ ${p.indentShort ?? "Thụt"}` : dragPreview.dx <= -56 ? `↩ ${p.outdentShort ?? "Lùi"}` : "⋯"}</span> : null}
        {branchToggle(n, allKids.length)}{grip(n)}{checkbox(n)}{colorChip(n)}{icon(n)}{linkIcon(n)}{extras(n)}{imageThumb(n)}{levelPath(n)}{topicSpan(n)}{keptNote?.id === n.id ? <span className="km-ol-blockednote" role="status">{keptNote.text}</span> : null}{dueBadge(n)}{rowButtons(n)}{secondLine(n)}{defPreview(n)}
        {collapsed && allKids.length && p.childCountLabel ? <button type="button" className="km-ol-morechildren" onClick={(e) => { e.stopPropagation(); toggleBranch(n); }}>{p.childCountLabel.replace("{n}", String(allKids.length))}</button> : null}
        {!collapsed && ordered.length ? <ul>{ordered.map(renderNode)}</ul> : null}
      </li>
    );
  };
  const renderFiltered = (n: Topic): ReactNode => {
    const kids = childrenOf(displayMap, n.id).filter((c) => c.level <= maxLevel).sort((a, b) => compareDue(a, b, today));
    const kidNodes = kids.map(renderFiltered).filter(Boolean);
    if (n.id !== 1 && !unfinishedIds.has(n.id)) return null;
    return (
      <li key={n.id} data-outline-id={n.id} aria-current={p.selectedId === n.id ? true : undefined} className={`${dimmed.has(n.id) ? "color-dim " : ""}${p.selectedId === n.id ? "km-ol-sel" : ""}${multiSel.includes(n.id) ? " km-ol-multi" : ""}${editing === n.id ? " km-ol-editing" : ""}`.trim() || undefined} {...rowDragLevel(n)} onClick={() => { if (suppressClickRef.current) return; focusRow(n); }}>
        {branchToggle(n, childrenOf(displayMap, n.id).length)}{checkbox(n)}{colorChip(n)}{icon(n)}{linkIcon(n)}{extras(n)}{imageThumb(n)}{levelPath(n)}{topicSpan(n)}{keptNote?.id === n.id ? <span className="km-ol-blockednote" role="status">{keptNote.text}</span> : null}{dueBadge(n)}{rowButtons(n)}{secondLine(n)}{defPreview(n)}
        {!isCollapsed(n) && kidNodes.length ? <ul>{kidNodes}</ul> : null}
      </li>
    );
  };
  return (
    <div className="km-ol">{toolsBar}{moveNotice ? (<div className="km-moveundo" role="status"><span>{moveNotice.text}</span>{moveNotice.undo ? <button type="button" onClick={() => { p.onUndoMove?.(); setMoveNotice(null); }}>{p.undoLabel ?? "Hoàn tác"}</button> : null}</div>) : null}
      {onlyUnfinished && p.filteredHint ? <p className="km-ol-filtered">{p.filteredHint}</p> : null}{filteredCountLine}
      {keysHintLine}{touchHintLine}{p.outlineHint}{selectedLine}{multiBar}
      {hiddenLine(countTopicsHiddenByDetailLevel(displayMap, maxLevel), p.hiddenByDetailLabel)}
      <ul>{onlyUnfinished ? renderFiltered(root) : (renderNode(root) ?? <li>{emptyText}</li>)}</ul>
    </div>
  );
}
