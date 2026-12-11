"use client";

import { useEffect, useRef, useState } from "react";
import {
  MAX_LIBRARY_FOLDERS,
  foldForSearch,
  LIBRARY_SEARCH_MAX_RESULTS,
  librarySearchRank,
  highlightIntervals,
  type LibraryFolder,
  stateHasTopicColor,
  TOPIC_COLOR_IDS,
  type TopicColor,
  type LibraryState,
  TRASH_RETENTION_MS,
  TRASH_EXPIRING_SOON_MS,
} from "@/lib/mindmap";
import type { StudioStrings, UiLang } from "./strings";
import { useLongPress } from "./useLongPress";
import { TEMPLATE_INDEX, flattenTemplatePreview, loadTemplateBody, type TemplateBody } from "@/lib/templates/templates";
import { TreePreview } from "./TreePreview";
import { HeaderIcon } from "./HeaderIcon";
import type { UserTemplate } from "@/lib/templates/user-templates";

const ROOT_KEY = "__root";

interface Props {
  t: StudioStrings;
  ui: UiLang;
  lib: LibraryState;
  onCreate: () => void;
  onCreateFromTemplate?: (templateId: string) => void;
  userTemplates?: UserTemplate[];
  onCreateFromUserTemplate?: (templateId: string) => void;
  onSaveCurrentAsTemplate?: () => void;
  onSwitch: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onRestore?: (id: string) => void;
  onPurge?: (id: string) => void;
  onPurgeAll?: () => void;
  onRestoreExpiringAll?: () => void;
  cloudSupported?: boolean;
  cloudStatus?: Record<string, { fileName: string; dirty: boolean }>;
  onOpenFromCloud?: () => void;
  onClose: () => void;
  closeOnSelect: boolean;
  initialExpanded: string[] | null;
  onExpandedChange: (ids: string[]) => void;
  // Session-only (host state, no localStorage): search/filter/sort survive close/reopen.
  libSearchText: string;
  onLibSearchTextChange: (v: string) => void;
  libSearchQuery: string;
  onLibSearchQueryChange: (v: string) => void;
  libColorFilter: TopicColor | null;
  onLibColorFilterChange: (v: TopicColor | null) => void;
  libSort: "recent" | "name";
  onLibSortChange: (v: "recent" | "name") => void;
  onCreateFolder: () => string | null;
  onRenameFolder: (id: string, name: string) => void;
  onDeleteFolder: (id: string) => void;
  onMoveEntry: (entryId: string, folderId: string | null) => void;
}

export function LibraryPanel({
  t,
  ui,
  lib,
  onCreate,
  onCreateFromTemplate,
  userTemplates = [],
  onCreateFromUserTemplate,
  onSaveCurrentAsTemplate,
  onSwitch,
  onRename,
  onDelete,
  onRestore,
  onPurge,
  onPurgeAll,
  onRestoreExpiringAll,
  cloudSupported = false,
  cloudStatus,
  onOpenFromCloud,
  onClose,
  closeOnSelect,
  initialExpanded,
  onExpandedChange,
  libSearchText: searchText,
  onLibSearchTextChange: setSearchText,
  libSearchQuery: searchQuery,
  onLibSearchQueryChange: setSearchQuery,
  libColorFilter: colorFilter,
  onLibColorFilterChange: setColorFilter,
  libSort,
  onLibSortChange: setLibSort,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onMoveEntry,
}: Props) {
  const liveAll = lib.entries.filter((e) => !e.trashedAt);
  const trashedAll = lib.entries.filter((e) => !!e.trashedAt);
  const [now] = useState(() => Date.now());
  const expiringCount = trashedAll.filter((e) => (e.trashedAt ?? 0) + TRASH_RETENTION_MS - now <= TRASH_EXPIRING_SOON_MS).length;
  const [showTrash, setShowTrash] = useState(false);
  const [confirmPurgeId, setConfirmPurgeId] = useState<string | null>(null);
  const [confirmPurgeAll, setConfirmPurgeAll] = useState(false);
  const [confirmRestoreExpiring, setConfirmRestoreExpiring] = useState(false);
  const keepRestoreRef = useRef<HTMLButtonElement | null>(null);
  const keepRef = useRef<HTMLButtonElement | null>(null);
  const keepAllRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => { if (confirmPurgeId) keepRef.current?.focus(); }, [confirmPurgeId]);
  useEffect(() => { if (confirmPurgeAll) keepAllRef.current?.focus(); }, [confirmPurgeAll]);
  useEffect(() => { if (confirmRestoreExpiring) keepRestoreRef.current?.focus(); }, [confirmRestoreExpiring]);
  useEffect(() => {
    if (!confirmPurgeId && !confirmPurgeAll && !confirmRestoreExpiring) return;
    const onKey = (ev: KeyboardEvent) => { if (ev.key === "Escape") { ev.stopPropagation(); ev.preventDefault(); setConfirmPurgeId(null); setConfirmPurgeAll(false); setConfirmRestoreExpiring(false); } };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [confirmPurgeId, confirmPurgeAll, confirmRestoreExpiring]);
  const activeEntry = liveAll.find((e) => e.id === lib.activeId) ?? liveAll[0] ?? lib.entries[0];
  const activeFolderKey = activeEntry?.folderId ?? ROOT_KEY;
  const [expanded, setExpanded] = useState<string[]>(() => initialExpanded ?? [activeFolderKey]);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [openMenuKey, setOpenMenuKey] = useState<string | null>(null);
  const [moveForEntry, setMoveForEntry] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [templatePreviewBody, setTemplatePreviewBody] = useState<TemplateBody | null>(null);
  const [templatePreviewError, setTemplatePreviewError] = useState(false);
  const [selectedUserTemplateId, setSelectedUserTemplateId] = useState<string | null>(null);
  const previewSeqRef = useRef(0);
  const colorLabelsLib: Record<TopicColor, string> = { mint: t.topicColorMint, blush: t.topicColorBlush, lavender: t.topicColorLavender, horn: t.topicColorHorn, neutral: t.topicColorNeutral };
  const presentColors = TOPIC_COLOR_IDS.filter((c) => c !== "neutral" && liveAll.some((e) => stateHasTopicColor(e.state, c)));
  const colorCount = (c: TopicColor) => liveAll.filter((e) => stateHasTopicColor(e.state, c)).length;
  const dupCount = new Map<string, number>();
  for (const e of liveAll) { const k = foldForSearch(e.name); dupCount.set(k, (dupCount.get(k) ?? 0) + 1); }
  const folderPathOf = (e: (typeof liveAll)[number]) => lib.folders.find((f) => f.id === e.folderId)?.name ?? t.notInFolder;
  const searchComposingRef = useRef(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [focusKey, setFocusKey] = useState<string>(`entry:${lib.activeId}`);
  const pendingMenuKeyRef = useRef<string | null>(null);
  const longFiredAtRef = useRef(-1e9);
  const justLongPressed = () =>
    // eslint-disable-next-line react-hooks/purity -- event timestamp, not render
    performance.now() - longFiredAtRef.current < 900;
  const openRowMenu = (key: string) => {
    setFocusKey(key);
    setMoveForEntry(null);
    setOpenMenuKey((cur) => (cur === key ? null : key));
  };
  const libLongPress = useLongPress(() => {
    const key = pendingMenuKeyRef.current;
    if (!key) return;
    // eslint-disable-next-line react-hooks/purity -- event timestamp, not render
    longFiredAtRef.current = performance.now();
    openRowMenu(key);
  });
  const longPressHandlers = (key: string) => ({
    onPointerDown: (e: React.PointerEvent) => {
      pendingMenuKeyRef.current = key;
      libLongPress.onPointerDown(e);
    },
    onPointerMove: libLongPress.onPointerMove,
    onPointerUp: libLongPress.onPointerUp,
    onPointerCancel: libLongPress.onPointerCancel,
  });
  const rowRefs = useRef<Record<string, HTMLElement | null>>({});
  const editInputRef = useRef<HTMLInputElement | null>(null);
  const mountedRef = useRef(false);

  const fmtDate = (ts: number) =>
    ts > 0 ? new Date(ts).toLocaleDateString(ui === "vi" ? "vi-VN" : "en-US") : "";

  const folders = [...lib.folders].sort((a, b) => {
    const fa = foldForSearch(a.name);
    const fb = foldForSearch(b.name);
    return fa < fb ? -1 : fa > fb ? 1 : a.seq - b.seq;
  });
  const folderIds = new Set(folders.map((f) => f.id));
  const entriesOf = (folderId: string | null) => {
    const list = liveAll.filter((e) => (folderId === null ? !e.folderId || !folderIds.has(e.folderId) : e.folderId === folderId));
    return list.sort((a, b) => libSort === "name"
      ? (foldForSearch(a.name) < foldForSearch(b.name) ? -1 : foldForSearch(a.name) > foldForSearch(b.name) ? 1 : b.updatedAt - a.updatedAt)
      : b.updatedAt - a.updatedAt);
  };
  const rootEntries = entriesOf(null);

  const foldedQuery = foldForSearch(searchQuery.trim());
  const filtering = foldedQuery.length > 0 || colorFilter !== null;
  // Rank: name match (0) before Chủ đề text (1) before Định nghĩa (2); cap at LIBRARY_SEARCH_MAX_RESULTS.
  const searchRanked = !foldedQuery ? [] : liveAll
    .map((e) => ({ e, rank: librarySearchRank(e, foldedQuery) }))
    .filter((x) => x.rank >= 0 && (!colorFilter || stateHasTopicColor(x.e.state, colorFilter)))
    .sort((a, b) => a.rank - b.rank || (libSort === "name"
      ? (foldForSearch(a.e.name) < foldForSearch(b.e.name) ? -1 : foldForSearch(a.e.name) > foldForSearch(b.e.name) ? 1 : b.e.updatedAt - a.e.updatedAt)
      : b.e.updatedAt - a.e.updatedAt));
  const searchTruncated = foldedQuery.length > 0 && searchRanked.length > LIBRARY_SEARCH_MAX_RESULTS;
  const searchVisibleIds = new Set(searchRanked.slice(0, LIBRARY_SEARCH_MAX_RESULTS).map((x) => x.e.id));
  const searchRankById = new Map(searchRanked.map((x) => [x.e.id, x.rank]));
  const filteredEntriesOf = (folderId: string | null) => entriesOf(folderId)
    .filter((e) => (!colorFilter || stateHasTopicColor(e.state, colorFilter))
      && (foldedQuery ? searchVisibleIds.has(e.id) : true))
    .sort((a, b) => (foldedQuery
      ? ((searchRankById.get(a.id) ?? 9) - (searchRankById.get(b.id) ?? 9))
        || searchRanked.findIndex((x) => x.e.id === a.id) - searchRanked.findIndex((x) => x.e.id === b.id)
      : 0));
  const folderHasMatch = (folderId: string | null) => filteredEntriesOf(folderId).length > 0;
  const displayOpen = (key: string) => filtering || expanded.includes(key);
  const clearSearch = (focusInput = true) => {
    setSearchText("");
    setSearchQuery("");
    if (focusInput) searchInputRef.current?.focus();
  };

  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    const el = rowRefs.current[`entry:${lib.activeId}`];
    el?.scrollIntoView({ block: "nearest" });
    el?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (editingEntryId || editingFolderId) {
      editInputRef.current?.focus();
      editInputRef.current?.select();
    }
  }, [editingEntryId, editingFolderId]);

  const setExpandedBoth = (ids: string[]) => {
    setExpanded(ids);
    onExpandedChange(ids);
  };
  const toggleExpand = (key: string) => {
    if (filtering) return;
    setExpandedBoth(expanded.includes(key) ? expanded.filter((k) => k !== key) : [...expanded, key]);
  };

  const visibleRows: { key: string; kind: "folder" | "root" | "entry"; id: string | null }[] = [];
  for (const f of folders) {
    if (filtering && !folderHasMatch(f.id)) continue;
    visibleRows.push({ key: `folder:${f.id}`, kind: "folder", id: f.id });
    if (displayOpen(f.id)) {
      for (const e of filteredEntriesOf(f.id)) visibleRows.push({ key: `entry:${e.id}`, kind: "entry", id: e.id });
    }
  }
  if ((!filtering && rootEntries.length) || (filtering && folderHasMatch(null))) {
    visibleRows.push({ key: ROOT_KEY, kind: "root", id: null });
    if (displayOpen(ROOT_KEY)) {
      for (const e of filteredEntriesOf(null)) visibleRows.push({ key: `entry:${e.id}`, kind: "entry", id: e.id });
    }
  }

  const focusRow = (key: string) => {
    setFocusKey(key);
    rowRefs.current[key]?.focus();
  };

  const openEntry = (id: string) => {
    onSwitch(id);
    if (closeOnSelect) onClose();
  };

  const onTreeKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("input, textarea, select")) return;
    const idx = visibleRows.findIndex((r) => r.key === focusKey);
    const targetMenu = (e.target as HTMLElement).closest("[data-library-menu]");
    if (targetMenu && openMenuKey) {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpenMenuKey(null);
        setMoveForEntry(null);
        focusRow(openMenuKey);
        return;
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const items = [...targetMenu.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]:not(:disabled)')];
        if (items.length) {
          e.preventDefault();
          const idx = items.indexOf(document.activeElement as HTMLButtonElement);
          items[(idx + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
        }
        return;
      }
    }
    if ((e.shiftKey && e.key === "F10") || e.key === "ContextMenu") {
      const row = visibleRows.find((r) => r.key === focusKey);
      if (!row || row.kind === "root") return;
      e.preventDefault();
      openRowMenu(row.key);
      window.setTimeout(() => {
        document
          .querySelector<HTMLButtonElement>(`[data-library-menu="${row.key}"] button[role="menuitem"]:not(:disabled)`)
          ?.focus();
      }, 0);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const next = e.key === "ArrowDown" ? Math.min(idx + 1, visibleRows.length - 1) : Math.max(idx - 1, 0);
      const row = visibleRows[next];
      if (row) focusRow(row.key);
    } else if (e.key === "ArrowRight") {
      const row = visibleRows[idx];
      if (row && (row.kind === "folder" || row.kind === "root")) {
        const key = row.kind === "root" ? ROOT_KEY : row.id!;
        if (!displayOpen(key)) toggleExpand(key);
        else {
          const first = visibleRows[idx + 1];
          if (first?.kind === "entry") focusRow(first.key);
        }
      }
    } else if (e.key === "ArrowLeft") {
      const row = visibleRows[idx];
      if (!row) return;
      if (row.kind === "entry") {
        const entry = lib.entries.find((x) => x.id === row.id);
        focusRow(entry?.folderId ? `folder:${entry.folderId}` : ROOT_KEY);
      } else {
        const key = row.kind === "root" ? ROOT_KEY : row.id!;
        if (expanded.includes(key)) toggleExpand(key);
      }
    } else if (e.key === "Enter" || e.key === " ") {
      const row = visibleRows[idx];
      if (!row) return;
      e.preventDefault();
      if (row.kind === "entry" && row.id) openEntry(row.id);
      else toggleExpand(row.kind === "root" ? ROOT_KEY : row.id!);
    }
  };

  const saveFolderName = () => {
    if (editingFolderId) onRenameFolder(editingFolderId, draftName);
    setEditingFolderId(null);
  };
  const saveEntryName = () => {
    if (editingEntryId) onRename(editingEntryId, draftName);
    setEditingEntryId(null);
  };

  const renderEntry = (entry: (typeof lib.entries)[number], level: number) => {
    const cloud = cloudStatus?.[entry.id];
    const isActive = entry.id === lib.activeId;
    const key = `entry:${entry.id}`;
    const dateText = fmtDate(entry.updatedAt);
    const aria = [
      entry.name,
      presentColors.filter((c) => stateHasTopicColor(entry.state, c)).map((c) => `${t.topicColor}: ${colorLabelsLib[c]}`).join(", ") || null,
      isActive ? t.activeMap : null,
      cloud ? `${cloud.fileName}, ${cloud.dirty ? t.notSavedToCloud : t.savedToCloud}` : null,
      dateText || null,
    ]
      .filter(Boolean)
      .join(", ");
    return (
      <div
        key={entry.id}
        ref={(el) => {
          rowRefs.current[key] = el;
        }}
        role="treeitem"
        aria-selected={isActive}
        aria-current={isActive ? "true" : undefined}
        aria-level={level}
        aria-label={aria}
        tabIndex={focusKey === key ? 0 : -1}
        data-entry-row={entry.id}
        className={`km-outline-item km-libentry${isActive ? " on sel" : ""}`}
        style={{ paddingLeft: 10 + level * 18 }}
        draggable={!editingEntryId}
        onDragStart={(e) => {
          e.dataTransfer.setData("text/plain", entry.id);
          e.dataTransfer.effectAllowed = "move";
        }}
        onFocus={() => setFocusKey(key)}
        {...longPressHandlers(key)}
        onContextMenu={(e) => {
          if (editingEntryId === entry.id) return;
          if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable='true'], button")) return;
          e.preventDefault();
          e.stopPropagation();
          openRowMenu(key);
        }}
        onClick={(e) => {
          if (justLongPressed()) return;
          if (editingEntryId === entry.id) return;
          if ((e.target as HTMLElement).closest("button, input")) return;
          openEntry(entry.id);
        }}
      >
        {editingEntryId === entry.id ? (
          <>
            <input
              ref={editInputRef}
              type="text"
              value={draftName}
              aria-label={t.rename}
              style={{ flex: 1, minWidth: 0 }}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") saveEntryName();
                if (e.key === "Escape") setEditingEntryId(null);
              }}
            />
            <button type="button" onClick={(ev) => { ev.stopPropagation(); saveEntryName(); }}>
              {t.saveName}
            </button>
          </>
        ) : (
          <>
            <span className="km-libentrymain">
              <span className="km-libentryname" title={entry.name}>
                {filtering
                  ? (() => {
                      const intervals = highlightIntervals(entry.name, foldedQuery);
                      if (!intervals.length) return entry.name;
                      const out: React.ReactNode[] = [];
                      let pos = 0;
                      intervals.forEach(([a, b], i) => {
                        if (a > pos) out.push(entry.name.slice(pos, a));
                        out.push(<mark key={i}>{entry.name.slice(a, b)}</mark>);
                        pos = b;
                      });
                      if (pos < entry.name.length) out.push(entry.name.slice(pos));
                      return out;
                    })()
                  : entry.name}
              </span>
              {isActive ? <span className="km-lb km-libactive" data-lib-active="true">{t.activeMap}</span> : null}
              {cloud ? (
                <span className="km-lb km-libcloud" title={cloud.fileName}>
                  {cloud.fileName} · {cloud.dirty ? t.notSavedToCloud : t.savedToCloud}
                </span>
              ) : null}
              {dupCount.get(foldForSearch(entry.name)) && (dupCount.get(foldForSearch(entry.name)) ?? 0) > 1 ? (
                <span className="km-lb km-libduppath" data-lib-duppath="true" title={folderPathOf(entry)}>{folderPathOf(entry)}</span>
              ) : null}
            </span>
            {dateText ? <span className="km-lb km-libdate">{dateText}</span> : null}
            <span className="km-popwrap">
              <button
                type="button" className="km-libmore"
                aria-label={t.moreActions}
                title={t.moreActions}
                aria-expanded={openMenuKey === key}
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenuKey(openMenuKey === key ? null : key);
                  setMoveForEntry(null);
                }}
              >
                <span aria-hidden="true">{"⋯"}</span>
              </button>
              {openMenuKey === key ? (
                <>
                  <button
                    className="km-popscrim"
                    aria-label={t.moreActions}
                    onClick={() => {
                      setOpenMenuKey(null);
                      setMoveForEntry(null);
                    }}
                  />
                    <div className="km-pop km-libpop" data-library-menu={key}>
                    <div className="km-menucol" role="menu">
                      <button
                        role="menuitem"
                        onClick={() => {
                          setEditingEntryId(entry.id);
                          setDraftName(entry.name);
                          setOpenMenuKey(null);
                        }}
                      >
                        {t.rename}
                      </button>
                      <button
                        role="menuitem"
                        aria-expanded={moveForEntry === entry.id}
                        onClick={() => setMoveForEntry(moveForEntry === entry.id ? null : entry.id)}
                      >
                        {t.moveToFolder}
                      </button>
                      {moveForEntry === entry.id ? (
                        <>
                          <button
                            role="menuitem"
                            aria-current={!entry.folderId || !folderIds.has(entry.folderId) ? "true" : undefined}
                            onClick={() => {
                              onMoveEntry(entry.id, null);
                              setOpenMenuKey(null);
                              setMoveForEntry(null);
                            }}
                          >
                            {!entry.folderId || !folderIds.has(entry.folderId) ? "✓ " : ""}{t.notInFolder}
                          </button>
                          {folders.map((f) => (
                            <button
                              key={f.id}
                              role="menuitem"
                              aria-current={entry.folderId === f.id ? "true" : undefined}
                              onClick={() => {
                                onMoveEntry(entry.id, f.id);
                                setOpenMenuKey(null);
                                setMoveForEntry(null);
                              }}
                            >
                              {entry.folderId === f.id ? "✓ " : ""}{f.name}
                            </button>
                          ))}
                        </>
                      ) : null}
                      <span className="km-sep km-seph" aria-hidden="true" />
                      <button
                        role="menuitem"
                        className="km-danger"
                        onClick={() => {
                          setOpenMenuKey(null);
                          onDelete(entry.id);
                        }}
                      >
                        {t.deleteMap}
                      </button>
                    </div>
                  </div>
                </>
              ) : null}
            </span>
          </>
        )}
      </div>
    );
  };

  const renderFolderRow = (folder: LibraryFolder | null) => {
    const key = folder ? folder.id : ROOT_KEY;
    const rowKey = folder ? `folder:${folder.id}` : ROOT_KEY;
    const entries = filtering ? filteredEntriesOf(folder?.id ?? null) : entriesOf(folder?.id ?? null);
    const isOpen = displayOpen(key);
    const name = folder ? folder.name : t.notInFolder;
    const editing = folder !== null && editingFolderId === folder.id;
    return (
      <div
        key={rowKey}
        ref={(el) => {
          rowRefs.current[rowKey] = el;
        }}
        role="treeitem"
        aria-selected={false}
        aria-expanded={isOpen}
        aria-level={1}
        aria-label={`${name}, ${t.folder}, ${entries.length}`}
        tabIndex={focusKey === rowKey ? 0 : -1}
        className={`km-outline-item km-libfolder${dragOverKey === rowKey ? " km-drop" : ""}`}
        style={{ cursor: "pointer" }}
        onFocus={() => setFocusKey(rowKey)}
        {...(folder ? longPressHandlers(rowKey) : {})}
        onContextMenu={(e) => {
          if (!folder || editing) return;
          if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable='true'], button")) return;
          e.preventDefault();
          e.stopPropagation();
          openRowMenu(rowKey);
        }}
        onClick={(e) => {
          if (justLongPressed()) return;
          if (editing) return;
          if ((e.target as HTMLElement).closest("button, input")) return;
          if (!editing) toggleExpand(key);
        }}
        onDoubleClick={(e) => {
          if (!folder || editing) return;
          if ((e.target as HTMLElement).closest("button, input")) return;
          setEditingFolderId(folder.id);
          setDraftName(folder.name);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = "move";
          setDragOverKey(rowKey);
        }}
        onDragLeave={() => setDragOverKey((k) => (k === rowKey ? null : k))}
        onDrop={(e) => {
          e.preventDefault();
          setDragOverKey(null);
          const entryId = e.dataTransfer.getData("text/plain");
          if (entryId) onMoveEntry(entryId, folder?.id ?? null);
        }}
      >
        <span className="km-libchev" aria-hidden="true">
          {isOpen ? "▾" : "▸"}
        </span>
        {editing && folder ? (
          <>
            <input
              ref={editInputRef}
              type="text"
              value={draftName}
              aria-label={t.rename}
              style={{ flex: 1, minWidth: 0 }}
              onClick={(e) => e.stopPropagation()}
              onChange={(e) => setDraftName(e.target.value)}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") saveFolderName();
                if (e.key === "Escape") setEditingFolderId(null);
              }}
            />
            <button type="button" onClick={(ev) => { ev.stopPropagation(); saveFolderName(); }}>
              {t.saveName}
            </button>
          </>
        ) : (
          <>
            <span className="km-libfoldername">{name}</span>
            <span className="km-lb km-libcount">{entries.length}</span>
            {folder ? (
              <span className="km-popwrap">
                <button
                  type="button" className="km-libmore"
                  aria-label={t.moreActions}
                  title={t.moreActions}
                  aria-expanded={openMenuKey === rowKey}
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpenMenuKey(openMenuKey === rowKey ? null : rowKey);
                  }}
                >
                  <span aria-hidden="true">{"⋯"}</span>
                </button>
                {openMenuKey === rowKey ? (
                  <>
                    <button
                      className="km-popscrim"
                      aria-label={t.moreActions}
                      onClick={() => setOpenMenuKey(null)}
                    />
                  <div className="km-pop km-libpop" data-library-menu={rowKey}>
                      <div className="km-menucol" role="menu">
                        <button
                          role="menuitem"
                          onClick={() => {
                            setEditingFolderId(folder.id);
                            setDraftName(folder.name);
                            setOpenMenuKey(null);
                          }}
                        >
                          {t.rename}
                        </button>
                        <button
                          role="menuitem"
                          className="km-danger"
                          onClick={() => {
                            setOpenMenuKey(null);
                            if (window.confirm(t.deleteFolderConfirm.replace("{n}", String(entriesOf(folder.id).length)))) onDeleteFolder(folder.id);
                          }}
                        >
                          {t.deleteFolder}
                        </button>
                      </div>
                    </div>
                  </>
              ) : null}
            </span>
            ) : null}
          </>
        )}
      </div>
    );
  };

  const atFolderCap = lib.folders.length >= MAX_LIBRARY_FOLDERS;

  return (
    <aside className="km-libdrawer" aria-label={t.library}>
      <div className="km-libdrawerhead">
        <span className="km-lb">
          {liveAll.length} {t.library}
        </span>
        <span className="km-libdrawerheadbtns">
        <button
          type="button"
          className="km-libtrashtoggle"
          data-trash-toggle="true"
          aria-label={`${t.trash}${trashedAll.length ? ` (${trashedAll.length})` : ""}`}
          title={t.trash}
          aria-expanded={showTrash}
          style={{ opacity: trashedAll.length ? undefined : 0.65 }}
          onClick={() => setShowTrash((v) => !v)}
        >
          <HeaderIcon id="trash" size={20} />
          {trashedAll.length ? (
            <span data-trash-badge="true" className="km-libtrashbadge">({trashedAll.length})</span>
          ) : null}
        </button>
        <button
          type="button"
          className="km-railclose"
          aria-label={t.closePanel}
          title={t.closePanel}
          onClick={onClose}
        >
          <span aria-hidden="true">{"×"}</span>
        </button>
        </span>
      </div>
      <div data-trash-section="true">
        {showTrash ? (
          trashedAll.length ? (
            <>
              <p>{t.trashHint}</p>
              <p>{t.trashExpiryNote}</p>
              {expiringCount > 0 ? (
                confirmRestoreExpiring ? (
                  <div data-trash-restore-expiring-confirm="true" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                    <p>{t.restoreExpiringAllConfirm.replace("{n}", String(expiringCount))}</p>
                    <button type="button" ref={keepRestoreRef} data-trash-restore-expiring-keep="true" style={{ minHeight: 48 }} onClick={() => setConfirmRestoreExpiring(false)}>{t.keepMap}</button>
                    <button type="button" data-trash-restore-expiring="true" style={{ minHeight: 48 }} onClick={() => { setConfirmRestoreExpiring(false); setConfirmPurgeId(null); onRestoreExpiringAll?.(); }}>{t.restoreExpiringAllAction}</button>
                  </div>
                ) : (
                  <button type="button" data-trash-restore-expiring="true" style={{ minHeight: 48 }} onClick={() => { setConfirmRestoreExpiring(true); setConfirmPurgeAll(false); setConfirmPurgeId(null); }}>{t.restoreExpiringAll}</button>
                )
              ) : null}
              {confirmPurgeAll ? (
                <div data-trash-purge-all-confirm="true" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <p>{t.purgeTrashAllConfirm.replace("{n}", String(trashedAll.length))}</p>
                  <button type="button" ref={keepAllRef} data-trash-purge-all-keep="true" style={{ minHeight: 48 }} onClick={() => setConfirmPurgeAll(false)}>{t.keepMap}</button>
                  <button type="button" data-trash-purge-all="true" style={{ minHeight: 48, color: "var(--danger)" }} onClick={() => { setConfirmPurgeAll(false); setConfirmPurgeId(null); onPurgeAll?.(); }}><span className="km-lib-trashicon" aria-hidden="true"><HeaderIcon id="trash" size={16} /></span>{t.purgeTrashAllAction}</button>
                </div>
              ) : (
                <button type="button" data-trash-purge-all="true" style={{ minHeight: 48 }} onClick={() => { setConfirmPurgeAll(true); setConfirmPurgeId(null); }}>{t.purgeTrashAll}</button>
              )}
              {[...trashedAll].sort((a, b) => (a.trashedAt ?? 0) - (b.trashedAt ?? 0)).map((e) => {
                const daysLeft = Math.max(
                  0,
                  Math.min(30, Math.ceil(((e.trashedAt ?? 0) + TRASH_RETENTION_MS - now) / 86400000)),
                );
                return (
                  <div key={e.id} data-trashed-entry={e.id}>
                    <span>
                      {e.name} — {t.trashRestoreUntil.replace("{date}", fmtDate(e.trashedAt ?? 0)).replace("{expiry}", fmtDate((e.trashedAt ?? 0) + TRASH_RETENTION_MS))} ·{" "}
                      {t.trashDaysLeft.replace("{n}", String(daysLeft))}
                      {daysLeft <= 7 ? (
                        <span data-trash-expiring-soon="true" style={{ marginLeft: 8, color: "var(--danger)", fontWeight: 700 }}>
                          ⚠ {t.trashExpiringSoon}
                        </span>
                      ) : null}
                    </span>
                    <div style={{ display: "flex", flexDirection: "column" }}><button type="button" data-trash-restore="true" style={{ minHeight: 48 }} onClick={() => { setConfirmPurgeId(null); onRestore?.(e.id); }}>{t.restoreMap}</button><div style={{ borderTop: "1px solid var(--line)", marginTop: 24, paddingTop: 8 }}>{confirmPurgeId === e.id ? (<div data-trash-purge-confirm="true" style={{ display: "flex", flexDirection: "column", gap: 16 }}><p>{t.deleteForeverConfirm.replace("{name}", e.name)}</p><button type="button" ref={keepRef} data-trash-keep="true" style={{ minHeight: 48 }} onClick={() => setConfirmPurgeId(null)}>{t.keepMap}</button><button type="button" data-trash-purge="true" style={{ minHeight: 48, color: "var(--danger)" }} onClick={() => { setConfirmPurgeId(null); onPurge?.(e.id); }}><span className="km-lib-trashicon" aria-hidden="true"><HeaderIcon id="trash" size={16} /></span>{t.deleteForever}</button></div>) : (<button type="button" data-trash-purge="true" style={{ minHeight: 48, color: "var(--danger)" }} onClick={() => setConfirmPurgeId(e.id)}><span className="km-lib-trashicon" aria-hidden="true"><HeaderIcon id="trash" size={16} /></span>{t.deleteForever}</button>)}<p>{t.trashNoRush}</p></div></div>
                  </div>
                );
              })}
            </>
          ) : (
            <p>{t.trashEmpty}</p>
          )
        ) : null}
      </div>
      <div className="km-libsearch">
        <input
          ref={searchInputRef}
          type="text"
          value={searchText}
          placeholder={t.libSearchPlaceholder}
          aria-label={t.libSearchLabel}
          onChange={(e) => {
            setSearchText(e.target.value);
            if (!searchComposingRef.current) setSearchQuery(e.target.value);
          }}
          onCompositionStart={() => {
            searchComposingRef.current = true;
          }}
          onCompositionEnd={(e) => {
            searchComposingRef.current = false;
            setSearchText(e.currentTarget.value);
            setSearchQuery(e.currentTarget.value);
          }}
          onKeyDown={(e) => {
            if (searchComposingRef.current || (e.nativeEvent as KeyboardEvent).isComposing) return;
            if (e.key === "Escape") {
              if (searchText.trim() || searchQuery.trim()) {
                e.preventDefault();
                e.nativeEvent.stopImmediatePropagation();
                clearSearch();
              }
              return;
            }
            if (e.key === "Enter") {
              const first = visibleRows.find((r) => r.kind === "entry");
              if (!first?.id) return;
              e.preventDefault();
              e.stopPropagation();
              openEntry(first.id);
            }
          }}
        />
        {searchText ? (
          <button type="button" aria-label={t.clearSearch} title={t.clearSearch} onClick={() => clearSearch()}>
            <span aria-hidden="true">{"×"}</span>
          </button>
        ) : null}
      </div>
      <div className="km-libsort" role="group" aria-label={t.libSortLabel}>
        <button type="button" aria-pressed={libSort === "recent"} onClick={() => setLibSort("recent")}>{t.libSortRecent}</button>
        <button type="button" aria-pressed={libSort === "name"} onClick={() => setLibSort("name")}>{t.libSortName}</button>
      </div>
      {presentColors.length ? (<div role="group" aria-label={t.colorFilter}><button type="button" aria-pressed={colorFilter === null} onClick={() => setColorFilter(null)}>{t.topicColorAll}</button>{presentColors.map((c) => (<button key={c} type="button" aria-pressed={colorFilter === c} onClick={() => setColorFilter(colorFilter === c ? null : c)}><span aria-hidden="true" className="km-topiccolor-dot" data-topic-color={c} /> {colorLabelsLib[c]} ({colorCount(c)})</button>))}</div>) : null}
      <div className="km-libdrawerbtns">
        <button
          type="button"
          className="km-lib-newmap"
          onClick={() => {
            if (filtering) clearSearch(false);
            onCreate();
            if (closeOnSelect) onClose();
          }}
        >
          {t.newMap}
        </button>
        {onCreateFromTemplate ? (
          <button type="button" aria-expanded={showTemplates} onClick={() => setShowTemplates(!showTemplates)}>
            {t.fromTemplate}
          </button>
        ) : null}
        <button
          type="button"
          disabled={atFolderCap}
          title={atFolderCap ? t.folderLimit : undefined}
          onClick={() => {
            if (filtering) clearSearch(false);
            const id = onCreateFolder();
            if (id) {
              setEditingFolderId(id);
              setDraftName(t.newFolder);
              if (!expanded.includes(id)) setExpandedBoth([...expanded, id]);
            }
          }}
        >
          {t.addFolder}
        </button>
        {cloudSupported ? (
          <button type="button" onClick={onOpenFromCloud}>
            {t.openFromCloud}
          </button>
        ) : null}
      </div>
      {showTemplates && onCreateFromTemplate ? (
        <div role="group" aria-label={t.starterMaps}>
          <span className="km-lb">{t.starterMaps}</span>
          <span className="km-lb">{t.myTemplates}</span>
          <span className="km-lb">{t.myTemplatesDeviceOnly}</span>
          {userTemplates.length === 0 ? (
            <>
              <p>{t.myTemplatesEmpty}</p>
              {onSaveCurrentAsTemplate ? (
                <button type="button" data-save-template="true" style={{ minHeight: 48 }} onClick={() => onSaveCurrentAsTemplate()}>{t.saveAsTemplate}</button>
              ) : null}
            </>
          ) : (
            userTemplates.map((tpl) => {
              const firstText = tpl.nodes[0]?.text[ui] || tpl.nodes[0]?.text.vi || tpl.nodes[0]?.text.en || tpl.name;
              return (
                <span key={tpl.id} style={{ display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
                  <button type="button" aria-pressed={selectedUserTemplateId === tpl.id} onClick={() => setSelectedUserTemplateId(selectedUserTemplateId === tpl.id ? null : tpl.id)}>
                    {tpl.name} ({tpl.nodes.length}){firstText && firstText !== tpl.name ? ` — ${firstText}` : ""}
                  </button>
                  {selectedUserTemplateId === tpl.id ? (
                    <span data-user-template-preview="true" style={{ display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
                      <TreePreview testId="user-template" lines={tpl.nodes.slice(0, 20).map((n) => ({ text: n.text[ui] || n.text.vi || n.text.en || "", depth: Math.max(0, n.level - 1) }))} moreLabel={tpl.nodes.length > 20 ? t.previewMoreTopics.replace("{n}", String(tpl.nodes.length - 20)) : undefined} />
                      <button type="button" data-user-template-use="true" style={{ minHeight: 48 }} disabled={!onCreateFromUserTemplate} onClick={() => { onCreateFromUserTemplate?.(tpl.id); setSelectedUserTemplateId(null); if (closeOnSelect) onClose(); }}>{t.useTemplate}</button>
                    </span>
                  ) : null}
                </span>
              );
            })
          )}
          {TEMPLATE_INDEX.map((tmpl) => (
            <button
              key={tmpl.id}
              type="button"
              aria-pressed={selectedTemplateId === tmpl.id}
              onClick={() => {
                const seq = ++previewSeqRef.current;
                setSelectedTemplateId(tmpl.id);
                setTemplatePreviewBody(null);
                setTemplatePreviewError(false);
                void loadTemplateBody(tmpl.id)
                  .then((body) => { if (previewSeqRef.current === seq) setTemplatePreviewBody(body); })
                  .catch(() => { if (previewSeqRef.current === seq) { setTemplatePreviewBody(null); setTemplatePreviewError(true); } });
              }}
            >
              {tmpl.name[ui]} ({t.templateNodes.replace("{n}", String(tmpl.nodeCount))})
            </button>
          ))}
          {selectedTemplateId ? (
            <div data-template-preview-confirm="true" style={{ display: "flex", flexDirection: "column", gap: "var(--space-sm)" }}>
              {templatePreviewBody ? (
                (() => {
                  const { lines, total } = flattenTemplatePreview(templatePreviewBody.root, ui);
                  return (
                    <TreePreview
                      testId="template"
                      lines={lines}
                      moreLabel={total > lines.length ? t.previewMoreTopics.replace("{n}", String(total - lines.length)) : undefined}
                    />
                  );
                })()
              ) : templatePreviewError ? (
                <>
                  <p>{t.templatePreviewError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      const seq = ++previewSeqRef.current;
                      setTemplatePreviewError(false);
                      void loadTemplateBody(selectedTemplateId)
                        .then((body) => { if (previewSeqRef.current === seq) setTemplatePreviewBody(body); })
                        .catch(() => { if (previewSeqRef.current === seq) { setTemplatePreviewBody(null); setTemplatePreviewError(true); } });
                    }}
                  >
                    {t.templateRetry}
                  </button>
                </>
              ) : (
                <p>{t.templatePreviewLoading}</p>
              )}
              <button
                type="button"
                data-template-use="true"
                disabled={!templatePreviewBody}
                title={!templatePreviewBody ? (templatePreviewError ? t.templatePreviewError : t.templatePreviewLoading) : undefined}
                onClick={() => {
                  onCreateFromTemplate(selectedTemplateId);
                  setSelectedTemplateId(null);
                  setTemplatePreviewBody(null);
                  setTemplatePreviewError(false);
                  if (closeOnSelect) onClose();
                }}
              >
                {t.useTemplate}
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
      {searchTruncated ? (
        <p className="km-libempty" role="status" data-lib-search-truncated="true">{t.libSearchTruncated}</p>
      ) : null}
      {filtering && !visibleRows.some((r) => r.kind === "entry") ? (
        <p className="km-libempty">{t.noMapsFound}</p>
      ) : (
        <div className="km-libtree" role="tree" aria-label={t.library} onKeyDown={onTreeKeyDown}>
          {folders.map((f) => {
            if (filtering && !folderHasMatch(f.id)) return null;
            return (
              <div key={f.id} role="group" aria-label={f.name}>
                {renderFolderRow(f)}
                {displayOpen(f.id)
                  ? filteredEntriesOf(f.id).map((e) => renderEntry(e, 2))
                  : entriesOf(f.id).length ? (
                      <div className="km-libclosedpreview" aria-hidden="true" style={{ opacity: 0.45, paddingLeft: 28 }}>
                        {entriesOf(f.id).slice(0, 2).map((e) => (
                          <div key={e.id} data-lib-closed-entry={e.id}>{e.name}</div>
                        ))}
                        {entriesOf(f.id).length > 2 ? <div>+{entriesOf(f.id).length - 2}</div> : null}
                      </div>
                    ) : null}
              </div>
            );
          })}
          {(!filtering && rootEntries.length) || (filtering && folderHasMatch(null)) ? (
            <div role="group" aria-label={t.notInFolder}>
              {renderFolderRow(null)}
              {displayOpen(ROOT_KEY)
                ? filteredEntriesOf(null).map((e) => renderEntry(e, 2))
                : rootEntries.length ? (
                    <div className="km-libclosedpreview" aria-hidden="true" style={{ opacity: 0.45, paddingLeft: 28 }}>
                      {entriesOf(null).slice(0, 2).map((e) => (
                        <div key={e.id} data-lib-closed-entry={e.id}>{e.name}</div>
                      ))}
                      {entriesOf(null).length > 2 ? <div>+{entriesOf(null).length - 2}</div> : null}
                    </div>
                  ) : null}
            </div>
          ) : null}
        </div>
      )}
    </aside>
  );
}
