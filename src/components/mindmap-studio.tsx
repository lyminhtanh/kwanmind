"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  NODE_H,
  NODE_W,
  activeEntry,
  addCrossLink,
  addLibraryEntry,
  addSibling,
  addTopic,
  autoLayout,
  blankState,
  childrenOf,
  cloneState,
  descendantsOf,
  flattenOutline,
  getTopic,
  libraryFromMap,
  moveTopic,
  parseMindmap,
  progressOf,
  removeLibraryEntry,
  removeTopics,
  renameLibraryEntry,
  sampleLibrary,
  sampleState,
  serializeMindmap,
  setActiveLibraryEntry,
  setCollapsed,
  setDefinition,
  setDone,
  setLevel,
  setPosition,
  setText,
  visibleTopics,
  withActiveState,
  type LibraryState,
  type MapState,
  type Topic,
} from "@/lib/mindmap";

type UiLang = "vi" | "en";
type ThemeMode = "auto" | "light" | "dark" | "contrast";
type StageStyle = "mono" | "sky" | "warm" | "night";

const STR = {
  vi: {
    h1: "Vẽ ý nghĩ, nhẹ như mây",
    sub: "Kwanmind là sơ đồ tư duy dễ thương: chức năng gọn như SimpleMind, giao diện yên tĩnh như một ứng dụng đọc.",
    child: "＋ Chủ đề con", sibling: "＋ Cùng cấp", checkbox: "☑ Checkbox",
    collapse: "Thu gọn / Mở", multi: "▣ Chọn nhiều", crosslink: "↔ Cross-link", del: "Xóa",
    map: "Bản đồ", outline: "Dàn ý", onlyUnfinished: "Chỉ việc chưa xong",
    outlineHint: "Tick checkbox để cập nhật bản đồ.",
    hintAuto: "Auto layout: kéo thả lên chủ đề khác để đổi cha. Nhấn đúp vùng trống để thêm chủ đề con. Xem bảng phím tắt bên dưới.",
    hintFree: "Free-form: kéo chủ đề đi bất kỳ đâu, thả lên chủ đề khác để đổi cha. Nhấn đúp vùng trống để thêm chủ đề con.",
    hintLink: "Nhấp vào chủ đề cần nối cross-link.",
    editHint: "Esc hoặc ⌘/Ctrl+Enter để xong · Shift+Tab tách chủ đề",
    undone: "Hoàn tác", redone: "Làm lại",
    imp: "Nhập từ ô", exp: "Xuất ra ô", cp: "Sao chép", reset: "Về bản mẫu", orFile: "hoặc chọn file",
    fit: "Vừa khung", rootBtn: "⌖ Gốc",
    short: "Gọn", details: "Chi tiết", full: "Đầy đủ",
    level: "Mức", definition: "Định nghĩa", outlineAside: "Dàn ý (bấm để tới chủ đề)",
    themeAuto: "Tự động", themeLight: "Sáng", themeDark: "Tối", themeContrast: "Tương phản",
    emptyOutline: "Không còn việc chưa xong.",
    library: "Thư viện", newMap: "＋ Bản đồ mới", rename: "Đổi tên", saveName: "Lưu",
    openMap: "Mở", activeMap: "Đang mở", deleteMap: "Xóa",
    deleteMapConfirm: "Xóa bản đồ này? Hành động này không hoàn lại.",
  },
  en: {
    h1: "Mind maps, soft and simple",
    sub: "Kwanmind is a cute mind map: as straightforward as SimpleMind, as quiet as a reading app.",
    child: "＋ Child", sibling: "＋ Sibling", checkbox: "☑ Checkbox",
    collapse: "Collapse / Expand", multi: "▣ Multi-select", crosslink: "↔ Cross-link", del: "Delete",
    map: "Map", outline: "Outline", onlyUnfinished: "Only unfinished",
    outlineHint: "Tick a checkbox to update the map.",
    hintAuto: "Auto layout: drop on another topic to change its parent. Double-click empty space to add a child topic. See the shortcuts table below.",
    hintFree: "Free-form: drag topics anywhere, drop on another topic to change its parent. Double-click empty space to add a child topic.",
    hintLink: "Tap the topic to cross-link to.",
    editHint: "Esc or ⌘/Ctrl+Enter to finish · Shift+Tab splits the topic",
    undone: "Undo", redone: "Redo",
    imp: "Import", exp: "Export", cp: "Copy", reset: "Reset sample", orFile: "or choose a file",
    fit: "Fit", rootBtn: "⌖ Root",
    short: "Short", details: "Details", full: "Full",
    level: "Level", definition: "Definition", outlineAside: "Outline (tap to jump)",
    themeAuto: "Auto", themeLight: "Light", themeDark: "Dark", themeContrast: "Contrast",
    emptyOutline: "No unfinished work left.",
    library: "Library", newMap: "＋ New map", rename: "Rename", saveName: "Save",
    openMap: "Open", activeMap: "Open now", deleteMap: "Delete",
    deleteMapConfirm: "Delete this map? This cannot be undone.",
  },
} as const;

const STORAGE_KEY_V1 = "kwanmind.map.v1";
const STORAGE_KEY = "kwanmind.maps.v2";
const THEME_KEY = "kwanmind.theme";

function subscribeStored(): () => void {
  return () => undefined;
}

function getNullSnapshot(): null {
  return null;
}

let storedLibCache: { key: string; value: LibraryState | null } | undefined;

function validMapState(value: unknown): value is MapState {
  const parsed = value as MapState;
  return (
    !!parsed &&
    Array.isArray(parsed.nodes) &&
    parsed.nodes.length > 0 &&
    Array.isArray(parsed.langs) &&
    parsed.langs.length > 0
  );
}

// Library storage: v2 holds every map; a lone v1 map migrates in memory
// and is replaced by v2 on the first save.
function readStoredLibrary(): LibraryState | null {
  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY);
    const rawV1 = window.localStorage.getItem(STORAGE_KEY_V1);
    const key = `${rawV2 ?? ""}|${rawV1 ?? ""}`;
    if (storedLibCache && storedLibCache.key === key) return storedLibCache.value;
    let value: LibraryState | null = null;
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as LibraryState;
      if (
        parsed &&
        Array.isArray(parsed.entries) &&
        parsed.entries.length > 0 &&
        parsed.entries.every((e) => e && typeof e.id === "string" && validMapState(e.state))
      ) {
        value = parsed.entries.some((e) => e.id === parsed.activeId)
          ? parsed
          : { ...parsed, activeId: parsed.entries[0].id };
      }
    }
    if (!value && rawV1) {
      const parsedMap = JSON.parse(rawV1) as MapState;
      if (validMapState(parsedMap)) value = libraryFromMap("migrated-v1", 0, parsedMap);
    }
    storedLibCache = { key, value };
    return value;
  } catch {
    return null;
  }
}

function readStoredTheme(): ThemeMode | null {
  try {
    return window.localStorage.getItem(THEME_KEY) as ThemeMode | null;
  } catch {
    return null;
  }
}

function Unicorn({ className = "" }: { className?: string }) {
  return (
    <svg className={`km-uni ${className}`} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 1.5l2.6 6h-5.2z" fill="#ffd98a" />
      <path d="M6.5 12c-3.5 3-3 9 0 12 .6-3.5 1.6-6 3.4-8z" fill="#c4b5fd" />
      <circle cx="16" cy="19" r="11" fill="#8fe3cf" />
      <circle cx="12.3" cy="18.5" r="1.5" fill="#0b0b0b" />
      <circle cx="19.7" cy="18.5" r="1.5" fill="#0b0b0b" />
      <ellipse cx="9.6" cy="22.4" rx="2.2" ry="1.5" fill="#ffb3c7" />
      <ellipse cx="22.4" cy="22.4" rx="2.2" ry="1.5" fill="#ffb3c7" />
      <path d="M14.2 23.2q1.8 1.8 3.6 0" stroke="#0b0b0b" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

interface DragState {
  ids: number[];
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  moved: boolean;
}

export function MindmapStudio() {
  const storedLib = useSyncExternalStore(subscribeStored, readStoredLibrary, getNullSnapshot);
  const [libEdited, setLibEdited] = useState<LibraryState | null>(null);
  const sampleLib = useMemo(() => sampleLibrary("sample", 0), []);
  const lib = libEdited ?? storedLib ?? sampleLib;
  const active = activeEntry(lib);
  const [edited, setEdited] = useState<MapState | null>(null);
  const map = edited ?? active.state;
  const [ui, setUi] = useState<UiLang>("vi");
  const [curSel, setCurSel] = useState<string | null>(null);
  const curLang = curSel && map.langs.includes(curSel) ? curSel : map.langs[0];
  const setCurLang = (lang: string) => setCurSel(lang);
  const [sel, setSel] = useState(1);
  const [multi, setMulti] = useState<number[]>([1]);
  const [mode, setMode] = useState<"auto" | "free">("auto");
  const [stageStyle, setStageStyle] = useState<StageStyle>("mono");
  const [view, setView] = useState<"map" | "outline">("map");
  const [maxLevel, setMaxLevel] = useState(3);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [editing, setEditing] = useState<number | null>(null);
  const [editText, setEditText] = useState("");
  const [linkFrom, setLinkFrom] = useState<number | null>(null);
  const [onlyUnfinished, setOnlyUnfinished] = useState(false);
  const [ioOpen, setIoOpen] = useState(false);
  const [libOpen, setLibOpen] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [ioText, setIoText] = useState("");
  const [ioMsg, setIoMsg] = useState("");
  const [ioErr, setIoErr] = useState(false);
  const storedTheme = useSyncExternalStore(subscribeStored, readStoredTheme, getNullSnapshot);
  const [themeOverride, setThemeOverride] = useState<ThemeMode | null>(null);
  const theme = themeOverride ?? storedTheme ?? "auto";
  const setTheme = (value: ThemeMode) => setThemeOverride(value);
  const [undoStack, setUndoStack] = useState<MapState[]>([]);
  const [redoStack, setRedoStack] = useState<MapState[]>([]);
  const [drag, setDrag] = useState<DragState | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef(map);
  const dragRef = useRef<DragState | null>(null);
  const defSnapDone = useRef(false);
  const finishingRef = useRef(false);

  const t = STR[ui];
  const displayMap = mode === "auto" ? autoLayout(map, maxLevel) : map;
  const visible = visibleTopics(displayMap, maxLevel);
  const visibleIds = new Set(visible.map((n) => n.id));

  // Keep refs fresh for window drag listeners installed on pointerdown.
  useEffect(() => {
    mapRef.current = map;
  }, [map]);

  // Persist edits only. The untouched stored/sample copy is already the
  // starting point (useSyncExternalStore above), so never write it back.
  useEffect(() => {
    if (edited === null && libEdited === null) return;
    try {
      const toSave = edited !== null ? withActiveState(lib, edited, Date.now()) : lib;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      localStorage.removeItem(STORAGE_KEY_V1);
    } catch {
      // Storage full or blocked: the maps live on in memory.
    }
  }, [edited, libEdited, lib]);

  // Offline shell, production builds only (dev keeps HMR uncached).
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "auto") root.removeAttribute("data-theme");
    else root.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Theme choice is a nicety, not data.
    }
  }, [theme]);

  const pushUndo = (base: MapState) => {
    setUndoStack((s) => [...s.slice(-59), cloneState(base)]);
    setRedoStack([]);
  };

  const commit = (next: MapState) => {
    pushUndo(map);
    setEdited(next);
  };

  const commitFrom = (base: MapState, next: MapState) => {
    pushUndo(base);
    setEdited(next);
  };

  const undo = () => {
    const prev = undoStack[undoStack.length - 1];
    if (!prev) return;
    setRedoStack((s) => [...s, cloneState(map)]);
    setUndoStack((s) => s.slice(0, -1));
    setEdited(prev);
    setEditing(null);
  };

  const redo = () => {
    const next = redoStack[redoStack.length - 1];
    if (!next) return;
    setUndoStack((s) => [...s, cloneState(map)]);
    setRedoStack((s) => s.slice(0, -1));
    setEdited(next);
    setEditing(null);
  };

  const textOf = (n: Topic | undefined, lang = curLang): string => {
    if (!n) return "";
    return n.text[lang] ?? Object.values(n.text)[0] ?? "";
  };

  const pick = (id: number) => {
    setSel(id);
    setMulti([id]);
  };

  const addChildAndEdit = (parentId: number, at?: { x: number; y: number }) => {
    const result = addTopic(map, parentId, curLang);
    if (result.id < 0) return;
    let next = result.state;
    if (at && mode === "free") next = setPosition(next, result.id, at.x - NODE_W / 2, at.y - NODE_H / 2);
    commit(next);
    setSel(result.id);
    setMulti([result.id]);
    setEditing(result.id);
    setEditText("");
  };

  const addSiblingAndEdit = (id: number) => {
    const result = addSibling(map, id, curLang);
    if (result.id < 0) return;
    commit(result.state);
    setSel(result.id);
    setMulti([result.id]);
    setEditing(result.id);
    setEditText("");
  };

  const deleteSelected = () => {
    const ids = multi.filter((id) => id !== 1);
    if (!ids.length) return;
    const firstParent = getTopic(map, ids[0])?.parent ?? 1;
    commit(removeTopics(map, ids));
    const nextSel = ids.includes(firstParent) ? 1 : firstParent;
    setSel(nextSel);
    setMulti([nextSel]);
    setLinkFrom(null);
  };

  // --- Library (Thư viện): switch, create, rename, delete maps ---

  const newMapId = () =>
    globalThis.crypto?.randomUUID?.() ?? `map-${Date.now()}`;

  const resetToRoot = () => {
    setEdited(null);
    setUndoStack([]);
    setRedoStack([]);
    setEditing(null);
    setLinkFrom(null);
    pick(1);
  };

  const switchToMap = (id: string) => {
    if (id === lib.activeId) return;
    const flushed = withActiveState(lib, map, active.updatedAt);
    setLibEdited(setActiveLibraryEntry(flushed, id));
    resetToRoot();
  };

  const createMap = () => {
    const flushed = withActiveState(lib, map, Date.now());
    const entry = {
      id: newMapId(),
      name: ui === "vi" ? "Bản đồ mới" : "New map",
      updatedAt: Date.now(),
      state: blankState(curLang),
    };
    setLibEdited(addLibraryEntry(flushed, entry));
    resetToRoot();
  };

  const renameMap = (id: string) => {
    const flushed = withActiveState(lib, map, active.updatedAt);
    setLibEdited(renameLibraryEntry(flushed, id, renameDraft));
    setRenamingId(null);
  };

  const deleteMap = (id: string) => {
    if (!window.confirm(t.deleteMapConfirm)) return;
    const flushed = id === lib.activeId ? lib : withActiveState(lib, map, Date.now());
    setLibEdited(removeLibraryEntry(flushed, id));
    if (renamingId === id) setRenamingId(null);
    if (id === lib.activeId) resetToRoot();
  };

  const fmtDate = (ts: number) =>
    ts > 0 ? new Date(ts).toLocaleDateString(ui === "vi" ? "vi-VN" : "en-US") : "";

  const finishEdit = () => {
    if (editing === null || finishingRef.current) return;
    finishingRef.current = true;
    window.setTimeout(() => {
      finishingRef.current = false;
    }, 0);
    const value = editText.trim();
    const current = getTopic(map, editing);
    setEditing(null);
    if (value && current && value !== textOf(current)) {
      commit(setText(map, editing, curLang, value));
    }
  };

  // Keyboard editing of topics (mockup Shortcuts table).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        editing !== null ||
        target?.closest("textarea, input, select, [contenteditable='true']")
      ) {
        return;
      }
      const inStage = Boolean(target?.closest("[data-km-stage]"));
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        redo();
        return;
      }
      if (!inStage && view !== "map") return;
      if (e.key === "Tab") {
        e.preventDefault();
        addChildAndEdit(sel);
      } else if (e.key === "Enter" && sel !== 1) {
        e.preventDefault();
        addSiblingAndEdit(sel);
      } else if ((e.key === "Delete" || e.key === "Backspace") && inStage) {
        e.preventDefault();
        deleteSelected();
      } else if (e.key.toLowerCase() === "l" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setLinkFrom((v) => (v === null ? sel : null));
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // Handlers close over the current map/selection by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, sel, multi, map, undoStack, redoStack, view, curLang]);

  const posOf = (n: Topic): { x: number; y: number } => {
    const shown = getTopic(displayMap, n.id) ?? n;
    if (drag && drag.ids.includes(n.id)) {
      return { x: shown.x + drag.dx, y: shown.y + drag.dy };
    }
    return { x: shown.x, y: shown.y };
  };

  const canvasW = Math.max(320, ...visible.map((n) => posOf(n).x + NODE_W + 40));
  const canvasH = Math.max(320, ...visible.map((n) => posOf(n).y + 80));

  // Fit the whole map into the stage on first mount, when it is wider.
  const fitDoneRef = useRef(false);
  const stageCallbackRef = (el: HTMLDivElement | null) => {
    stageRef.current = el;
    if (el && !fitDoneRef.current) {
      fitDoneRef.current = true;
      const fit = el.clientWidth / canvasW;
      if (fit < 1) setZoomLevel(Math.max(0.3, Math.min(1.5, fit)));
    }
  };

  const onNodePointerDown = (e: React.PointerEvent<HTMLDivElement>, node: Topic) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement).closest("input, button")) return;
    if (editing === node.id) return;

    if (linkFrom !== null) {
      if (node.id !== linkFrom) commit(addCrossLink(map, linkFrom, node.id));
      setLinkFrom(null);
      return;
    }

    let dragIds: number[];
    if (e.ctrlKey || e.metaKey) {
      const nextMulti = multi.includes(node.id)
        ? multi.filter((id) => id !== node.id)
        : [...multi, node.id];
      const effective = nextMulti.length ? nextMulti : [node.id];
      setMulti(effective);
      setSel(node.id);
      dragIds = effective.includes(node.id) ? effective : [node.id];
    } else if (e.shiftKey) {
      dragIds = [node.id, ...descendantsOf(map, node.id)];
      setMulti(dragIds);
      setSel(node.id);
    } else if (multi.includes(node.id) && multi.length > 1) {
      dragIds = multi;
    } else {
      pick(node.id);
      dragIds = [node.id];
    }

    const start: DragState = {
      ids: dragIds,
      startX: e.clientX,
      startY: e.clientY,
      dx: 0,
      dy: 0,
      moved: false,
    };
    dragRef.current = start;
    setDrag(start);

    const base = mapRef.current;
    const onMove = (ev: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      const dx = (ev.clientX - cur.startX) / zoomLevel;
      const dy = (ev.clientY - cur.startY) / zoomLevel;
      const moved = cur.moved || Math.hypot(dx, dy) > 6;
      const next = { ...cur, dx: moved ? dx : 0, dy: moved ? dy : 0, moved };
      dragRef.current = next;
      setDrag(next);
    };
    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const cur = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!cur || !cur.moved) return;
      const targetEl = document.elementFromPoint(ev.clientX, ev.clientY) as HTMLElement | null;
      const targetId = Number(targetEl?.closest("[data-node-id]")?.getAttribute("data-node-id"));
      const dragged = new Set(cur.ids);
      if (targetId && !dragged.has(targetId)) {
        let next = base;
        const tops = cur.ids.filter((id) => !dragged.has(getTopic(base, id)?.parent ?? -1));
        for (const id of tops) next = moveTopic(next, id, targetId);
        next = setCollapsed(next, targetId, false);
        if (next !== base) commitFrom(base, next);
        return;
      }
      if (mode === "free") {
        let next = base;
        for (const id of cur.ids) {
          const orig = getTopic(base, id);
          if (orig) next = setPosition(next, id, orig.x + cur.dx, orig.y + cur.dy);
        }
        commitFrom(base, next);
      }
      // In auto layout a drop on empty space snaps back (mockup behaviour).
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const onStageDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest(".km-node")) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / zoomLevel;
    const y = (e.clientY - rect.top) / zoomLevel;
    addChildAndEdit(sel, mode === "free" ? { x, y } : undefined);
  };

  const goToTopic = (id: number) => {
    pick(id);
    if (view !== "map") {
      setView("map");
      window.setTimeout(() => {
        document
          .querySelector(`[data-node-id="${id}"]`)
          ?.scrollIntoView?.({ block: "center", inline: "center", behavior: "smooth" });
      }, 60);
    }
  };

  const doExport = () => {
    try {
      const { file, filledTranslations, missingDefinitions } = serializeMindmap(map, map.langs[0]);
      setIoText(JSON.stringify(file, null, 2));
      setIoErr(false);
      setIoMsg(
        ui === "vi"
          ? `Đã xuất ${map.nodes.length} chủ đề. Thiếu bản dịch (điền tạm ngôn ngữ chính): ${filledTranslations}. Mức 1-2 chưa có định nghĩa: ${missingDefinitions}.`
          : `Exported ${map.nodes.length} topics. Missing translations (filled with the primary language): ${filledTranslations}. Level 1-2 without a definition: ${missingDefinitions}.`,
      );
    } catch (err) {
      setIoErr(true);
      setIoMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const doImport = (raw: string) => {
    try {
      const next = parseMindmap(JSON.parse(raw) as unknown);
      commit(next);
      setCurLang(next.langs[0]);
      pick(1);
      setIoErr(false);
      setIoMsg(ui === "vi" ? `Đã nhập ${next.nodes.length} chủ đề.` : `Imported ${next.nodes.length} topics.`);
    } catch (err) {
      setIoErr(true);
      setIoMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const selected = getTopic(map, sel) ?? getTopic(map, 1);
  const crumbs: string[] = [];
  for (let cur: Topic | undefined = selected; cur; cur = getTopic(map, cur.parent)) {
    crumbs.unshift(textOf(cur));
  }

  const lines: string[] = [];
  for (const n of visible) {
    const parent = getTopic(displayMap, n.parent);
    if (!parent || !visibleIds.has(parent.id)) continue;
    const p = posOf(parent);
    const c = posOf(n);
    const x1 = p.x + NODE_W;
    const y1 = p.y + NODE_H / 2;
    const mx = (x1 + c.x) / 2;
    lines.push(
      `M${x1} ${y1}C${mx} ${y1} ${mx} ${c.y + NODE_H / 2} ${c.x} ${c.y + NODE_H / 2}`,
    );
  }
  const crossPaths: string[] = [];
  for (const link of map.links) {
    const a = getTopic(displayMap, link.from);
    const b = getTopic(displayMap, link.to);
    if (!a || !b || !visibleIds.has(a.id) || !visibleIds.has(b.id)) continue;
    const pa = posOf(a);
    const pb = posOf(b);
    crossPaths.push(
      `M${pa.x + NODE_W / 2} ${pa.y + NODE_H}Q${(pa.x + pb.x) / 2 + NODE_W / 2} ${Math.max(pa.y, pb.y) + 95} ${pb.x + NODE_W / 2} ${pb.y + NODE_H}`,
    );
  }

  const outlineNode = (n: Topic): React.ReactNode => {
    const kids = childrenOf(displayMap, n.id).filter((c) => c.level <= maxLevel);
    return (
      <li key={n.id}>
        {n.done !== null ? (
          <input
            type="checkbox"
            aria-label={textOf(n)}
            checked={n.done}
            onChange={(e) => commit(setDone(map, n.id, e.target.checked))}
          />
        ) : null}
        <span className="ot" onClick={() => goToTopic(n.id)}>
          {textOf(n)}
        </span>
        {kids.length ? <ul>{kids.map(outlineNode)}</ul> : null}
      </li>
    );
  };

  const unfinishedIds = new Set(
    flattenOutline(displayMap, maxLevel, onlyUnfinished).map((n) => n.id),
  );

  const filterOnlyUnfinished = (n: Topic): React.ReactNode => {
    const kids = childrenOf(displayMap, n.id).filter((c) => c.level <= maxLevel);
    const kidNodes = kids.map(filterOnlyUnfinished).filter(Boolean);
    if (n.id !== 1 && !unfinishedIds.has(n.id)) return null;
    return (
      <li key={n.id}>
        {n.done !== null ? (
          <input
            type="checkbox"
            aria-label={textOf(n)}
            checked={n.done}
            onChange={(e) => commit(setDone(map, n.id, e.target.checked))}
          />
        ) : null}
        <span className="ot" onClick={() => goToTopic(n.id)}>
          {textOf(n)}
        </span>
        {kidNodes.length ? <ul>{kidNodes}</ul> : null}
      </li>
    );
  };

  const hint = linkFrom !== null ? t.hintLink : mode === "auto" ? t.hintAuto : t.hintFree;

  return (
    <main className="km-main">
      <header className="km-top">
        <div className="km-brand">
          <Unicorn className="lg" />
          <span className="wm">
            <b>Kwan</b>mind
          </span>
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <div className="km-seg" role="group" aria-label="Theme">
            {(
              [
                ["auto", t.themeAuto],
                ["light", t.themeLight],
                ["dark", t.themeDark],
                ["contrast", t.themeContrast],
              ] as [ThemeMode, string][]
            ).map(([value, label]) => (
              <button key={value} className={theme === value ? "on" : ""} onClick={() => setTheme(value)}>
                {label}
              </button>
            ))}
          </div>
          <div className="km-seg" role="group" aria-label="Language">
            <button className={ui === "vi" ? "on" : ""} onClick={() => setUi("vi")}>
              VI
            </button>
            <button className={ui === "en" ? "on" : ""} onClick={() => setUi("en")}>
              EN
            </button>
          </div>
        </div>
      </header>

      <h1 className="km-h1">{t.h1}</h1>
      <p className="km-sub">{t.sub}</p>

      <section aria-label="Kwanmind studio">
        <div className="km-bar">
          <div className="km-seg" role="group" aria-label="Layout">
            <button className={mode === "auto" ? "on" : ""} onClick={() => setMode("auto")}>
              Auto layout
            </button>
            <button className={mode === "free" ? "on" : ""} onClick={() => setMode("free")}>
              Free-form
            </button>
          </div>
          <div className="km-seg" role="group" aria-label="Stage style">
            {(
              [
                ["mono", "Mono"],
                ["sky", "Sky"],
                ["warm", "Warm"],
                ["night", "Night"],
              ] as [StageStyle, string][]
            ).map(([value, label]) => (
              <button
                key={value}
                className={stageStyle === value ? "on" : ""}
                onClick={() => setStageStyle(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="km-seg" role="group" aria-label="View">
            <button className={view === "map" ? "on" : ""} onClick={() => setView("map")}>
              {t.map}
            </button>
            <button className={view === "outline" ? "on" : ""} onClick={() => setView("outline")}>
              {t.outline}
            </button>
          </div>
          <button className={libOpen ? "on" : ""} onClick={() => setLibOpen((v) => !v)}>
            {t.library}
          </button>
          <button onClick={() => setIoOpen((v) => !v)}>{`{ } JSON`}</button>
        </div>

        {view === "map" ? (
          <div className="km-bar">
            <button onClick={() => addChildAndEdit(sel)}>{t.child}</button>
            <button onClick={() => sel !== 1 && addSiblingAndEdit(sel)}>{t.sibling}</button>
            <button
              className={sel !== 1 && selected?.done !== null ? "on" : ""}
              onClick={() => {
                if (sel === 1 || !selected) return;
                commit(setDone(map, sel, selected.done === null ? false : null));
              }}
            >
              {t.checkbox}
            </button>
            <button
              onClick={() => {
                if (!selected || !childrenOf(map, sel).length) return;
                commit(setCollapsed(map, sel, !selected.collapsed));
              }}
            >
              {t.collapse}
            </button>
            <button
              className={multi.length > 1 ? "on" : ""}
              onClick={() => {
                if (multi.length > 1) pick(sel);
                else setMulti([sel]);
              }}
            >
              {t.multi}
            </button>
            <button
              className={linkFrom !== null ? "on" : ""}
              onClick={() => setLinkFrom((v) => (v === null ? sel : null))}
            >
              {t.crosslink}
            </button>
            <button onClick={deleteSelected}>{t.del}</button>
          </div>
        ) : (
          <div className="km-bar">
            <button className={onlyUnfinished ? "on" : ""} onClick={() => setOnlyUnfinished((v) => !v)}>
              {t.onlyUnfinished}
            </button>
            <span className="km-lb">{t.outlineHint}</span>
          </div>
        )}

        {libOpen ? (
          <div className="km-bar" style={{ display: "block", marginBottom: 12 }}>
            <div className="km-bar">
              <button onClick={createMap}>{t.newMap}</button>
              <span className="km-lb">
                {lib.entries.length} {t.library}
              </span>
            </div>
            <div>
              {lib.entries.map((entry) => (
                <div
                  key={entry.id}
                  className={`km-outline-item ${entry.id === lib.activeId ? "on" : ""}`}
                  style={{ cursor: "default" }}
                >
                  {renamingId === entry.id ? (
                    <>
                      <input
                        type="text"
                        value={renameDraft}
                        autoFocus
                        aria-label={t.rename}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") renameMap(entry.id);
                          if (e.key === "Escape") setRenamingId(null);
                        }}
                        style={{ flex: 1, minWidth: 0 }}
                      />
                      <button onClick={() => renameMap(entry.id)}>{t.saveName}</button>
                    </>
                  ) : (
                    <>
                      <span
                        style={{
                          flex: 1,
                          minWidth: 0,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {entry.name}
                      </span>
                      <span className="km-lb">{fmtDate(entry.updatedAt)}</span>
                      {entry.id === lib.activeId ? (
                        <span className="km-lb">{t.activeMap}</span>
                      ) : (
                        <button onClick={() => switchToMap(entry.id)}>{t.openMap}</button>
                      )}
                      <button
                        onClick={() => {
                          setRenamingId(entry.id);
                          setRenameDraft(entry.name);
                        }}
                      >
                        {t.rename}
                      </button>
                      <button
                        disabled={lib.entries.length <= 1}
                        onClick={() => deleteMap(entry.id)}
                      >
                        {t.deleteMap}
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {ioOpen ? (
          <div id="km-io" className="km-bar" style={{ display: "block", marginBottom: 12 }}>
            <div className="km-bar">
              <button onClick={() => doImport(ioText)}>{t.imp}</button>
              <button onClick={doExport}>{t.exp}</button>
              <button
                onClick={() => {
                  void navigator.clipboard
                    ?.writeText(ioText)
                    .then(() => {
                      setIoErr(false);
                      setIoMsg(ui === "vi" ? "Đã sao chép." : "Copied.");
                    })
                    .catch(() => {
                      setIoErr(true);
                      setIoMsg(ui === "vi" ? "Hãy chọn ô rồi nhấn Ctrl/⌘+C để sao chép." : "Select the box, then press Ctrl/⌘+C to copy.");
                    });
                }}
              >
                {t.cp}
              </button>
              <button
                onClick={() => {
                  const fresh = sampleState();
                  commit(fresh);
                  setCurLang(fresh.langs[0]);
                  pick(1);
                  setIoErr(false);
                  setIoMsg(ui === "vi" ? "Đã nạp lại bản đồ mẫu." : "Sample map reloaded.");
                }}
              >
                {t.reset}
              </button>
              <label className="km-lb">
                {t.orFile}{" "}
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    void file.text().then((text) => {
                      setIoText(text);
                      doImport(text);
                    });
                  }}
                />
              </label>
            </div>
            <textarea
              rows={8}
              spellCheck={false}
              value={ioText}
              onChange={(e) => setIoText(e.target.value)}
              placeholder={ui === "vi" ? "Dán mindmap.json vào đây" : "Paste mindmap.json here"}
            />
            {ioMsg ? <p className={`km-hint ${ioErr ? "err" : "ok"}`}>{ioMsg}</p> : null}
          </div>
        ) : null}

        <div className="km-wrap">
          <div style={{ minWidth: 0 }}>
            {view === "map" ? (
              <div
                ref={stageCallbackRef}
                className="km-stage"
                data-s={stageStyle}
                data-km-stage=""
                onDoubleClick={onStageDoubleClick}
              >
                <div
                  ref={canvasRef}
                  className="km-canvas"
                  style={{
                    width: canvasW * zoomLevel,
                    height: canvasH * zoomLevel,
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      width: canvasW,
                      height: canvasH,
                      transform: `scale(${zoomLevel})`,
                      transformOrigin: "0 0",
                    }}
                  >
                    <svg className="km-lines" width={canvasW} height={canvasH} aria-hidden="true">
                      {lines.map((d, i) => (
                        <path key={`l${i}`} className="km-line" d={d} />
                      ))}
                      {crossPaths.map((d, i) => (
                        <path key={`x${i}`} className="km-line x" d={d} />
                      ))}
                    </svg>
                    {visible.map((n) => {
                      const p = posOf(n);
                      const progress = progressOf(displayMap, n.id, maxLevel);
                      const otherLang = map.langs.find((c) => c !== curLang);
                      return (
                        <div
                          key={n.id}
                          data-node-id={n.id}
                          tabIndex={0}
                          role="button"
                          aria-label={textOf(n)}
                          className={[
                            "km-node",
                            n.id === 1 ? "root" : "",
                            multi.includes(n.id) ? "sel" : "",
                            linkFrom !== null && n.id !== linkFrom ? "tg" : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                          style={{ left: p.x, top: p.y }}
                          onPointerDown={(e) => onNodePointerDown(e, n)}
                          onDoubleClick={(e) => {
                            if ((e.target as HTMLElement).closest("input, button")) return;
                            pick(n.id);
                            setEditing(n.id);
                            setEditText(textOf(n));
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && editing === null) {
                              e.preventDefault();
                              pick(n.id);
                            }
                          }}
                        >
                          {n.id === 1 ? <Unicorn /> : null}
                          {n.done !== null ? (
                            <input
                              type="checkbox"
                              aria-label={textOf(n)}
                              checked={n.done}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => commit(setDone(map, n.id, e.target.checked))}
                              onPointerDown={(e) => e.stopPropagation()}
                            />
                          ) : null}
                          <div className="tx">
                            {editing === n.id ? (
                              <input
                                className="edit"
                                autoFocus
                                value={editText}
                                aria-label={t.editHint}
                                onChange={(e) => setEditText(e.target.value)}
                                onBlur={finishEdit}
                                onClick={(e) => e.stopPropagation()}
                                onPointerDown={(e) => e.stopPropagation()}
                                onKeyDown={(e) => {
                                  e.stopPropagation();
                                  if (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey))) {
                                    e.preventDefault();
                                    finishEdit();
                                  } else if (e.key === "Enter" || (e.key === "Tab" && !e.shiftKey)) {
                                    e.preventDefault();
                                  } else if (e.key === "Tab" && e.shiftKey && n.id !== 1) {
                                    e.preventDefault();
                                    const input = e.currentTarget;
                                    const pos = input.selectionStart ?? editText.length;
                                    const left = editText.slice(0, pos).trim() || textOf(n);
                                    const right = editText.slice(pos).trim();
                                    let next = setText(map, n.id, curLang, left);
                                    const added = addSibling(next, n.id, curLang, right || "Ý mới");
                                    next = added.state;
                                    commit(next);
                                    setEditing(added.id);
                                    setEditText(right);
                                    setSel(added.id);
                                    setMulti([added.id]);
                                  }
                                }}
                              />
                            ) : (
                              <>
                                <span
                                  style={
                                    n.id === 1
                                      ? { whiteSpace: "normal", overflow: "visible", textOverflow: "clip" }
                                      : undefined
                                  }
                                >
                                  {textOf(n)}
                                </span>
                                {otherLang && n.text[otherLang] ? (
                                  <small
                                    style={
                                      n.id === 1
                                        ? { whiteSpace: "normal", overflow: "visible", textOverflow: "clip" }
                                        : undefined
                                    }
                                  >
                                    {n.text[otherLang]}
                                  </small>
                                ) : null}
                              </>
                            )}
                          </div>
                          {childrenOf(map, n.id).length ? (
                            <button
                              type="button"
                              className="cb"
                              aria-label={t.collapse}
                              onClick={(e) => {
                                e.stopPropagation();
                                pick(n.id);
                                commit(setCollapsed(map, n.id, !n.collapsed));
                              }}
                              onPointerDown={(e) => e.stopPropagation()}
                            >
                              {n.collapsed ? "+" : "−"}
                            </button>
                          ) : null}
                          {progress !== null ? (
                            <b className="pg" style={{ width: `${Math.round(progress * 100)}%` }} />
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="km-ol">
                <ul>
                  {onlyUnfinished
                    ? filterOnlyUnfinished(getTopic(displayMap, 1) as Topic)
                    : outlineNode(getTopic(displayMap, 1) as Topic) ?? (
                        <li>{t.emptyOutline}</li>
                      )}
                </ul>
              </div>
            )}
            {editing !== null ? <p className="km-hint">{t.editHint}</p> : null}
            <p className="km-hint">{hint}</p>
          </div>

          <aside aria-label={t.outlineAside}>
            <div className="km-note">
              <div className="km-lb">{crumbs.join(" › ")}</div>
              <label className="km-lb">
                {t.level}{" "}
                <select
                  value={selected?.level ?? 1}
                  disabled={!selected || selected.id === 1}
                  onChange={(e) => {
                    if (selected) commit(setLevel(map, selected.id, Number(e.target.value)));
                  }}
                >
                  {[1, 2, 3].map((value) => {
                    const parentLevel = getTopic(map, selected?.parent ?? 0)?.level ?? 1;
                    return (
                      <option key={value} value={value} disabled={value < parentLevel}>
                        {value}
                      </option>
                    );
                  })}
                </select>
              </label>
              <label className="km-lb" style={{ display: "block", marginTop: 8 }}>
                {t.definition} ({curLang.toUpperCase()})
              </label>
              <textarea
                rows={2}
                value={selected?.def[curLang] ?? ""}
                placeholder={`${t.definition} (${curLang})`}
                onFocus={() => {
                  if (!defSnapDone.current) {
                    pushUndo(map);
                    defSnapDone.current = true;
                  }
                }}
                onBlur={() => {
                  defSnapDone.current = false;
                }}
                onChange={(e) => {
                  if (selected) setEdited(setDefinition(map, selected.id, curLang, e.target.value));
                }}
              />
              {map.langs.length > 1 ? (
                <div className="km-seg" role="group" aria-label="Map language" style={{ marginTop: 10 }}>
                  {map.langs.map((lang) => (
                    <button
                      key={lang}
                      className={curLang === lang ? "on" : ""}
                      onClick={() => setCurLang(lang)}
                    >
                      {lang.toUpperCase()}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="km-lb" style={{ marginTop: 16 }}>
              {t.outlineAside}
            </div>
            <div>
              {flattenOutline(displayMap, maxLevel, false).map((n) => {
                const depth = crumbsDepth(map, n.id);
                return (
                  <div
                    key={n.id}
                    className={`km-outline-item ${n.id === sel ? "on" : ""}`}
                    style={{ paddingLeft: 10 + depth * 12 }}
                    onClick={() => goToTopic(n.id)}
                  >
                    <span>{textOf(n)}</span>
                    <span className="km-lb">L{n.level}</span>
                  </div>
                );
              })}
            </div>
          </aside>
        </div>
      </section>

      <section className="km-keys" aria-label="Phím tắt">
        <h2>Phím tắt và cử chỉ</h2>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th>Thao tác</th>
                <th>Bàn phím / chuột</th>
                <th>Cảm ứng</th>
                <th>Nguồn</th>
              </tr>
            </thead>
            <tbody>
              <tr><td>Thêm chủ đề con</td><td><kbd>Tab</kbd></td><td>Chạm đúp vùng trống</td><td>SimpleMind</td></tr>
              <tr><td>Thêm cùng cấp</td><td><kbd>Enter</kbd></td><td>Nút ＋ Cùng cấp</td><td>SimpleMind</td></tr>
              <tr><td>Sửa chữ</td><td>Nhấp đúp</td><td>Chạm đúp</td><td>SimpleMind</td></tr>
              <tr><td>Thoát sửa</td><td><kbd>Esc</kbd>, <kbd>⌘</kbd>/<kbd>Ctrl</kbd>+<kbd>Enter</kbd></td><td>Chạm ra ngoài</td><td>Esc, ⌘+Enter: SimpleMind. Ctrl+Enter: Kwanmind</td></tr>
              <tr><td>Tách chủ đề tại con trỏ</td><td><kbd>Shift</kbd>+<kbd>Tab</kbd> khi đang sửa</td><td>–</td><td>SimpleMind</td></tr>
              <tr><td>Cross-link</td><td><kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>L</kbd> hoặc nút ↔</td><td>Nút ↔</td><td>SimpleMind</td></tr>
              <tr><td>Hoàn tác, làm lại</td><td><kbd>Ctrl</kbd>/<kbd>⌘</kbd>+<kbd>Z</kbd>, thêm <kbd>Shift</kbd> để làm lại</td><td>Nút ↶ ↷</td><td>Kwanmind</td></tr>
              <tr><td>Xóa</td><td><kbd>Del</kbd></td><td>Nút Xóa</td><td>SimpleMind</td></tr>
              <tr><td>Chọn cả nhánh</td><td><kbd>Shift</kbd>+nhấp</td><td>–</td><td>SimpleMind</td></tr>
              <tr><td>Chọn nhiều</td><td><kbd>Ctrl</kbd>/<kbd>⌘</kbd>+nhấp</td><td>–</td><td>SimpleMind</td></tr>
              <tr><td>Đổi cha</td><td colSpan={2}>Kéo chủ đề thả lên chủ đề cha mới</td><td>SimpleMind</td></tr>
            </tbody>
          </table>
        </div>
        <p className="src">
          Chưa mô phỏng ở bản này: kéo quét chọn, pinch zoom và kéo hai ngón. Hành vi còn lại theo mẫu đính kèm của Kwanmind và tài liệu SimpleMind.
        </p>
      </section>

      <div className="km-dockw">
        <div className="km-dock" role="toolbar" aria-label="Mind map controls">
          <button aria-label={t.undone} disabled={!undoStack.length} onClick={undo}>
            ↶
          </button>
          <button aria-label={t.redone} disabled={!redoStack.length} onClick={redo}>
            ↷
          </button>
          <div className="km-seg" role="group" aria-label="Detail level">
            <button className={maxLevel === 1 ? "on" : ""} onClick={() => setMaxLevel(1)}>
              {t.short}
            </button>
            <button className={maxLevel === 2 ? "on" : ""} onClick={() => setMaxLevel(2)}>
              {t.details}
            </button>
            <button className={maxLevel === 3 ? "on" : ""} onClick={() => setMaxLevel(3)}>
              {t.full}
            </button>
          </div>
          <div className="km-seg" role="group" aria-label="Zoom">
            <button
              aria-label="Zoom out"
              onClick={() => setZoomLevel((z) => Math.max(0.3, +(z - 0.15).toFixed(2)))}
            >
              −
            </button>
            <button
              onClick={() => {
                const stage = stageRef.current;
                if (stage) {
                  setZoomLevel(Math.max(0.3, Math.min(1.5, stage.clientWidth / canvasW)));
                }
              }}
            >
              {t.fit}
            </button>
            <button
              aria-label="Zoom in"
              onClick={() => setZoomLevel((z) => Math.min(2, +(z + 0.15).toFixed(2)))}
            >
              ＋
            </button>
          </div>
          <button
            onClick={() => {
              const stage = stageRef.current;
              const root = getTopic(displayMap, 1);
              if (stage && root) {
                stage.scrollTo({
                  left: Math.max(0, root.x * zoomLevel - 20),
                  top: Math.max(0, (root.y + NODE_H / 2) * zoomLevel - stage.clientHeight / 2),
                  behavior: "smooth",
                });
              }
            }}
          >
            {t.rootBtn}
          </button>
        </div>
      </div>
    </main>
  );
}

function crumbsDepth(state: MapState, id: number): number {
  let depth = 0;
  let cur = getTopic(state, id);
  while (cur && cur.parent !== 0) {
    depth += 1;
    cur = getTopic(state, cur.parent);
  }
  return depth;
}
