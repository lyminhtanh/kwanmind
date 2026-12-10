"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import dynamic from "next/dynamic";
import {
  activeEntry,
  addTopic,
  addSibling,
  moveTopic,
  outlineIndentParentId,
  outlineOutdentParentId,
  applyOutlineDrop,
  outlineMoveByStep,
  buildPresentationSteps,
  cloneState,
  presentationVirtualState,
  type PresentationStep,
  addCrossLink,
  addLibraryEntry,
  autoLayout,
  branchHulls,
  topDownLayout,
  balancedLayout,
  radialLayout,
  normalizeLayoutMode,
  setLibraryEntryLayout,
  type LayoutMode,
  blankState,
  boundsOfSized,
  childrenOf,
  hiddenDescendantCount,
  FIT_INSETS,
  fitView,
  FIT_MIN_ZOOM,
  MANUAL_MIN_ZOOM,
  clampManualZoom,
  stepManualZoom,
  isOverviewZoom,
  presentationStartIndex,
  presentationResumeIndex,
  presentationNextBranchIndex,
  resolvePresentationBranchRoot,
  flattenOutline,
  foldForSearch,
  getTopic,
  topicSubtreeText,
  isCollapsedOnlyChange,
  libraryFromMap,
  mapTitle,
  progressOf,
  removeLibraryEntry,
  trashLibraryEntry,
  restoreLibraryEntry,
  purgeExpiredTrash,
  purgeAllTrash,
  restoreExpiringTrash,
  liveEntries,
  renameLibraryEntry,
  sampleLibrary,
  sampleState,
  searchOutline,
  serializeMindmap,
  setActiveLibraryEntry,
  setCollapsed,
  expandAncestors,
  setDone,
  setDue,
  setRecurrence,
  shouldOpenOutlineFirst,
  setLevel,
  setText,
  setTopicIcon,
  setTopicImage,
  addAttachment,
  removeAttachment,
  setTopicShape,
  setTopicColor,
  setTopicColorForBranch,
  normalizeTopicColor,
  topicColorDimmedIds,
  type TopicColor,
  setTopicUrl,
  topicSize,
  nodeRole,
  rootsOf,
  MAX_LIBRARY_FOLDERS,
  createLibraryFolder,
  moveLibraryEntry,
  removeLibraryFolder,
  renameLibraryFolder,
  parseMindmapDetailed, parseMindmapTextDetailed,
  visibleTopics,
  treeNavTarget,
  withActiveState,
  type LibraryState,
  type MapState,
  type Topic,
  TRASH_RETENTION_MS,
} from "@/lib/mindmap";
import {
  addChildSession,
  addSiblingSession,
  applyDrop,
  applyLassoSelect,
  applyPointerSelect,
  beginDefinitionEdit,
  beginEditSession,
  clearLinkFrom,
  cancelEditSession,
  commitAndAddChildSession,
  commitAndAddSiblingSession,
  commitAndIndentSession,
  commitAndOutdentSession,
  commitMap,
  pasteTopicSession,
  createSession,
  deleteSelectedSession,
  endDefinitionEdit,
  finishEditSession,
  isImeComposing,
  normalizeEditDraft,
  pickTopic,
  redoSession,
  replaceAllSession,
  setDefinitionDraft,
  setEditDraft,
  splitTopicSession,
  toggleLinkFrom,
  undoSession,
  jumpToSession,
  serializeHistory,
  historyCapStatus,
  applyStoredHistory,
  type StoredHistory,
  type SessionState,
} from "@/lib/studio";
import { branchFocusRoles } from "@/lib/branch-focus";
import { minimapModel, minimapPointToMap, shouldShowMinimap } from "@/lib/minimap";
import { hasMediaRefs, parseTopicClipboard, serializeTopicBranch } from "@/lib/topic-clipboard";
import { basePathUrl } from "@/lib/base-path";
import { THEME_STORAGE_KEY, applyTheme, watchSystemTheme, type ThemeMode } from "@/lib/theme";
import { WELCOME_KEY, serializeWelcomeState, welcomeIsSeen, type WelcomeSeen } from "@/lib/welcome";
import { TEMPLATE_INDEX } from "@/lib/templates/templates";
import {
  buildMapStateFromUserTemplate,
  checkUserTemplateSave,
  loadUserTemplatesFromStorage,
  saveUserTemplatesToStorage,
  snapshotAsUserTemplate,
  type UserTemplate,
} from "@/lib/templates/user-templates";
import {
  STAGE_EXPORT_PALETTES,
  buildMapSvg,
  type ExportPalette,
} from "@/lib/export-image";
import { Dock } from "./studio/Dock";
import { HeaderIcon } from "./studio/HeaderIcon";
import { NodeActionsMenu } from "./studio/NodeActionsMenu";
import { EmptyCanvasMenu } from "./studio/EmptyCanvasMenu";
import {
  loadFirstMap,
  saveFirstMap,
  type FirstMapEvent,
  type FirstMapServices,
  type FirstMapState as GuideFlowState,
  type GoalId,
} from "@/lib/guide/first-map";

const GuidePanel = dynamic(
  () => import("./studio/GuidePanel").then((m) => m.GuidePanel),
  { ssr: false },
);
import {
  deleteCloudLink,
  listCloudLinks,
  putCloudLink,
  type CloudHandleLike,
  type CloudLinkRecord,
  type DriveCloudLinkRecord,
} from "@/lib/cloud-link";
import { deriveCloudStatus, type CloudLastErrorKind } from "@/lib/cloud-status";
import {
  createCustomStyle,
  customStyleById,
  deleteCustomStyle,
  loadCanvasStyles,
  MAX_CUSTOM_STYLES,
  normalizeCanvasColors,
  normalizeHexColor,
  paletteContrast,
  saveCanvasStyles,
  selectCanvasStyle,
  selectedGalleryStyle,
  selectedStyleSheet,
  uniqueStyleName,
  updateCustomStyle,
  type CanvasStyleColors,
  type CanvasStylesState,
} from "@/lib/canvas-styles";
import { buildOpml, parseOpml, OpmlError, OPML_MAX_BYTES } from "@/lib/opml";
import { STYLE_GALLERY, galleryStyleById } from "@/lib/style-gallery";
import { STYLE_SHEETS, assignBranchColors, styleSheetById } from "@/lib/style-sheet";
import {
  DriveReloginError,
  disconnectGoogle,
  driveReloginNeeded,
  getDriveToken,
  hasStoredDriveToken,
  isDriveOriginSupported,
  isGoogleDriveConfigured,
  signInWithGoogle,
  storedDriveEmail,
} from "@/lib/drive/auth";
import { downloadDriveFileText, ensureKwanmindDriveFolder, listDriveFiles, uploadDriveFile } from "@/lib/drive/drive";
import { findUnlinkedDriveFiles, type DriveCandidate } from "@/lib/drive/discover";
import { INITIAL_DRIVE, runDrive, type DriveEvent, type DriveServices, type DriveState } from "@/lib/guide/flow/drive-flow";
import { DRIVE_STORAGE_KEY, loadDrive, saveDrive } from "@/lib/guide/flow/drive-storage";
import { commandsForEnabledFeatures, getFeatureManifest, type FeatureManifest } from "@/lib/features/registry";
import type { FeatureChip, FeatureHandle, FeaturePorts } from "@/lib/features/ports";
import { CommandPalette, type PaletteCommand } from "./studio/CommandPalette";
import { FindReplacePanel } from "./studio/FindReplacePanel";
import { IconPicker } from "./studio/IconPicker";
import { ShapePicker } from "./studio/ShapePicker";
import { AttachmentIcon, LinkIcon, TopicIcon } from "./studio/TopicIcon";
import type { TopicIconId } from "@/lib/topic-icon-paths";
import { JsonPanel } from "./studio/JsonPanel";
import { LibraryPanel } from "./studio/LibraryPanel";
import { NotePanel, type AsideRow } from "./studio/NotePanel";
import { ImageViewer } from "./studio/ImageViewer";
import { OutlineView } from "./studio/OutlineView";
import { STR, type StudioStrings, type UiLang } from "./studio/strings";
import { Sprout } from "./studio/Sprout";

type StageStyle = "mono" | "sky" | "warm" | "night";

const CANVAS_VARS: [string, Exclude<keyof CanvasStyleColors, "hullLine" | "hullFill">][] = [
  ["--stage-bg", "bg"],
  ["--node-bg", "nodeBg"],
  ["--node-text", "nodeText"],
  ["--edge", "line"],
  ["--root", "root"],
  ["--progress", "progress"],
];

type StyleEditorDraft = {
  mode: "create" | "edit";
  id?: string;
  name: string;
  colors: Record<keyof Omit<CanvasStyleColors, "hullLine" | "hullFill">, string>;
  seed: CanvasStyleColors;
};


const POMODORO_MANIFEST = getFeatureManifest("pomodoro") as FeatureManifest;
const TTS_MANIFEST = getFeatureManifest("tts") as FeatureManifest;
const DUE_MANIFEST = getFeatureManifest("due-reminders") as FeatureManifest;
interface PresentationSession {
  snapshotState: MapState;
  maxLevel: number;
  collapsedAtEntry: number[];
  lang: string;
  steps: PresentationStep[];
  scopeRootId: number | null;
  scopeKind: "whole" | "branch" | "topic";
  mode: LayoutMode;
  restore: {
    zoom: number;
    scrollLeft: number;
    scrollTop: number;
    sel: number;
    multi: number[];
    view: "map" | "outline";
    focusMode: boolean;
    railOpen: boolean;
    ui: UiLang;
    curSel: string | null;
  };
}
const FEATURES_ENABLED_KEY = "kwanmind.features.v1";
/** Per-Bản-đồ branch-hull toggle on this device only (ADR 0036): mapId → on.
 *  Absent = on (default). Never in the File bản đồ, undo, or cloud. */
const HULL_KEY = "kwanmind.hull.v1";
function readHullPrefs(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(HULL_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    if (parsed && typeof parsed === "object") {
      const out: Record<string, boolean> = {};
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (v === false) out[k] = false;
      }
      return out;
    }
  } catch {
    // Preference only.
  }
  return {};
}

const STORAGE_KEY_V1 = "kwanmind.map.v1";
const STORAGE_KEY = "kwanmind.maps.v2";
const RAIL_KEY = "kwanmind.rail";
const RAIL_WIDTH_KEY = "kwanmind.railWidth";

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
        const seenFolders = new Set<string>();
        const folders = (Array.isArray(parsed.folders) ? parsed.folders : []).filter(
          (f) =>
            f &&
            typeof f.id === "string" &&
            typeof f.name === "string" &&
            typeof f.seq === "number" &&
            !seenFolders.has(f.id) &&
            (seenFolders.add(f.id), true),
        );
        const folderIds = new Set(folders.map((f) => f.id));
        value = {
          entries: parsed.entries.map((e) => ({
            ...e,
            folderId: typeof e.folderId === "string" && folderIds.has(e.folderId) ? e.folderId : null,
            locked: e.locked === true,
            layout: normalizeLayoutMode(e.layout),
          })),
          activeId: parsed.entries.some((e) => e.id === parsed.activeId) ? parsed.activeId : parsed.entries[0].id,
          folders,
        };
      }
    }
    if (!value && rawV1) {
      const parsedMap = JSON.parse(rawV1) as MapState;
      if (validMapState(parsedMap)) value = libraryFromMap("migrated-v1", 0, parsedMap);
    }
    if (value) {
      const { lib: purgedLib, purgedIds } = purgeExpiredTrash(value, Date.now());
      if (purgedIds.length) {
        value = purgedLib;
        for (const pid of purgedIds) {
          try { window.localStorage.removeItem(`kwanmind.history.v1:${pid}`); } catch { /* ignore */ }
          void deleteCloudLink(pid);
        }
        try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value)); } catch { /* quota */ }
      }
    }
    storedLibCache = { key, value };
    return value;
  } catch {
    return null;
  }
}

const UI_LANG_KEY = "kwanmind.uiLang";
function readStoredUiLang(): UiLang {
  try {
    const saved = window.localStorage.getItem(UI_LANG_KEY);
    if (saved === "vi" || saved === "en") return saved;
  } catch {
    // Fall through to the browser language.
  }
  try {
    return navigator.language.toLowerCase().startsWith("vi") ? "vi" : "en";
  } catch {
    return "vi";
  }
}
function getViSnapshot(): UiLang {
  return "vi";
}

const EASY_KEY = "kwanmind.easyRead";
const TEXT_SCALE_KEY = "kwanmind.textScale";
const TEXT_SCALES = [100, 112, 125] as const;
function readStoredEasy(): boolean {
  try {
    return window.localStorage.getItem(EASY_KEY) === "on";
  } catch {
    return false;
  }
}
function getFalseSnapshot(): boolean {
  return false;
}
function readStoredTextScale(): number {
  try {
    const v = Number(window.localStorage.getItem(TEXT_SCALE_KEY));
    return (TEXT_SCALES as readonly number[]).includes(v) ? v : 100;
  } catch {
    return 100;
  }
}
function get100Snapshot(): number {
  return 100;
}

type OpenPickerFn = (options: {
  types: { description: string; accept: Record<string, string[]> }[];
  multiple?: boolean;
}) => Promise<CloudHandleLike[]>;
type SavePickerFn = (options: {
  suggestedName?: string;
  types: { description: string; accept: Record<string, string[]> }[];
}) => Promise<CloudHandleLike>;
function pickerWindow(): { showOpenFilePicker?: OpenPickerFn; showSaveFilePicker?: SavePickerFn } {
  return window as unknown as {
    showOpenFilePicker?: OpenPickerFn;
    showSaveFilePicker?: SavePickerFn;
  };
}
function cloudFileSupport(): boolean {
  if (typeof window === "undefined") return false;
  const w = pickerWindow();
  return typeof w.showOpenFilePicker === "function" && typeof w.showSaveFilePicker === "function";
}
// ADR 0083: header cloud status must not branch on window during render —
// server snapshot is false, hydration swaps in the real support verdict.
function readCloudHeaderSupported(): boolean {
  return cloudFileSupport() || (isGoogleDriveConfigured() && isDriveOriginSupported());
}

function readStoredRailWidth(): number | null {
  try {
    const value = Number(window.localStorage.getItem(RAIL_WIDTH_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function readStoredRail(): boolean | null {
  try {
    const value = window.localStorage.getItem(RAIL_KEY);
    return value === "open" ? true : value === "closed" ? false : null;
  } catch {
    return null;
  }
}

function readStoredTheme(): ThemeMode | null {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) as ThemeMode | null;
  } catch {
    return null;
  }
}


interface DragState {
  ids: number[];
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  moved: boolean;
}

type HintId = "child" | "auto" | "topdown" | "balanced" | "radial" | "free" | "edit" | "crosslink" | "outline" | "level" | "lock" | "longpress" | "doubletap" | "grip";
interface HintRec { n: number; off: boolean }
type HintStore = Record<HintId, HintRec>;
const HINT_KEY = "kwanmind.hints.v1";
const emptyHintRec = (): HintRec => ({ n: 0, off: false });
function freshHintStore(): HintStore {
  return { child: emptyHintRec(), auto: emptyHintRec(), topdown: emptyHintRec(), balanced: emptyHintRec(), radial: emptyHintRec(), free: emptyHintRec(), edit: emptyHintRec(), crosslink: emptyHintRec(), outline: emptyHintRec(), level: emptyHintRec(), lock: emptyHintRec(), longpress: emptyHintRec(), doubletap: emptyHintRec(), grip: emptyHintRec() };
}
function readHintStore(): HintStore {
  try {
    const raw = window.localStorage.getItem(HINT_KEY);
    if (!raw) return freshHintStore();
    const parsed = JSON.parse(raw) as Partial<HintStore>;
    const base = freshHintStore();
    (Object.keys(base) as HintId[]).forEach((k) => {
      const r = parsed[k];
      if (r && typeof r.n === "number") base[k] = { n: Math.max(0, r.n), off: !!r.off };
    });
    return base;
  } catch {
    return freshHintStore();
  }
}

export function MindmapStudio() {
  const storedLib = useSyncExternalStore(subscribeStored, readStoredLibrary, getNullSnapshot);
  const [libEdited, setLibEdited] = useState<LibraryState | null>(null);
  const sampleLib = useMemo(() => sampleLibrary("sample", 0), []);
  const lib = libEdited ?? storedLib ?? sampleLib;
  const active = activeEntry(lib);
  const [session, setSession] = useState<SessionState>(() => createSession(active.state, active.locked === true));
  const [sessionEntryId, setSessionEntryId] = useState(active.id);
  if (sessionEntryId !== active.id) {
    setSessionEntryId(active.id);
    let fresh = createSession(active.state, active.locked === true);
    try {
      const raw = window.localStorage.getItem(`kwanmind.history.v1:${active.id}`);
      if (raw) fresh = applyStoredHistory(fresh, JSON.parse(raw) as StoredHistory);
    } catch { /* corrupt/quota: start RAM-only */ }
    setSession(fresh);
  }
  const [historyOpen, setHistoryOpen] = useState(false);
  const [HistoryPanelComp, setHistoryPanelComp] = useState<React.ComponentType<{ t: StudioStrings; session: SessionState; mapName: string; persistFailed?: boolean; onJump: (i:number)=>void; onClear: ()=>void; onTrim: (s: SessionState)=>void; onClose: ()=>void }> | null>(null);
  const [histPersistFailed, setHistPersistFailed] = useState(false);
  const histWarnedRef = useRef<string | null>(null);
  const histQuotaRef = useRef<string | null>(null);
  useEffect(() => {
    if (!historyOpen || HistoryPanelComp) return;
    let alive = true;
    void import("./studio/HistoryPanel").then((m) => { if (alive) setHistoryPanelComp(() => m.default); });
    return () => { alive = false; };
  }, [historyOpen, HistoryPanelComp]);
  // Device-local history persistence (ADR 0041 amend): quota fail is reported (once), RAM history continues.
  useEffect(() => {
    if (!session.undoStack.length && !session.redoStack.length) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- quota state mirrors the failed save
    try { window.localStorage.setItem(`kwanmind.history.v1:${active.id}`, JSON.stringify(serializeHistory(session))); setHistPersistFailed(false); }
    catch { setHistPersistFailed(true); }
  }, [session.undoStack, session.redoStack, session.currentAt, active.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const { map, sel, multi, editing, editDraft: editText, editSelectAll, linkFrom } = session;
  const storedUi = useSyncExternalStore(subscribeStored, readStoredUiLang, getViSnapshot);
  const [uiOverride, setUiOverride] = useState<UiLang | null>(null);
  const ui = uiOverride ?? storedUi;
  const setUi = (lang: UiLang) => {
    setUiOverride(lang);
    try {
      localStorage.setItem(UI_LANG_KEY, lang);
    } catch {
      // Preference only.
    }
  };
  useEffect(() => {
    document.documentElement.lang = ui;
  }, [ui]);
  const storedEasy = useSyncExternalStore(subscribeStored, readStoredEasy, getFalseSnapshot);
  const [easyOverride, setEasyOverride] = useState<boolean | null>(null);
  const easyRead = easyOverride ?? storedEasy;
  const storedScale = useSyncExternalStore(subscribeStored, readStoredTextScale, get100Snapshot);
  const [scaleOverride, setScaleOverride] = useState<number | null>(null);
  const textScale = scaleOverride ?? storedScale;
  const setTextScale = (v: number) => {
    const clamped = TEXT_SCALES.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
    setScaleOverride(clamped);
    try {
      localStorage.setItem(TEXT_SCALE_KEY, String(clamped));
    } catch {
      // Preference only.
    }
  };
  const setEasyRead = (on: boolean) => {
    setEasyOverride(on);
    try {
      localStorage.setItem(EASY_KEY, on ? "on" : "off");
    } catch {
      // Preference only.
    }
  };
  useEffect(() => {
    document.documentElement.classList.toggle("easy-read", easyRead);
    document.documentElement.style.setProperty("--text-scale", String(textScale / 100));
  }, [easyRead, textScale]);
  const [savedChip, setSavedChip] = useState(false);
  const savedFirstRef = useRef(true);
  useEffect(() => {
    if (savedFirstRef.current) {
      savedFirstRef.current = false;
      return;
    }
    if (!easyRead) return;
    const show = window.setTimeout(() => {
      setSavedChip(true);
      window.setTimeout(() => setSavedChip(false), 2000);
    }, 800);
    return () => window.clearTimeout(show);
  }, [session.map, easyRead]);
  const [curSel, setCurSel] = useState<string | null>(null);
  const curLang = curSel && map.langs.includes(curSel) ? curSel : map.langs[0];
  const setCurLang = (lang: string) => setCurSel(lang);
  const mode: LayoutMode = normalizeLayoutMode(active.layout);
  const [hullPrefs, setHullPrefs] = useState<Record<string, boolean>>(() => readHullPrefs());
  const hullOn = hullPrefs[active.id] === true; // ADR 0061: hulls off by default, toggle kept
  const setHullOn = (on: boolean) => {
    setHullPrefs((prev) => {
      const next = { ...prev, [active.id]: on };
      try {
        window.localStorage.setItem(HULL_KEY, JSON.stringify(next));
      } catch {
        // Preference only.
      }
      return next;
    });
  };
  const [userTemplates, setUserTemplates] = useState<UserTemplate[]>(() =>
    typeof window === "undefined" ? [] : loadUserTemplatesFromStorage(window.localStorage),
  );
  const [canvasStylesState, setCanvasStylesState] = useState<CanvasStylesState>(() =>
    loadCanvasStyles(),
  );
  const [stageStyle, setStageStyle] = useState<string>(() => canvasStylesState.selected);
  const [styleEditor, setStyleEditor] = useState<StyleEditorDraft | null>(null);
  const activeCustom = stageStyle.startsWith("custom:")
    ? customStyleById(canvasStylesState, stageStyle.slice("custom:".length))
    : null;
  const activeGallery = stageStyle.startsWith("gallery:")
    ? galleryStyleById(stageStyle.slice("gallery:".length))
    : selectedGalleryStyle(canvasStylesState);
  const activeSheet = stageStyle.startsWith("sheet:")
    ? styleSheetById(stageStyle.slice("sheet:".length))
    : selectedStyleSheet(canvasStylesState);
  const activeRuntime = useMemo(
    () => activeCustom ?? activeGallery ?? (activeSheet ? { colors: activeSheet.colors } : null),
    [activeCustom, activeGallery, activeSheet],
  );
  const chooseStageStyle = (selected: string) => {
    setStageStyle(selected);
    setCanvasStylesState((prev) => {
      const next = selectCanvasStyle(prev, selected);
      saveCanvasStyles(next);
      return next;
    });
  };
  const currentPaletteColors = (): CanvasStyleColors => {
    if (activeRuntime) return { ...activeRuntime.colors };
    if (stageStyle !== "mono") {
      return { ...STAGE_EXPORT_PALETTES[stageStyle as Exclude<StageStyle, "mono">] };
    }
    const cs = getComputedStyle(document.documentElement);
    const pick = (name: string, fallback: string) =>
      normalizeHexColor(cs.getPropertyValue(name).trim()) ?? fallback;
    return {
      bg: pick("--surface", "#ffffff"),
      nodeBg: pick("--bg", "#ffffff"),
      nodeText: pick("--ink", "#17324d"),
      line: pick("--muted", "#4a90d9"),
      root: pick("--accent", "#07594a"),
      progress: pick("--accent", "#07594a"),
    };
  };
  const openStyleEditorCreate = () => {
    const seed = currentPaletteColors();
    setStyleEditor({
      mode: "create",
      name: uniqueStyleName(canvasStylesState, t.canvasDefaultName),
      colors: { ...seed },
      seed,
    });
  };
  const openStyleEditorFromSheet = (sheetId: string) => {
    const sheet = styleSheetById(sheetId);
    if (!sheet) return;
    const seed = { ...sheet.colors };
    setStyleEditor({
      mode: "create",
      name: uniqueStyleName(canvasStylesState, ui === "vi" ? sheet.nameVi : sheet.nameEn),
      colors: { ...seed },
      seed,
    });
  };
  const openStyleEditorEdit = (style: (typeof canvasStylesState.styles)[number]) => {
    setStyleEditor({
      mode: "edit",
      id: style.id,
      name: style.name,
      colors: { ...style.colors },
      seed: { ...style.colors },
    });
  };
  const closeStyleEditor = () => setStyleEditor(null);
  const saveStyleEditor = () => {
    if (!styleEditor) return;
    const colors = normalizeCanvasColors(styleEditor.colors);
    if (!colors) return;
    if (styleEditor.mode === "create") {
      const id =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const next = createCustomStyle(canvasStylesState, styleEditor.name, colors, id);
      if (!next) return;
      setCanvasStylesState(next);
      saveCanvasStyles(next);
      setStageStyle(next.selected);
    } else if (styleEditor.id) {
      const next = updateCustomStyle(
        canvasStylesState,
        styleEditor.id,
        styleEditor.name,
        colors,
      );
      if (!next) return;
      setCanvasStylesState(next);
      saveCanvasStyles(next);
    }
    setStyleEditor(null);
  };
  const deleteStyleFromEditor = () => {
    if (!styleEditor || styleEditor.mode !== "edit" || !styleEditor.id) return;
    if (
      !window.confirm(
        t.canvasDeleteConfirm.replace("{name}", styleEditor.name),
      )
    )
      return;
    const next = deleteCustomStyle(canvasStylesState, styleEditor.id);
    setCanvasStylesState(next);
    saveCanvasStyles(next);
    if (stageStyle === `custom:${styleEditor.id}`) setStageStyle(next.selected);
    setStyleEditor(null);
  };
  const [view, setView] = useState<"map" | "outline">("map");
  useEffect(() => {
    const el = document.querySelector("[data-km-stage]") as HTMLElement | null;
    if (!el) return;
    const apply = (colors: CanvasStyleColors) => {
      for (const [varName, key] of CANVAS_VARS) el.style.setProperty(varName, colors[key]);
      el.style.setProperty("--hull-line", colors.hullLine ?? colors.line);
      el.style.setProperty("--hull-fill", colors.hullFill ?? colors.line);
    };
    if (styleEditor) {
      const merged = { ...styleEditor.seed };
      let any = false;
      for (const [, key] of CANVAS_VARS) {
        const norm = normalizeHexColor(styleEditor.colors[key]);
        if (norm) {
          merged[key] = norm;
          any = true;
        }
      }
      if (any) apply(merged);
      else for (const [varName] of CANVAS_VARS) el.style.removeProperty(varName);
    } else if (activeRuntime) {
      apply(activeRuntime.colors);
    } else {
      for (const [varName] of CANVAS_VARS) el.style.removeProperty(varName);
    }
  }, [styleEditor, activeRuntime, view]);
  // ADR 0083: server-default 3 (not a matchMedia branch) so SSR and the
  // first client render lay out the same levels; synced on mount below.
  const [maxLevel, setMaxLevel] = useState(3);
  useEffect(() => {
    const sync = () => setMaxLevel(window.matchMedia("(max-width: 480px)").matches ? 2 : 3);
    sync();
  }, []);
  const [zoomLevel, setZoomLevel] = useState(1);
  // Stage viewport in scroll-content pixels; synced (rAF-throttled) from
  // scroll/resize so the floatbar can flip/clamp against what is visible.
  const [stageView, setStageView] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [onlyUnfinished, setOnlyUnfinished] = useState(false);
  const [outlineSort, setOutlineSort] = useState<"tree" | "due">("tree");
  const [topicColorFilter, setTopicColorFilter] = useState<TopicColor | null>(null);
  const [outlineQuery, setOutlineQuery] = useState("");
  const [committedQuery, setCommittedQuery] = useState("");
  const composingRef = useRef(false);
  const editComposingRef = useRef(false);
  const editRef = useRef<HTMLTextAreaElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const moreBtnRef = useRef<HTMLButtonElement | null>(null);
  const cloudBtnRef = useRef<HTMLButtonElement | null>(null);
  const burgerBtnRef = useRef<HTMLButtonElement | null>(null);
  const libOpenerRef = useRef<"burger" | "more">("burger");
  const focusLibOpener = () => {
    const burger = burgerBtnRef.current;
    if (libOpenerRef.current === "burger" && burger && burger.offsetParent !== null) burger.focus();
    else moreBtnRef.current?.focus();
  };
  const focusCloudBtn = () => {
    const cloud = cloudBtnRef.current;
    if (cloud && cloud.offsetParent !== null) cloud.focus();
    else moreBtnRef.current?.focus();
  };
  const tbBtnRef = useRef<HTMLButtonElement | null>(null);
  const [ioOpen, setIoOpen] = useState(false);
  const [ioInitialTab, setIoInitialTab] = useState<"file" | "cloud">("file");
  // ADR 0037: shared-map read-only view decoded from `#map=`; never touches the library until explicit save.
  const [sharedMap, setSharedMap] = useState<MapState | null>(null);
  const [sharedCreatedAt, setSharedCreatedAt] = useState<number | undefined>(undefined);
  const [sharedError, setSharedError] = useState(false);
  const [sharedExpired, setSharedExpired] = useState(false);
  // ADR 0093 Decision 1: sender-chosen share-link expiry; 0 = never (default,
  // so links created before this choice behave exactly as before).
  const [shareExpiryDays, setShareExpiryDays] = useState<0 | 1 | 7 | 30>(0);
  useEffect(() => {
    // Lazy (ADR 0045): share-link chunk loads only when a #map= link is opened.
    if (!window.location.hash.startsWith("#map=")) return;
    let cancelled = false;
    void (async () => {
      const { shareFragmentFromHash, decodeShareFragmentMeta } = await import("@/lib/share-link");
      const frag = shareFragmentFromHash(window.location.hash);
      if (!frag) return;
      try { const { state: s, createdAt } = await decodeShareFragmentMeta(frag); if (!cancelled) { setSharedMap(s); setSharedCreatedAt(createdAt); } }
      catch (e) {
        if (cancelled) return;
        if (e && typeof e === "object" && "code" in e && e.code === "expired") setSharedExpired(true);
        else setSharedError(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);
  const saveSharedCopy = () => {
    if (!sharedMap) return;
    // eslint-disable-next-line react-hooks/purity -- event-handler id/timestamp, not render
    const entryId = globalThis.crypto?.randomUUID?.() ?? `map-${Date.now()}`;
    const flushed = withActiveState(lib, map, active.updatedAt);
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp, not render
    setLibEdited(addLibraryEntry(flushed, { id: entryId, name: mapTitle(sharedMap), updatedAt: Date.now(), state: sharedMap, folderId: null }));
    setSharedMap(null);
    history.replaceState(null, "", window.location.pathname + window.location.search);
    setIoOpen(true);
    setIoText("");
    setIoErr(false);
    setIoMsg(t.shareSaved);
  };
  const [libOpen, setLibOpen] = useState(false);
  // EU v5 flow6: rename the open Bản đồ straight from the topbar name,
  // through the same renameMap path the Thư viện uses.
  const [topRenameDraft, setTopRenameDraft] = useState<string | null>(null);
  const topRenameCancelledRef = useRef(false);
  const [topRenameMapId, setTopRenameMapId] = useState(active.id);
  if (topRenameMapId !== active.id) {
    setTopRenameMapId(active.id);
    setTopRenameDraft(null);
  }
  const [morePage, setMorePage] = useState<"more" | "display" | null>(null);
  const displayOpen = morePage === "display";
  const moreOpen = morePage !== null;
  const displayRowRef = useRef<HTMLButtonElement | null>(null);
  const backBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeMore = () => setMorePage(null);
  const backToMore = () => { setMorePage("more"); requestAnimationFrame(() => displayRowRef.current?.focus()); };
  const [focusMode, setFocusMode] = useState(false);
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [frOpen, setFrOpen] = useState(false);
  const [frFocusField, setFrFocusField] = useState<"find" | "replace">("find");
  const frReturnRef = useRef<HTMLElement | null>(null);
  const [defFocused, setDefFocused] = useState(false);
  const [tbMenuSel, setTbMenuSel] = useState<number | null>(null);
  const [ctxMenu, setCtxMenu] = useState<{ id: number; x: number; y: number; autoFocus: boolean } | null>(null);
  const ctxMenuOpen = ctxMenu !== null;
  const closeCtxMenu = () => setCtxMenu(null);
  const [emptyCtxMenu, setEmptyCtxMenu] = useState<{ x: number; y: number; cx: number; cy: number } | null>(null);
  const emptyCtxOpen = emptyCtxMenu !== null;
  const closeEmptyCtxMenu = () => setEmptyCtxMenu(null);
  const emptyLongPressRef = useRef<{ id: number; x: number; y: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  const cancelEmptyLongPress = () => {
    if (emptyLongPressRef.current) clearTimeout(emptyLongPressRef.current.timer);
    emptyLongPressRef.current = null;
  };
  const nodeLongPressRef = useRef<{ id: number; nodeId: number; x: number; y: number; el: HTMLElement; timer: ReturnType<typeof setTimeout> } | null>(null);
  const ctxRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!ctxMenu || !ctxRef.current) return;
    const r = ctxRef.current.getBoundingClientRect();
    const ny = Math.max(8, Math.min(ctxMenu.y, window.innerHeight - r.height - 8));
    const nx = Math.max(8, Math.min(ctxMenu.x, window.innerWidth - r.width - 8));
    if (ny !== ctxMenu.y || nx !== ctxMenu.x) setCtxMenu({ ...ctxMenu, x: nx, y: ny });
  }, [ctxMenu]);
  useEffect(() => {
    if (!emptyCtxMenu || !ctxRef.current) return;
    const r = ctxRef.current.getBoundingClientRect();
    const ny = Math.max(8, Math.min(emptyCtxMenu.y, window.innerHeight - r.height - 8));
    const nx = Math.max(8, Math.min(emptyCtxMenu.x, window.innerWidth - r.width - 8));
    if (ny !== emptyCtxMenu.y || nx !== emptyCtxMenu.x) setEmptyCtxMenu({ ...emptyCtxMenu, x: nx, y: ny });
  }, [emptyCtxMenu]);
  useEffect(() => {
    if (!emptyCtxOpen) return;
    const close = () => setEmptyCtxMenu(null);
    window.addEventListener("resize", close);
    window.addEventListener("blur", close);
    return () => { window.removeEventListener("resize", close); window.removeEventListener("blur", close); };
  }, [emptyCtxOpen]);
  useEffect(() => {
    if (!ctxMenuOpen) return;
    const close = () => setCtxMenu(null);
    window.addEventListener("resize", close);
    window.addEventListener("blur", close);
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("blur", close);
    };
  }, [ctxMenuOpen]);
  const [iconPopSel, setIconPopSel] = useState<number | null>(null);
  const [shapePopSel, setShapePopSel] = useState<number | null>(null);
  const iconPopOpen = iconPopSel !== null && iconPopSel === sel;
  const shapePopOpen = shapePopSel !== null && shapePopSel === sel;
  const tbMenuOpen = tbMenuSel !== null && tbMenuSel === sel;
  const [hintStore, setHintStore] = useState<HintStore>(readHintStore);
  // First-open welcome line (ADR 0049): device-local seen state, separate from hint counts.
  const [welcomeSeen, setWelcomeSeen] = useState<boolean>(() => {
    try { return welcomeIsSeen(window.localStorage.getItem(WELCOME_KEY)); } catch { return false; }
  });
  const [activeHint, setActiveHint] = useState<{ id: HintId; sig: string } | null>(null);
  const [suppressedSigs, setSuppressedSigs] = useState<string[]>([]);
  const [modeHintPending, setModeHintPending] = useState<{ mode: LayoutMode; seq: number } | null>(null);
  const [modeSeq, setModeSeq] = useState(0);
  const [editSeq, setEditSeq] = useState(0);
  const [armSeq, setArmSeq] = useState(0);
  const [outlineSeq, setOutlineSeq] = useState(0);
  const [isTouchCoarse, setIsTouchCoarse] = useState(false);
  const [gripSeq, setGripSeq] = useState(0);
  useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)");
    const sync = () => setIsTouchCoarse(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  const levelSeqRef = useRef(0);
  const [levelHintPending, setLevelHintPending] = useState<number | null>(null);
  const [lockHintPending, setLockHintPending] = useState(false);
  const [lockSeq, setLockSeq] = useState(0);
  const lockAttemptedRef = useRef(false);
  const lockDownRef = useRef<{ x: number; y: number } | null>(null);
  const handledSigRef = useRef<string | null>(null);
  const prevEditingRef = useRef<number | null>(null);
  const prevLinkRef = useRef<number | null>(null);
  const prevViewRef = useRef<"map" | "outline">("map");
  const storedRail = useSyncExternalStore(subscribeStored, readStoredRail, getNullSnapshot);
  const [railOverride, setRailOverride] = useState<boolean | null>(null);
  const railOpen = railOverride ?? storedRail ?? false;
  const setRailOpen = (open: boolean) => setRailOverride(open);
  const locked = active.locked === true;
  const [lockedSync, setLockedSync] = useState(locked);
  if (lockedSync !== locked) {
    setLockedSync(locked);
    setSession((s) => (s.locked === locked ? s : { ...s, locked }));
  }
  const pomodoroMapRef = useRef(map);
  const pomodoroSelRef = useRef(sel);
  const pomodoroLangRef = useRef(curLang);
  const pomodoroUiRef = useRef(ui);
  const pomodoroLockedRef = useRef(locked);
  const storedRailWidth = useSyncExternalStore(subscribeStored, readStoredRailWidth, getNullSnapshot);
  const [railWidthOverride, setRailWidthOverride] = useState<number | null>(null);
  const railWidth = railWidthOverride ?? storedRailWidth ?? 300;
  // ADR 0083: start from the server snapshot (1280) and sync on mount/resize,
  // so the first client render matches SSR instead of branching on window.
  const [vw, setVw] = useState(1280);
  useEffect(() => {
    const onResize = () => setVw(window.innerWidth);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const railMax = Math.min(480, Math.floor(vw * 0.45));
  const railMin = Math.min(260, railMax);
  const effRailWidth = Math.max(railMin, Math.min(railMax, railWidth));
  const setRailWidth = (w: number) =>
    setRailWidthOverride(Math.max(railMin, Math.min(railMax, Math.round(w))));
  const [cloudRecords, setCloudRecords] = useState<Record<string, CloudLinkRecord>>({});
  const [cloudDiscover, setCloudDiscover] = useState<{ candidates: DriveCandidate[]; scanned: boolean }>({ candidates: [], scanned: false });
  const [cloudDiscoverScanning, setCloudDiscoverScanning] = useState(false);
  const [guideInit] = useState(loadFirstMap);
  const [flow, setFlow] = useState<GuideFlowState>(guideInit.state);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideSeed, setGuideSeed] = useState<string | null>(null);
  const openGuideWith = (q: string) => { setGuideSeed(q); setGuideOpen(true); };
  const [flowBusy, setFlowBusy] = useState(false);
  const flowBusyRef = useRef(false);
  const guideBtnRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    saveFirstMap(flow);
  }, [flow]);
  const [libExpandedInit] = useState<string[] | null>(() => {
    try {
      const v = JSON.parse(window.localStorage.getItem("kwanmind.libFolders") ?? "null") as unknown;
      return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : null;
    } catch {
      return null;
    }
  });
  const onLibExpandedChange = (ids: string[]) => {
    try {
      localStorage.setItem("kwanmind.libFolders", JSON.stringify(ids));
    } catch {
      // Preference only.
    }
  };
  // Thư viện search/filter/sort: session-only host state (unlike libFolders, no localStorage) so they survive panel unmount.
  const [libSearchText, setLibSearchText] = useState("");
  const [libSearchQuery, setLibSearchQuery] = useState("");
  const [libColorFilter, setLibColorFilter] = useState<TopicColor | null>(null);
  const [libSort, setLibSort] = useState<"recent" | "name">("recent");
  const [cloudConfirm, setCloudConfirm] = useState<{
    fileName: string;
    resolve: (ok: boolean) => void;
  } | null>(null);
  const [importConfirm, setImportConfirm] = useState<{ next: MapState; msg: string; warnings: string; title: string } | null>(null);
  const [cloudSaving, setCloudSaving] = useState(false);
  const cloudSavingRef = useRef(false);
  const [cloudLastErrorKind, setCloudLastErrorKind] = useState<CloudLastErrorKind>(null);
  const [driveRelogin, setDriveRelogin] = useState(() => driveReloginNeeded());
  // ADR 0090 Dec.5: panel-open Drive check result, keyed by entry/file/trace
  // so switching maps or re-saving never applies a stale verdict.
  const [cloudNewerCheck, setCloudNewerCheck] = useState<{ key: string; value: boolean } | null>(null);
  const [driveFlowInit] = useState(() => {
    try {
      return loadDrive(window.localStorage.getItem(DRIVE_STORAGE_KEY));
    } catch {
      return { state: INITIAL_DRIVE, reset: false };
    }
  });
  const [driveFlow, setDriveFlow] = useState<DriveState>(driveFlowInit.state);
  const [driveBusy, setDriveBusy] = useState(false);
  const driveFailureRef = useRef("");
  useEffect(() => {
    try {
      window.localStorage.setItem(DRIVE_STORAGE_KEY, saveDrive(driveFlow));
    } catch {
      // Preference only.
    }
  }, [driveFlow]);
  const [enabledFeatures, setEnabledFeatures] = useState<Set<string>>(() => {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(FEATURES_ENABLED_KEY) ?? "{}") as Record<string, unknown>;
      return new Set(Object.entries(parsed).filter(([, v]) => v === true).map(([k]) => k));
    } catch {
      return new Set();
    }
  });
  const [loadedFeatures, setLoadedFeatures] = useState<Set<string>>(new Set());
  const [featureRegisteredCommands, setFeatureRegisteredCommands] = useState<
    Array<{ featureId: string; id: string; label: { vi: string; en: string }; run: () => void }>
  >([]);
  const [pomodoroPanelOpen, setPomodoroPanelOpen] = useState(false);
  const [panelByFeature, setPanelByFeature] = useState<Record<string, ComponentType<{ t: StudioStrings; onClose?: () => void; tasks?: readonly { id: number; due: string | null; done: boolean | null; text?: string }[]; onJump?: (id: number) => void }>>>({});
  const [panelFeatureId, setPanelFeatureId] = useState<string | null>(null);
  const [pomodoroChip, setPomodoroChip] = useState<FeatureChip | null>(null);
  const [ttsSpeaking, setTtsSpeaking] = useState(false);
  const [ttsPaused, setTtsPaused] = useState(false);
  const [ttsPauseSupported, setTtsPauseSupported] = useState(() => typeof window !== "undefined" && "speechSynthesis" in window && typeof window.speechSynthesis.pause === "function");
  const [ttsRate, setTtsRate] = useState<number>(() => { try { const r = (JSON.parse(localStorage.getItem("kwanmind.tts.v1") ?? "{}") as { rate?: number }).rate; return r === 0.75 || r === 1.25 || r === 1.5 ? r : 1; } catch { return 1; } });
  const [pomodoroToast, setPomodoroToast] = useState<string | null>(null);
  const [trashToast, setTrashToast] = useState<{ id: string; name: string } | null>(null);
  const [moveToast, setMoveToast] = useState(false);
  const moveToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trashToastTimerRef = useRef<number | null>(null);
  const [featureLoadError, setFeatureLoadError] = useState<{ id: string } | null>(null);
  const featureHandlesRef = useRef<Map<string, FeatureHandle>>(new Map());
  const pomodoroToastTimerRef = useRef<number | null>(null);
  const featureAutoLoadRef = useRef(false);
  const [presentation, setPresentation] = useState<PresentationSession | null>(null);
  // Branch focus (PO-BF, ADR 0040): session-only view state, never stored.
  const [focusedBranchId, setFocusedBranchId] = useState<number | null>(null);
  const [bfEntryId, setBfEntryId] = useState(active.id);
  if (bfEntryId !== active.id) { setBfEntryId(active.id); setFocusedBranchId(null); }
  const [presentIndex, setPresentIndex] = useState(0);
  const [presentNotesOn, setPresentNotesOn] = useState(false);
  const [presentChromeVisible, setPresentChromeVisible] = useState(true);
  const [presentAnimMs, setPresentAnimMs] = useState(0);
  const presentationRef = useRef<PresentationSession | null>(null);
  const presentResumeEntryRef = useRef(active.id);
  const presentResumeRef = useRef<Map<string, number | null>>(new Map());
  useEffect(() => {
    if (presentResumeEntryRef.current !== active.id) {
      presentResumeEntryRef.current = active.id;
      presentResumeRef.current.clear();
    }
  }, [active.id]);
  const presentChromeTimerRef = useRef<number | null>(null);
  const presentAnimTokenRef = useRef(0);
  const presentTouchRef = useRef<{ x: number; y: number; id: number; onNode: boolean } | null>(null);
  const presentRestoreScrollRef = useRef<{ left: number; top: number } | null>(null);
  useEffect(() => {
    let alive = true;
    listCloudLinks().then((rs) => {
      if (alive) setCloudRecords(Object.fromEntries(rs.map((r) => [r.entryId, r])));
    });
    return () => {
      alive = false;
    };
  }, []);
  // ADR 0083: server-default initial values, synced in effects below.
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 899px)");
    const onChange = () => setNarrow(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  const [narrow480, setNarrow480] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 480px)");
    const onChange = () => setNarrow480(mq.matches);
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  // ADR 0083: read the breakpoint straight into the ref (refs render no
  // HTML, so this cannot mismatch SSR) — the stage callback runs at commit,
  // before the narrow480 mount sync, and must branch on the real width.
  const firstNarrowRef = useRef(
    typeof window !== "undefined" && window.matchMedia("(max-width: 899px)").matches,
  );
  const [stopState, setStopState] = useState<{ narrow: boolean; stop: "expanded" | "collapsed" }>({
    narrow: false,
    stop: "expanded",
  });
  const sheetStop = stopState.narrow === narrow ? stopState.stop : "expanded";
  const setSheetStop = (stop: "expanded" | "collapsed") => setStopState({ narrow, stop });
  const [dragSheetH, setDragSheetH] = useState<number | null>(null);
  const [kbInset, setKbInset] = useState(0);
  const [vvHeight, setVvHeight] = useState(800);
  const [vvBottom, setVvBottom] = useState(800);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => {
      const inset = Math.max(0, window.innerHeight - vv.height);
      setKbInset(inset);
      setVvHeight(vv.height);
      setVvBottom(vv.offsetTop + vv.height);
      document.documentElement.style.setProperty("--keyboard-inset", `${inset}px`);
    };
    onResize();
    vv.addEventListener("resize", onResize);
    vv.addEventListener("scroll", onResize);
    return () => {
      vv.removeEventListener("resize", onResize);
      vv.removeEventListener("scroll", onResize);
      document.documentElement.style.removeProperty("--keyboard-inset");
    };
  }, []);
  // Keep the focused field in the bottom sheet above the keyboard: when the
  // keyboard opens/changes, scroll the active element inside the rail into view.
  useEffect(() => {
    if (kbInset <= 0) return;
    const rail = document.querySelector(".km-rail");
    const active = document.activeElement;
    if (rail && active instanceof HTMLElement && rail.contains(active)) {
      active.scrollIntoView({ block: "nearest" });
    }
  }, [kbInset, vvHeight]);
  const openRail = () => {
    setStopState({ narrow, stop: "expanded" });
    setRailOpen(true);
  };
  const closeRail = () => {
    setRailOpen(false);
    setDragSheetH(null);
  };
  const toggleRail = () => (railOpen ? closeRail() : openRail());
  const gripMovedRef = useRef(false);
  const [ioText, setIoText] = useState("");
  const [shareOver, setShareOver] = useState<{ length: number; overBy: number; max: number } | null>(null);
  const [shareListVersion, setShareListVersion] = useState(0);
  const [ioMsg, setIoMsg] = useState("");
  const [ioErr, setIoErr] = useState(false);
  const storedTheme = useSyncExternalStore(subscribeStored, readStoredTheme, getNullSnapshot);
  const cloudHeaderSupported = useSyncExternalStore(subscribeStored, readCloudHeaderSupported, getFalseSnapshot);
  const [themeOverride, setThemeOverride] = useState<ThemeMode | null>(null);
  const theme = themeOverride ?? storedTheme ?? "auto";
  const setTheme = (value: ThemeMode) => setThemeOverride(value);
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(prefers-color-scheme: dark)").matches : false,
  );
  useEffect(() => watchSystemTheme(setSystemDark), []);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const themeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  // ADR 0070: single mobile breakpoint (899px, same as the bottom sheet):
  // first load / entry auto-compacts the dock to the pill; tap expands.
  const [dockCollapsed, setDockCollapsed] = useState(() => narrow);
  const prevNarrowRef = useRef(narrow);
  useEffect(() => {
    if (prevNarrowRef.current === narrow) return;
    prevNarrowRef.current = narrow;
    setDockCollapsed(narrow);
  }, [narrow]);
  const [dockH, setDockH] = useState(72);
  const dockHRef = useRef(72);
  const [stageScrollTick, setStageScrollTick] = useState(0);
  const [rootMargin, setRootMargin] = useState({ l: 0, t: 0 });
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const dragAbortRef = useRef<(() => void) | null>(null);
  const zoomRef = useRef(1);
  const pendingScrollRef = useRef<{ wx: number; wy: number; anchorX: number; anchorY: number } | null>(null);
  const stageSizeRef = useRef<{ w: number; h: number } | null>(null);
  const preserveCenterRef = useRef(false);
  const prevFocusRef = useRef(false);
  const stagePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchRef = useRef<{
    ids: [number, number];
    startDist: number;
    startZoom: number;
    wx: number;
    wy: number;
  } | null>(null);
  const panRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    startScrollLeft: number;
    startScrollTop: number;
    moved: boolean;
  } | null>(null);
  const suppressUntilRef = useRef(0);
  const lassoRef = useRef<{
    id: number;
    startX: number;
    startY: number;
    cw: number;
    ch: number;
    additive: boolean;
    active: boolean;
  } | null>(null);
  const [lassoRect, setLassoRectState] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const lassoRectRef = useRef<{ x: number; y: number; w: number; h: number } | null>(null);
  const setLassoRect = (r: { x: number; y: number; w: number; h: number } | null) => {
    lassoRectRef.current = r;
    setLassoRectState(r);
  };
  const [dockZoomOpen, setDockZoomOpen] = useState(false);
  // The flex-centred canvas (.km-center) sits behind an auto margin when
  // the scaled canvas is smaller than the stage; every world<->screen
  // scroll conversion must include that margin.
  const marginFor = (stageW: number, stageH: number) => {
    const c = canvasRef.current;
    if (!c) return { x: 0, y: 0 };
    return {
      x: Math.max(0, (stageW - c.offsetWidth) / 2),
      y: Math.max(0, (stageH - c.offsetHeight) / 2),
    };
  };
  // Dock/palette zoom keeps the stage centre fixed in world coordinates
  // (shift: zoom around centre, not the top-left scroll origin).
  const zoomKeepingCenter = (next: number) => {
    const stage = stageRef.current;
    const z1 = Math.min(2, Math.max(FIT_MIN_ZOOM, +next.toFixed(2))); // step floor lives in stepManualZoom; never snap overview zoom up to 0.3
    if (stage) {
      const z0 = zoomRef.current;
      const m = marginFor(stage.clientWidth, stage.clientHeight);
      // Rapid repeated zoom clicks arrive before the zoom effect applies
      // the pending scroll; reuse its world point so the centre cannot drift.
      const pend0 = pendingScrollRef.current;
      pendingScrollRef.current = {
        wx: pend0 ? pend0.wx : (stage.scrollLeft - m.x + stage.clientWidth / 2) / z0,
        wy: pend0 ? pend0.wy : (stage.scrollTop - m.y + stage.clientHeight / 2) / z0,
        anchorX: stage.clientWidth / 2,
        anchorY: stage.clientHeight / 2,
      };
    }
    zoomRef.current = z1;
    setZoomLevel(z1);
  };
  // Per-Bản-đồ view (centre in world coords + zoom), device-local only.
  const VIEW_KEY = (id: string) => `kwanmind.view.v1:${id}`;
  const saveView = (id: string) => {
    const stage = stageRef.current;
    if (!stage) return;
    const m = marginFor(stage.clientWidth, stage.clientHeight);
    const z = zoomRef.current;
    try {
      window.localStorage.setItem(VIEW_KEY(id), JSON.stringify({
        wx: (stage.scrollLeft - m.x + stage.clientWidth / 2) / z,
        wy: (stage.scrollTop - m.y + stage.clientHeight / 2) / z,
        zoom: z,
      }));
    } catch { /* device preference only */ }
  };
  useEffect(() => {
    const id = lib.activeId;
    const t = window.setTimeout(() => saveView(id), 300);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stageView tick drives debounce via closure refs
  }, [stageView, zoomLevel, lib.activeId]);
  const restoredForRef = useRef<string | null>(null);
  useEffect(() => {
    const id = lib.activeId;
    if (restoredForRef.current === id) return;
    restoredForRef.current = id;
    try {
      const raw = window.localStorage.getItem(VIEW_KEY(id));
      if (!raw) return;
      const v = JSON.parse(raw) as { wx?: number; wy?: number; zoom?: number };
      if (typeof v.wx !== "number" || typeof v.wy !== "number" || typeof v.zoom !== "number") return;
      const raf = window.requestAnimationFrame(() => {
        const stage = stageRef.current;
        if (!stage) return;
        pendingScrollRef.current = { wx: v.wx!, wy: v.wy!, anchorX: stage.clientWidth / 2, anchorY: stage.clientHeight / 2 };
        zoomRef.current = v.zoom!;
        setZoomLevel(v.zoom!);
        // Same-zoom case: zoom effect never runs, apply next frame too.
        window.requestAnimationFrame(() => {
          const pend = pendingScrollRef.current;
          const st = stageRef.current;
          if (pend && st && restoredForRef.current === id) {
            const m = marginFor(st.clientWidth, st.clientHeight);
            st.scrollLeft = Math.max(0, m.x + pend.wx * v.zoom! - pend.anchorX);
            st.scrollTop = Math.max(0, m.y + pend.wy * v.zoom! - pend.anchorY);
            pendingScrollRef.current = null;
          }
        });
      });
      return () => window.cancelAnimationFrame(raf);
    } catch { /* ignore corrupt view */ }
  }, [lib.activeId]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clearing the centreRoot margin on zoom change
    setRootMargin({ l: 0, t: 0 });
    zoomRef.current = zoomLevel;
    const stage = stageRef.current;
    const pend = pendingScrollRef.current;
    if (stage && pend) {
      const m = marginFor(stage.clientWidth, stage.clientHeight);
      stage.scrollLeft = Math.max(0, m.x + pend.wx * zoomLevel - pend.anchorX);
      stage.scrollTop = Math.max(0, m.y + pend.wy * zoomLevel - pend.anchorY);
      pendingScrollRef.current = null;
    }
  }, [zoomLevel]);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let raf = 0;
    const sync = () => {
      raf = 0;
      setStageView((v) => {
        const next = {
          x: stage.scrollLeft,
          y: stage.scrollTop,
          w: stage.clientWidth,
          h: stage.clientHeight,
        };
        return v.x === next.x && v.y === next.y && v.w === next.w && v.h === next.h ? v : next;
      });
    };
    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(sync);
    };
    schedule();
    stage.addEventListener("scroll", schedule, { passive: true });
    const ro = new ResizeObserver(schedule);
    ro.observe(stage);
    return () => {
      stage.removeEventListener("scroll", schedule);
      ro.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [view]);
  // PO-CV4/PO-CS5: resizes never re-fit; they keep the view centre in map
  // coordinates. A height-only wobble under 80px (mobile URL bar) is
  // ignored entirely; entering/leaving Focus always re-anchors.
  useEffect(() => {
    if (prevFocusRef.current !== focusMode) {
      preserveCenterRef.current = true;
      prevFocusRef.current = focusMode;
    }
  }, [focusMode]);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const ro = new ResizeObserver(() => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      const prev = stageSizeRef.current;
      if (!prev) {
        stageSizeRef.current = { w, h };
        return;
      }
      const dw = w - prev.w;
      const dh = h - prev.h;
      stageSizeRef.current = { w, h };
      if (dw === 0 && dh === 0) return;
      const force = preserveCenterRef.current;
      preserveCenterRef.current = false;
      if (dw === 0 && Math.abs(dh) < 80 && !force) return;
      const zoom = zoomRef.current;
      const mOld = marginFor(prev.w, prev.h);
      const mNew = marginFor(w, h);
      const wx = (stage.scrollLeft - mOld.x + prev.w / 2) / zoom;
      const wy = (stage.scrollTop - mOld.y + prev.h / 2) / zoom;
      stage.scrollLeft = Math.max(0, mNew.x + wx * zoom - w / 2);
      stage.scrollTop = Math.max(0, mNew.y + wy * zoom - h / 2);
    });
    ro.observe(stage);
    return () => ro.disconnect();
  }, [view]);
  const finishingRef = useRef(false);

  const t = STR[ui];
  const themeAutoLabel = systemDark ? t.themeAutoDark : t.themeAutoLight;
  const themeLabel =
    theme === "auto" ? themeAutoLabel : theme === "light" ? t.themeLight : theme === "dark" ? t.themeDark : t.themeContrast;
  const iconLabels: Record<TopicIconId, string> = {
    star: t.iconStar,
    flag: t.iconFlag,
    lightbulb: t.iconLightbulb,
    question: t.iconQuestion,
    book: t.iconBook,
    target: t.iconTarget,
    heart: t.iconHeart,
    people: t.iconPeople,
  };
  const topicColorLabels: Record<TopicColor, string> = { mint: t.topicColorMint, blush: t.topicColorBlush, lavender: t.topicColorLavender, horn: t.topicColorHorn, neutral: t.topicColorNeutral };
  const shapeLabels: Record<"rounded" | "rect" | "pill", string> = {
    rounded: t.shapeRounded,
    rect: t.shapeRect,
    pill: t.shapePill,
  };
  const canShowHint = (id: HintId) => {
    const r = hintStore[id];
    if (r.off) return false;
    return id === "crosslink" ? r.n < 2 : r.n < 3;
  };
  const markWelcome = (kind: WelcomeSeen) => {
    setWelcomeSeen(true);
    try { window.localStorage.setItem(WELCOME_KEY, serializeWelcomeState(kind, new Date().toISOString())); } catch { /* device preference only */ }
  };
  const learnHint = (id: HintId) => {
    // Doing a hinted action (edit a Chủ đề, add a child) also resolves the welcome (ADR 0049).
    if (id === "edit" || id === "child") markWelcome("acted");
    setActiveHint(null);
    setHintStore((st) => (st[id].off ? st : { ...st, [id]: { n: st[id].n, off: true } }));
  };
  const dismissHint = (id: HintId) => learnHint(id);
  const endCrosslinkEpisode = (completed: boolean) => {
    setHintStore((st) => {
      const n = st.crosslink.n + 1;
      return { ...st, crosslink: { n, off: completed || n >= 2 || st.crosslink.off } };
    });
    if (completed) setActiveHint(null);
  };
  const toggleCrosslink = () => {
    if (linkFrom !== null) endCrosslinkEpisode(false);
    setSession(toggleLinkFrom);
  };
  const expandAll = () => {
    let next = map;
    for (const n of map.nodes) if (n.collapsed) next = setCollapsed(next, n.id, false);
    if (next !== map) commit(next);
  };
  const collapseAll = () => {
    let next = map;
    for (const n of map.nodes) if (childrenOf(map, n.id).length) next = setCollapsed(next, n.id, true);
    if (next !== map) commit(next);
    pick(1);
  };
  const expandAllDisabled = !map.nodes.some((n) => n.collapsed && n.level <= maxLevel);
  const collapseAllDisabled =
    getTopic(map, 1)?.collapsed === true || childrenOf(map, 1).length === 0;
  const expandAllReason = expandAllDisabled ? t.alreadyExpanded : null;
  const collapseAllReason = collapseAllDisabled
    ? childrenOf(map, 1).length === 0 ? t.noBranchesYet : t.alreadyCollapsed
    : null;
  const noteLockAttempt = () => {
    if (!locked || lockAttemptedRef.current) return;
    lockAttemptedRef.current = true;
    setLockHintPending(true);
  };
  const activeHintRefLock = activeHint?.id === "lock";
  const toggleLock = () => {
    const flushed = withActiveState(lib, map, active.updatedAt);
    setLibEdited({
      ...flushed,
      entries: flushed.entries.map((e) => (e.id === active.id ? { ...e, locked: !(e.locked === true) } : e)),
    });
    if (locked) {
      if (activeHintRefLock) learnHint("lock");
      setLockHintPending(false);
      lockAttemptedRef.current = false;
    } else {
      setLockSeq((n) => n + 1);
    }
  };
  const trackLevelChange = (v: number) => {
    if (v !== maxLevel) {
      if (activeHint?.id === "level") learnHint("level");
      setMaxLevel(v);
      levelSeqRef.current += 1;
      setLevelHintPending(levelSeqRef.current);
    }
  };
  const chooseMode = (m: LayoutMode) => {
    if (m !== mode) {
      const flushed = withActiveState(lib, map, active.updatedAt);
      setLibEdited(setLibraryEntryLayout(flushed, active.id, m));
      const seq = modeSeq + 1;
      setModeSeq(seq);
      setModeHintPending({ mode: m, seq });
    }
  };
  const resetHints = () => {
    setHintStore(freshHintStore());
    setSuppressedSigs([]);
    setActiveHint(null);
    handledSigRef.current = null;
    // "Show hints again" also brings back the first-open welcome line (ADR 0049).
    try { window.localStorage.removeItem(WELCOME_KEY); } catch { /* preference only */ }
    setWelcomeSeen(false);
  };
  useEffect(() => {
    try {
      localStorage.setItem(HINT_KEY, JSON.stringify(hintStore));
    } catch {
      // Preference only.
    }
  }, [hintStore]);
  useEffect(() => {
    if (editing !== null && prevEditingRef.current === null) setEditSeq((n) => n + 1);
    prevEditingRef.current = editing;
  }, [editing]);
  useEffect(() => {
    if (linkFrom !== null && prevLinkRef.current === null) setArmSeq((n) => n + 1);
    prevLinkRef.current = linkFrom;
  }, [linkFrom]);
  useEffect(() => {
    if (view === "outline" && prevViewRef.current !== "outline") setOutlineSeq((n) => n + 1);
    prevViewRef.current = view;
  }, [view]);
  const secondLangCode = map.langs.find((c) => c !== curLang) ?? null;
  const showSecondLine = (n: Topic): boolean =>
    !!secondLangCode &&
    !!n.text[secondLangCode] &&
    !easyRead &&
    (maxLevel > 1 || n.id === sel);
  const presentLayoutMap = presentation
    ? (() => {
        const idx = Math.min(presentIndex, presentation.steps.length - 1);
        const virtual = presentationVirtualState(presentation.snapshotState, presentation.steps, idx, presentation.scopeRootId);
        const layoutOpts = {
          primaryLang: presentation.lang,
          secondLang: presentation.snapshotState.langs.find((c) => c !== presentation.lang) ?? null,
          showSecondFor: showSecondLine,
        };
        return presentation.mode === "auto"
          ? autoLayout(virtual, presentation.maxLevel, layoutOpts)
          : presentation.mode === "topdown"
            ? topDownLayout(virtual, presentation.maxLevel, layoutOpts)
            : presentation.mode === "balanced"
              ? balancedLayout(virtual, presentation.maxLevel, layoutOpts)
              : presentation.mode === "radial"
                ? radialLayout(virtual, presentation.maxLevel, layoutOpts)
              : virtual;
      })()
    : null;
  const displayMap = presentLayoutMap
    ?? (mode === "auto" || mode === "topdown" || mode === "balanced" || mode === "radial"
      ? (mode === "auto" ? autoLayout : mode === "topdown" ? topDownLayout : mode === "balanced" ? balancedLayout : radialLayout)(map, maxLevel, {
          primaryLang: curLang,
          secondLang: secondLangCode,
          showSecondFor: showSecondLine,
        })
      : map);
  const effectiveMode: LayoutMode = presentation ? presentation.mode : mode;
  const sizeOf = (n: Topic) =>
    topicSize(getTopic(displayMap, n.id) ?? n, mode, {
      primaryLang: curLang,
      secondLang: secondLangCode,
      parentIsRoot: getTopic(displayMap, n.parent)?.parent === 0,
      showSecond: showSecondLine(n),
    });
  const visible = visibleTopics(displayMap, presentation ? presentation.maxLevel : maxLevel);
  const visibleIds = new Set(visible.map((n) => n.id));
  const branchRoles = useMemo(
    () => (presentation ? new Map<number, "in" | "ancestor" | "out">() : branchFocusRoles(map, focusedBranchId)),
    [presentation, map, focusedBranchId],
  );
  const toggleBranchFocus = (id: number) => {
    setFocusedBranchId((cur) => (cur === id ? null : id));
    pick(id);
  };
  const presentStepObj = presentation ? presentation.steps[Math.min(presentIndex, presentation.steps.length - 1)] : null;
  const presentTopicId = presentStepObj?.kind === "topic" ? presentStepObj.topicId : null;
  const presentAtEnd = !!presentation && presentIndex >= presentation.steps.length;
  // ADR 0087 §3 (amended): at the last sibling branch there is no next branch —
  // the button is blocked (aria-disabled, reason at the button) and B is a no-op;
  // only pressing Tiếp at the final step ends the walk.
  const presentAtLastBranch = !!presentation && !presentAtEnd && presentationNextBranchIndex(presentation.snapshotState, presentation.steps, presentIndex, presentation.scopeRootId) >= presentation.steps.length;
  const presentNotesText = (() => {
    if (!presentation || presentTopicId === null) return "";
    const topic = getTopic(presentation.snapshotState, presentTopicId);
    return topic ? (topic.def[presentation.lang] ?? topic.def[presentation.snapshotState.langs[0]] ?? "") : "";
  })();
  const presentChromeShown = !presentation || easyRead || presentChromeVisible;

  // Persist only when the session map actually diverges from the stored
  // entry (selection-only changes keep the stored reference and skip).
  useEffect(() => {
    if (session.map === active.state && libEdited === null) return;
    try {
      const toSave =
        session.map === active.state ? lib : withActiveState(lib, session.map, Date.now());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      localStorage.removeItem(STORAGE_KEY_V1);
    } catch {
      // Storage full or blocked: the maps live on in memory.
    }
  }, [session, lib, libEdited, active.state]);

  useEffect(() => {
    if (railOverride === null) return;
    try {
      localStorage.setItem(RAIL_KEY, railOverride ? "open" : "closed");
    } catch {
      // Preference is a nicety, not data.
    }
  }, [railOverride]);
  useEffect(() => {
    if (railWidthOverride === null) return;
    try {
      localStorage.setItem(RAIL_WIDTH_KEY, String(railWidthOverride));
    } catch {
      // Preference only.
    }
  }, [railWidthOverride]);

  // Offline shell, production builds only (dev keeps HMR uncached).
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register(basePathUrl("/sw.js")).catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  const commit = (next: MapState) => {
    if (locked && !isCollapsedOnlyChange(map, next)) noteLockAttempt();
    if (!isCollapsedOnlyChange(map, next)) setCloudLastErrorKind((k) => (k === "relogin" ? k : null));
    setSession((s) => commitMap(s, next));
  };
  const pomodoroCommitRef = useRef(commit);
  useEffect(() => {
    pomodoroMapRef.current = map;
    pomodoroSelRef.current = sel;
    pomodoroLangRef.current = curLang;
    pomodoroUiRef.current = ui;
    pomodoroLockedRef.current = locked;
    pomodoroCommitRef.current = commit;
    presentationRef.current = presentation;
  });

  // Read-aloud (ADR 0047): stop speech when the selected topic changes,
  // the map locks, or presentation starts.
  const ttsStopKeyRef = useRef("");
  useEffect(() => {
    const key = `${sel}|${locked ? 1 : 0}|${presentation ? 1 : 0}`;
    if (ttsStopKeyRef.current && ttsStopKeyRef.current !== key) {
      featureHandlesRef.current.get("tts")?.runCommand("tts.stop");
    }
    ttsStopKeyRef.current = key;
  }, [sel, locked, presentation]);

  const undo = () => {
    if (locked) {
      noteLockAttempt();
      return;
    }
    setSession(undoSession);
  };

  const redo = () => {
    if (locked) {
      noteLockAttempt();
      return;
    }
    setSession(redoSession);
  };

  // Find-and-replace (PO-FR): one commitMap step via the session wrapper;
  // the topic being edited is excluded there and counted as skipped.
  const findReplaceAll = (query: string, replacement: string, exactMatch: boolean) => {
    const result = replaceAllSession(session, curLang, query, replacement, exactMatch);
    if (result.session !== session) setSession(result.session);
    return result.stats;
  };

  const textOf = (n: Topic | undefined, lang = curLang): string => {
    if (!n) return "";
    return n.text[lang] ?? Object.values(n.text)[0] ?? "";
  };

  const pick = (id: number) => {
    setSession((s) => pickTopic(s, id));
  };

  // Right-click / long-press / Shift+F10 context menu (ADR 0049): select the
  // node first (keeping an existing multi-selection it belongs to), then open
  // the shared floatbar ⋯ command list anchored at the cursor.
  const openCtxMenu = (id: number, x: number, y: number, autoFocus = false, viaGesture = false) => {
    if (viaGesture) learnHint("longpress");
    if (presentation || editing === id) return;
    void probeSystemClip();
    if (ctxMenu && ctxMenu.id === id) {
      closeCtxMenu();
      return;
    }
    if (multi.includes(id) && multi.length > 1) {
      setSession((s) => (s.multi.includes(id) ? { ...s, sel: id } : s));
    } else if (sel !== id) {
      pick(id);
    }
    setTbMenuSel(null);
    setIconPopSel(null);
    setShapePopSel(null);
    setCtxMenu({ id, x, y, autoFocus });
  };

  // Empty-canvas context menu (ADR 0050): same semantics as double-click on
  // empty canvas (child of the selected topic, at the touch point in free mode).
  const openEmptyCtxMenu = (clientX: number, clientY: number) => {
    if (presentation || editing !== null) return;
    void probeSystemClip();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    cancelEmptyLongPress();
    panRef.current = null;
    setCtxMenu(null);
    setTbMenuSel(null);
    setEmptyCtxMenu({ x: clientX, y: clientY, cx: (clientX - rect.left) / zoomRef.current, cy: (clientY - rect.top) / zoomRef.current });
  };

  const addChildAndEdit = (parentId: number, at?: { x: number; y: number }) => {
    setSession((s) => addChildSession(s, parentId, curLang, at));
  };

  // Topic clipboard (ADR 0052): system clipboard plain JSON + in-tab memory fallback.
  const [topicClipText, setTopicClipText] = useState<string | null>(null);
  const topicClip = topicClipText ? parseTopicClipboard(topicClipText) : null;
  const [clipNotice, setClipNotice] = useState<string | null>(null);
  const [sysClipOk, setSysClipOk] = useState(false);
  const probeSystemClip = useCallback(async () => { try { const txt = await navigator.clipboard?.readText(); setSysClipOk(!!(txt && parseTopicClipboard(txt))); } catch { /* permission denied: rely on in-tab memory, no error */ } }, []);
  const canPasteAny = !!topicClip || sysClipOk;
  useEffect(() => { const onFocus = () => void probeSystemClip(); window.addEventListener("focus", onFocus); document.addEventListener("visibilitychange", onFocus); return () => { window.removeEventListener("focus", onFocus); document.removeEventListener("visibilitychange", onFocus); }; }, [probeSystemClip]);
  useEffect(() => { if (!clipNotice) return; const id = setTimeout(() => setClipNotice(null), 4000); return () => clearTimeout(id); }, [clipNotice]);
  const copyTopics = (ids: number[]) => {
    const text = serializeTopicBranch(map, ids.length ? ids : multi);
    if (!text) return;
    setTopicClipText(text);
    try { void navigator.clipboard?.writeText(text).catch(() => {}); } catch { /* in-tab copy still works */ }
  };
  const pasteTopicsTo = async (parentId: number, at?: { x: number; y: number }, insertAfterId?: number) => {
    let payload = topicClip;
    try { const sys = await navigator.clipboard?.readText(); const p = sys ? parseTopicClipboard(sys) : null; if (p) payload = p; } catch { /* use memory */ }
    if (!payload) return;
    if (hasMediaRefs(payload)) setClipNotice(t.mediaNotCopied);
    setSession((sess) => pasteTopicSession(sess, payload!, parentId, at, insertAfterId));
    void probeSystemClip();
  };
  const pasteSiblingOf = (nodeId: number) => { const node = getTopic(map, nodeId); if (!node || node.id === 1) { void pasteTopicsTo(nodeId); return; } void pasteTopicsTo(node.parent, undefined, node.id); };
  const clipRef = useRef({ map, multi, sel, locked });
  useEffect(() => { clipRef.current = { map, multi, sel, locked }; }, [map, multi, sel, locked]);

  const addSiblingAndEdit = (id: number) => {
    setSession((s) => addSiblingSession(s, id, curLang));
  };

  const deleteSelected = () => {
    setSession(deleteSelectedSession);
  };

  // --- Library (Thư viện): switch, create, rename, delete maps ---

  const newMapId = () =>
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
    globalThis.crypto?.randomUUID?.() ?? `map-${Date.now()}`;

  const switchToMap = (id: string) => {
    saveView(lib.activeId);
    if (id === lib.activeId) return;
    markWelcome("acted");
    const flushed = withActiveState(lib, map, active.updatedAt);
    setLibEdited(setActiveLibraryEntry(flushed, id));
  };

  const createFolder = (): string | null => {
    const flushed = withActiveState(lib, map, active.updatedAt);
    if (flushed.folders.length >= MAX_LIBRARY_FOLDERS) return null;
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
    const id = globalThis.crypto?.randomUUID?.() ?? `folder-${Date.now()}`;
    setLibEdited(createLibraryFolder(flushed, id, t.newFolder));
    return id;
  };
  const renameFolder = (id: string, name: string) => {
    setLibEdited(renameLibraryFolder(withActiveState(lib, map, active.updatedAt), id, name));
  };
  const deleteFolder = (id: string) => {
    setLibEdited(removeLibraryFolder(withActiveState(lib, map, active.updatedAt), id));
  };
  const moveEntryToFolder = (entryId: string, folderId: string | null) => {
    setLibEdited(moveLibraryEntry(withActiveState(lib, map, active.updatedAt), entryId, folderId));
  };

  const createMap = () => {
    markWelcome("acted");
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
    const flushed = withActiveState(lib, map, Date.now());
    const entry = {
      id: newMapId(),
      name: ui === "vi" ? "Bản đồ mới" : "New map",
      // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
      updatedAt: Date.now(),
      state: blankState(curLang),
      folderId: null,
    };
    setLibEdited(addLibraryEntry(flushed, entry));
  };

  // External-AI import (ADR 0067): preview already validated in JsonPanel;
  // saving creates a NEW library map — current map untouched, never auto-saved.
  const saveExternalAi = (raw: string, folderId: string | null = null): boolean => {
    let state: ReturnType<typeof parseMindmapDetailed>["state"];
    try {
      state = parseMindmapTextDetailed(raw).state;
    } catch (err) {
      ioFeedback(t.extAiInvalid.replace("{detail}", err instanceof Error ? err.message : String(err)) + " " + t.extAiInvalidHelp, true);
      return false;
    }
    const name = mapTitle(state);
    const entry = {
      id: newMapId(),
      name,
      // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
      updatedAt: Date.now(),
      state,
      folderId,
    };
    const flushed = withActiveState(lib, map, active.updatedAt);
    setLibEdited(addLibraryEntry(flushed, entry));
    ioFeedback(t.extAiSaved.replace("{name}", name), false);
    return true;
  };

  const createMapFromTemplate = async (templateId: string) => {
    try {
    const { loadTemplateBody, templateIndexEntry } = await import("@/lib/templates/templates");
    const entry_meta = templateIndexEntry(templateId);
    if (!entry_meta) return;
    const body = await loadTemplateBody(templateId);
    const { buildMapStateFromTemplate } = await import("@/lib/templates/build");
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
    const flushed = withActiveState(lib, map, Date.now());
    const entry = {
      id: newMapId(),
      name: entry_meta.name[ui],
      // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
      updatedAt: Date.now(),
      state: buildMapStateFromTemplate(body, ui),
      folderId: null,
    };
    setLibEdited(addLibraryEntry(flushed, entry));
    markWelcome("acted");
    } catch {
      ioFeedback(t.templateCreateError, true);
    }
  };

  const saveCurrentAsUserTemplate = () => {
    const name = window.prompt(t.saveTemplateNamePrompt, textOf(map.nodes.find((n) => n.parent === 0) ?? map.nodes[0]) || active.name);
    if (name === null) return;
    if (!name.trim()) { ioFeedback(t.templateNameRequired, true); return; }
    const candidate = snapshotAsUserTemplate(map, name, `ut-${Date.now()}`, Date.now()); // eslint-disable-line react-hooks/purity -- event-handler timestamp/id, not render
    const check = checkUserTemplateSave(userTemplates, candidate);
    if (!check.ok) {
      ioFeedback(check.reason === "topics" ? t.templateTooManyTopics : check.reason === "count" ? t.templateShelfFull : check.reason === "name" ? t.templateNameRequired : t.templateTooManyTopics, true);
      return;
    }
    const next = [...userTemplates, candidate];
    if (!saveUserTemplatesToStorage(window.localStorage, next)) { ioFeedback(t.templateNoSpace, true); return; }
    setUserTemplates(next);
    ioFeedback(t.templateSaved.replace("{name}", candidate.name), false);
  };

  const createMapFromUserTemplate = (templateId: string) => {
    const tpl = userTemplates.find((x) => x.id === templateId);
    if (!tpl) return;
    try {
      const flushed = withActiveState(lib, map, Date.now()); // eslint-disable-line react-hooks/purity -- event-handler timestamp, not render
      const entry = {
        id: newMapId(), // eslint-disable-line react-hooks/purity -- event-handler id, not render
        name: tpl.name,
        updatedAt: Date.now(), // eslint-disable-line react-hooks/purity -- event-handler timestamp, not render
        state: buildMapStateFromUserTemplate(tpl, ui),
        folderId: null,
      };
      setLibEdited(addLibraryEntry(flushed, entry));
      markWelcome("acted");
    } catch {
      ioFeedback(t.templateCreateError, true);
    }
  };

  const renameMap = (id: string, name: string) => {
    const flushed = withActiveState(lib, map, active.updatedAt);
    setLibEdited(renameLibraryEntry(flushed, id, name));
  };

  const restoreMap = (id: string) => {
    const flushed = withActiveState(lib, map, active.updatedAt);
    const entry = flushed.entries.find((e) => e.id === id);
    setLibEdited(restoreLibraryEntry(flushed, id));
    setTrashToast(null);
    setPomodoroToast(t.restoredToast.replace("{name}", entry?.name ?? ""));
    if (pomodoroToastTimerRef.current !== null) window.clearTimeout(pomodoroToastTimerRef.current);
    pomodoroToastTimerRef.current = window.setTimeout(() => setPomodoroToast(null), 6000);
  };

  const restoreExpiringMaps = () => {
    const flushed = withActiveState(lib, map, active.updatedAt);
    const { lib: next, restoredIds } = restoreExpiringTrash(flushed, Date.now());
    if (!restoredIds.length) return;
    setLibEdited(next);
    setTrashToast(null);
    setPomodoroToast(t.restoreExpiringDone.replace("{n}", String(restoredIds.length)));
    if (pomodoroToastTimerRef.current !== null) window.clearTimeout(pomodoroToastTimerRef.current);
    pomodoroToastTimerRef.current = window.setTimeout(() => setPomodoroToast(null), 6000);
  };

  const purgeMapForever = (id: string) => {
    const entry = lib.entries.find((e) => e.id === id);
    if (!entry) return;
    const flushed = withActiveState(lib, map, active.updatedAt);
    setLibEdited(removeLibraryEntry(flushed, id));
    void deleteCloudLink(id);
    try { window.localStorage.removeItem(`kwanmind.history.v1:${id}`); } catch { /* ignore */ }
    setCloudRecords((prev) => { const next = { ...prev }; delete next[id]; return next; });
    if (trashToast?.id === id) setTrashToast(null);
  };

  const purgeAllTrashForever = () => {
    const flushed = withActiveState(lib, map, active.updatedAt);
    const { lib: next, purgedIds } = purgeAllTrash(flushed);
    if (!purgedIds.length) return;
    setLibEdited(next);
    for (const pid of purgedIds) {
      void deleteCloudLink(pid);
      try { window.localStorage.removeItem(`kwanmind.history.v1:${pid}`); } catch { /* ignore */ }
    }
    setCloudRecords((prev) => { const copy = { ...prev }; for (const pid of purgedIds) delete copy[pid]; return copy; });
    if (trashToast && purgedIds.includes(trashToast.id)) setTrashToast(null);
  };

  const deleteMap = (id: string) => {
    const entry = lib.entries.find((e) => e.id === id);
    if (!entry || entry.trashedAt) return;
    if (!window.confirm(t.deleteMapConfirm.replace("{name}", entry.name).replace("{expiry}", new Date(Date.now() + TRASH_RETENTION_MS).toLocaleDateString(ui === "vi" ? "vi-VN" : "en-US")))) return;
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
    const now = Date.now();
    const flushed = id === lib.activeId ? withActiveState(lib, map, now) : withActiveState(lib, map, active.updatedAt);
    let next = trashLibraryEntry(flushed, id, now);
    if (liveEntries(next).length === 0) {
      // Floor (ADR 0053 #9): keep ≥1 live Bản đồ by opening a fresh blank.
      const blank = { id: newMapId(), name: ui === "vi" ? "Bản đồ mới" : "New map", updatedAt: now, state: blankState(curLang), folderId: null };
      next = addLibraryEntry(next, blank);
    }
    setLibEdited(next);
    setTrashToast({ id, name: entry.name });
    if (trashToastTimerRef.current !== null) window.clearTimeout(trashToastTimerRef.current);
    trashToastTimerRef.current = window.setTimeout(() => setTrashToast(null), 8000);
  };

  const guardFinishing = () => {
    finishingRef.current = true;
    window.setTimeout(() => {
      finishingRef.current = false;
    }, 0);
  };

  const finishEdit = () => {
    if (editing === null || finishingRef.current) return;
    guardFinishing();
    setSession((s) => finishEditSession(s, curLang));
  };

  const resizeEdit = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = "auto";
    const max = Number.parseFloat(getComputedStyle(el).maxHeight);
    const target = Number.isFinite(max) && max > 0 ? Math.min(el.scrollHeight, max) : el.scrollHeight;
    el.style.height = `${target}px`;
  };

  useEffect(() => {
    resizeEdit(editRef.current);
  }, [editText, editing]);

  useEffect(() => {
    if (editing === null) return;
    const el = editRef.current;
    if (!el) return;
    if (document.activeElement !== el) el.focus({ preventScroll: true });
    if (editSelectAll) {
      el.select();
    } else {
      const end = el.value.length;
      try {
        el.setSelectionRange(end, end);
      } catch {
        // Selection is a nicety when the field is not focusable.
      }
    }
    resizeEdit(el);
  }, [editing, editSelectAll]);

  useEffect(() => {
    if (editing === null) return;
    const stage = stageRef.current;
    const nodeEl = document.querySelector(`[data-node-id="${editing}"]`) as HTMLElement | null;
    if (!stage || !nodeEl) return;
    const rect = nodeEl.getBoundingClientRect();
    const stageRect = stage.getBoundingClientRect();
    const visibleBottom = kbInset > 0 ? vvBottom : stageRect.bottom;
    const bottomLimit = Math.min(stageRect.bottom, visibleBottom) - 12;
    if (rect.bottom > bottomLimit) {
      stage.scrollTop += rect.bottom - bottomLimit;
    } else if (rect.top < stageRect.top + 8) {
      stage.scrollTop -= stageRect.top + 8 - rect.top;
    }
    // editText included: the auto-growing textarea can push the node's
    // bottom back under the keyboard as the person types.
  }, [editing, kbInset, vvBottom, editText]);

  const openPalette = () => {
    if (editing !== null) finishEdit();
    if (defFocused && document.activeElement?.tagName === "TEXTAREA") {
      (document.activeElement as HTMLElement).blur();
    }
    setLibOpen(false);
    closeMore();
    setIconPopSel(null);
    setTbMenuSel(null);
    setFrOpen(false);
    setPaletteOpen(true);
  };

  // Locked maps: find-and-replace stays visible as a blocked button
  // (Nút bị chặn, GLOSSARY) but never opens the panel; focus mode and
  // presentation keep the command absent like the other editors.
  const openFindReplace = (opener?: HTMLElement | null, focusField: "find" | "replace" = "find") => {
    if (locked || focusMode || presentation) return;
    setFrFocusField(focusField);
    if (opener) frReturnRef.current = opener;
    else if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
      frReturnRef.current = document.activeElement;
    }
    setPaletteOpen(false);
    setFrOpen(true);
  };

  const closeFindReplace = () => {
    setFrOpen(false);
    frReturnRef.current?.focus();
  };

  const pokePresentChrome = () => {
    setPresentChromeVisible(true);
    if (presentChromeTimerRef.current !== null) window.clearTimeout(presentChromeTimerRef.current);
    presentChromeTimerRef.current = window.setTimeout(() => setPresentChromeVisible(false), 3000);
  };

  const goPresentStep = (next: number) => {
    const sess = presentationRef.current;
    if (!sess) return;
    setPresentIndex(Math.max(0, Math.min(sess.steps.length, next)));
    setPresentNotesOn(false); // notes are per-step (Ghi chú người trình bày); never leak to next step
    pokePresentChrome();
  };

  const goPresentNextBranch = () => {
    const sess = presentationRef.current;
    if (!sess) return;
    const idx = presentationNextBranchIndex(sess.snapshotState, sess.steps, presentIndex, sess.scopeRootId);
    if (idx >= sess.steps.length) return; // last branch: blocked no-op, never ends the walk
    goPresentStep(idx);
  };

  const exitPresentation = () => {
    const sess = presentationRef.current;
    if (!sess) return;
    // ADR 0087 section 4: remember last topic step per map+scope, session-only.
    const lastStep = sess.steps[Math.min(presentIndex, sess.steps.length - 1)];
    presentResumeRef.current.set(
      `${active.id}:${sess.scopeRootId ?? "all"}`,
      lastStep?.kind === "topic" ? lastStep.topicId : null,
    );
    presentationRef.current = null;
    presentAnimTokenRef.current += 1;
    setPresentation(null);
    setPresentNotesOn(false);
    if (document.fullscreenElement) {
      try {
        void document.exitFullscreen().catch(() => undefined);
      } catch {
        // Already leaving fullscreen; state restore continues regardless.
      }
    }
    const r = sess.restore;
    zoomRef.current = r.zoom;
    setZoomLevel(r.zoom);
    setSession((s) => ({ ...s, sel: r.sel, multi: r.multi, editing: null, editDraft: "" }));
    setView(r.view);
    setFocusMode(r.focusMode);
    setRailOverride(r.railOpen);
    setUiOverride(r.ui);
    setCurSel(r.curSel);
    presentRestoreScrollRef.current = r.view === "map" ? { left: r.scrollLeft, top: r.scrollTop } : null;
  };

  const handlePresentKey = (e: KeyboardEvent) => {
    const sess = presentationRef.current;
    if (!sess) return;
    pokePresentChrome();
    if (e.key === "Escape") {
      e.preventDefault();
      // Leaving browser fullscreen (Esc) stays in presentation in-app; a second Esc (non-fullscreen) exits.
      if (document.fullscreenElement) {
        try { void document.exitFullscreen().catch(() => undefined); } catch { exitPresentation(); }
        return;
      }
      exitPresentation();
      return;
    }
    const ae = document.activeElement as HTMLElement | null;
    if (
      (e.key === " " || e.key === "Enter") &&
      ae &&
      (ae.dataset?.kmPresentExit !== undefined || ae.dataset?.kmPresentAgain !== undefined)
    ) {
      return;
    }
    if (e.key === "ArrowRight" || e.key === "PageDown" || e.key === " " || e.key === "Enter") {
      e.preventDefault();
      goPresentStep(presentIndex + 1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      goPresentStep(presentIndex - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      goPresentStep(0);
    } else if (e.key === "End") {
      e.preventDefault();
      goPresentStep(sess.steps.length - 1);
    } else if ((e.key === "b" || e.key === "B") && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault();
      goPresentNextBranch();
    } else if ((e.key === "n" || e.key === "N") && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const step = sess.steps[Math.min(presentIndex, sess.steps.length - 1)];
      if (step.kind === "topic") {
        const topic = getTopic(sess.snapshotState, step.topicId);
        const def = topic ? (topic.def[sess.lang] ?? topic.def[sess.snapshotState.langs[0]] ?? "").trim() : "";
        void def; setPresentNotesOn((v) => !v);
      }
    }
  };

  // Keyboard editing of topics (mockup Shortcuts table).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (presentation) {
        handlePresentKey(e);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (paletteOpen) setPaletteOpen(false);
        else openPalette();
        return;
      }
      const target = e.target as HTMLElement | null;
      // Ctrl/Cmd+F opens Find & Replace, Ctrl/Cmd+H straight on Replace.
      // Not while editing/typing in a field (browser find/print stay);
      // inside the panel itself its own capture handler moves focus.
      if (
        (e.metaKey || e.ctrlKey) && !e.altKey && !locked && !focusMode &&
        editing === null &&
        !target?.closest("textarea, input, select, [contenteditable='true']")
      ) {
        const k = e.key.toLowerCase();
        if (k === "f" || k === "h") {
          e.preventDefault();
          openFindReplace(null, k === "h" ? "replace" : "find");
          return;
        }
      }
      if (
        editing !== null ||
        (target?.closest("textarea, input, select, [contenteditable='true']") &&
          !(e.key === "Escape" && target?.closest(".km-libsearch")))
      ) {
        return;
      }
      const inStage = Boolean(target?.closest("[data-km-stage]"));
      if (locked && (e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === "z" || e.key.toLowerCase() === "y")) {
        e.preventDefault();
        noteLockAttempt();
        return;
      }
      if (
        locked &&
        inStage &&
        (e.key === "Tab" || e.key === "Enter" || e.key === "Delete" || e.key === "Backspace" ||
          ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "l"))
      ) {
        if (e.key === "Tab" || e.key === "Enter") e.preventDefault();
        noteLockAttempt();
        return;
      }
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
      // Topic copy/paste (ADR 0052): editing/input guard above already returned, so text copy wins there.
      if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === "c" || e.key.toLowerCase() === "v") && view === "map" && !presentation) {
        const pasteAsSiblingKey = e.key.toLowerCase() === "v" && !e.shiftKey; // ADR 0052 amended: plain V pastes as sibling, Shift+V as child
        e.preventDefault();
        const cur = clipRef.current;
        if (e.key.toLowerCase() === "c") {
          const text = serializeTopicBranch(cur.map, cur.multi.length ? cur.multi : [cur.sel]);
          if (text) { setTopicClipText(text); try { void navigator.clipboard?.writeText(text).catch(() => {}); } catch { /* memory fallback */ } }
        } else if (!cur.locked) {
          void (async () => {
            let payload = topicClip;
            try { const sys = await navigator.clipboard?.readText(); const pp = sys ? parseTopicClipboard(sys) : null; if (pp) payload = pp; } catch { /* memory */ }
            if (payload) { if (hasMediaRefs(payload)) setClipNotice(t.mediaNotCopied); const selNode = getTopic(cur.map, cur.sel); const asSibling = pasteAsSiblingKey && selNode && selNode.id !== 1; setSession((sess) => pasteTopicSession(sess, payload!, asSibling ? selNode!.parent : cur.sel, undefined, asSibling ? selNode!.id : undefined)); void probeSystemClip(); }
          })();
        }
        return;
      }
      if (e.key === "Escape" && lassoRef.current?.active) {
        lassoRef.current = null;
        setLassoRect(null);
        return;
      }
      if (e.key === "Escape" && paletteOpen) {
        setPaletteOpen(false);
        return;
      }
      if (e.key === "Escape" && frOpen) {
        closeFindReplace();
        return;
      }
      if (e.key === "Escape" && libOpen) {
        setLibOpen(false);
        focusLibOpener();
        return;
      }
      if (e.key === "Escape" && layoutOpen) {
        setLayoutOpen(false);
        return;
      }
      if (e.key === "Escape" && displayOpen) {
        setMorePage("more");
        requestAnimationFrame(() => displayRowRef.current?.focus());
        return;
      }
      if (e.key === "Escape" && moreOpen) {
        setMorePage(null);
        moreBtnRef.current?.focus();
        return;
      }
      if (e.key === "Escape" && ioOpen) {
        setIoOpen(false);
        focusCloudBtn();
        return;
      }
      if (e.key === "Escape" && ctxMenu) {
        const id = ctxMenu.id;
        setCtxMenu(null);
        document.querySelector<HTMLElement>(`[data-node-id="${id}"]`)?.focus();
        return;
      }
      if (e.key === "Escape" && emptyCtxMenu) {
        setEmptyCtxMenu(null);
        stageRef.current?.focus();
        return;
      }
      if (e.key === "Escape" && tbMenuOpen) {
        setTbMenuSel(null);
        tbBtnRef.current?.focus();
        return;
      }
      if (e.key === "Escape" && iconPopOpen) {
        setIconPopSel(null);
        return;
      }
      if (e.key === "Escape" && cloudConfirm) {
        cloudConfirm.resolve(false);
        setCloudConfirm(null);
        return;
      }
      if (e.key === "Escape" && guideOpen) {
        setGuideOpen(false);
        guideBtnRef.current?.focus();
        return;
      }
      if (e.key === "Escape" && railOpen) {
        setRailOpen(false);
        return;
      }
      if (e.key === "Escape" && focusedBranchId !== null) {
        setFocusedBranchId(null);
        return;
      }
      if (e.key === "Escape" && focusMode) {
        setFocusMode(false);
        return;
      }
      if (e.key === "?" && !focusMode) {
        setGuideOpen(true);
        return;
      }
      // Branch focus (PO-BF): F toggles on the selection; Cmd/Ctrl+. is the
      // desktop alias. Plain F only outside edit mode (guarded above).
      if (
        ((e.key.toLowerCase() === "f" && !e.metaKey && !e.ctrlKey && !e.altKey) ||
          (e.key === "." && (e.metaKey || e.ctrlKey))) &&
        view === "map" && !paletteOpen && !frOpen && !libOpen && !displayOpen &&
        !moreOpen && !tbMenuOpen && !iconPopOpen && !guideOpen && !cloudConfirm
      ) {
        e.preventDefault();
        setFocusedBranchId((cur) => (cur === sel ? null : sel));
        return;
      }
      if (
        ((e.shiftKey && e.key === "F10") || e.key === "ContextMenu") &&
        view === "map" &&
        inStage &&
        !ctxMenu
      ) {
        e.preventDefault();
        const el = document.querySelector<HTMLElement>(`[data-node-id="${sel}"]`);
        const r = el?.getBoundingClientRect();
        openCtxMenu(sel, r ? r.right : 16, r ? r.top : 16, true, true);
        return;
      }
      if (!inStage && view !== "map") return;
      if (
        e.key === "F2" &&
        view === "map" &&
        !paletteOpen &&
        !frOpen &&
        !libOpen &&
        !displayOpen &&
        !moreOpen &&
        !tbMenuOpen &&
        !iconPopOpen &&
        !guideOpen &&
        !cloudConfirm
      ) {
        e.preventDefault();
        setSession((s) => beginEditSession(s, s.sel, curLang));
      } else if (
        view === "map" && inStage &&
        (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") &&
        !e.metaKey && !e.ctrlKey && !e.altKey
      ) {
        e.preventDefault();
        setSession((s) => pickTopic(s, treeNavTarget(s.map, s.sel, e.key as "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown")));
      } else if (e.key === "Tab") {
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
        toggleCrosslink();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // Handlers close over the current map/selection by design.
  }, [editing, sel, view, curLang, libOpen, displayOpen, focusMode, moreOpen, railOpen, iconPopOpen, paletteOpen, frOpen, tbMenuOpen, ctxMenu, emptyCtxMenu, cloudConfirm, guideOpen, locked, presentation, presentIndex, ioOpen, focusedBranchId, layoutOpen]);

  const posOf = (n: Topic): { x: number; y: number } => {
    const shown = getTopic(displayMap, n.id) ?? n;
    if (drag && drag.ids.includes(n.id)) {
      return { x: shown.x + drag.dx, y: shown.y + drag.dy };
    }
    return { x: shown.x, y: shown.y };
  };

  const sizedVisible = visible.map((n) => {
    const p = posOf(n);
    const s = sizeOf(n);
    return { x: p.x, y: p.y, width: s.width, height: s.height };
  });
  const treeBounds = boundsOfSized(sizedVisible);
  // PO-CV1: fit frames the whole visible tree on both axes inside the
  // safe insets (pure fitView in lib; the browser only measures/applies).
  // Applied on first load above 480px and by the Fit command at every
  // width; ≤480px first load keeps PO-M5 (zoom 1.0 anchored on the root)
  // unless PO-MB3 sends a large tree to the outline first.
  const canvasW = Math.max(320, ...sizedVisible.map((n) => n.x + n.width + 40));
  // While editing, the canvas grows by the keyboard inset (PO-MB4): the
  // fixed 80px bottom padding alone cannot scroll a bottom-edge node fully
  // above a tall virtual keyboard, so the extra room is scrollable space.
  // ADR 0055: the two-row narrow dock (~120px + wrapper padding) overlays the
  // stage bottom, so narrow canvases need extra bottom scroll room or the
  // lowest nodes can never be scrolled clear of the dock.
  // Narrow: the mobile floatbar docks above the dock (ADR 0060), so scroll room must clear both overlays.
  const canvasBottomPad = dockH + 16 + (narrow480 ? 64 : 0);
  const canvasH =
    Math.max(320, ...sizedVisible.map((n) => n.y + n.height + canvasBottomPad)) +
    (editing !== null ? kbInset : 0);

  const [minimapHintSeen, setMinimapHintSeen] = useState(false);
  const minimapShow = view === "map" && shouldShowMinimap({
    treeBounds, stageW: stageView.w, stageH: stageView.h,
    viewportWidth: typeof window !== "undefined" ? window.innerWidth : 1024,
    zoom: zoomLevel, presenting: !!presentation, editing: editing !== null,
  });
  const minimap = (() => {
    if (!minimapShow || !treeBounds) return null;
    const z = zoomLevel;
    const mgn = { x: Math.max(0, (stageView.w - canvasW * z) / 2), y: Math.max(0, (stageView.h - canvasH * z) / 2) };
    const viewportMap = {
      x: (stageView.x - mgn.x) / z, y: (stageView.y - mgn.y) / z,
      width: stageView.w / z, height: stageView.h / z,
    };
    const model = minimapModel(
      visible.map((n, i) => ({ id: n.id, ...sizedVisible[i], color: normalizeTopicColor(n.color), role: branchRoles.get(n.id) ?? "in" })),
      treeBounds, viewportMap,
    );
    return { model, left: stageView.x + stageView.w - model.width - 16, top: stageView.y + 8 };
  })();
  const panMinimapTo = (clientX: number, clientY: number, el: Element) => {
    const stage = stageRef.current;
    if (!stage || !treeBounds || !minimap) return;
    const r = el.getBoundingClientRect();
    const pt = minimapPointToMap(clientX - r.left, clientY - r.top, treeBounds, minimap.model);
    const mgn = marginFor(stage.clientWidth, stage.clientHeight);
    stage.scrollLeft = Math.max(0, mgn.x + pt.x * zoomLevel - stage.clientWidth / 2);
    stage.scrollTop = Math.max(0, mgn.y + pt.y * zoomLevel - stage.clientHeight / 2);
    setMinimapHintSeen(true);
  };
  const lastFitZoomRef = useRef<number | null>(null);
  const applyFitToStage = (stage: HTMLDivElement) => {
    if (!treeBounds) return;
    const fit = fitView(treeBounds, { width: stage.clientWidth, height: stage.clientHeight }, { left: FIT_INSETS.left, top: FIT_INSETS.top, right: FIT_INSETS.right, bottom: dockHRef.current + 16 });
    lastFitZoomRef.current = fit.zoom;
    zoomRef.current = fit.zoom;
    pendingScrollRef.current = {
      wx: treeBounds.x + treeBounds.width / 2,
      wy: treeBounds.y + treeBounds.height / 2,
      anchorX: fit.centerX,
      anchorY: fit.centerY,
    };
    setZoomLevel(fit.zoom);
    // When the zoom value is unchanged the zoom effect never runs; apply
    // the pending scroll on the next frame if it is still waiting.
    window.requestAnimationFrame(() => {
      const pend = pendingScrollRef.current;
      if (pend && stageRef.current === stage) {
        const m = marginFor(stage.clientWidth, stage.clientHeight);
        stage.scrollLeft = Math.max(0, m.x + pend.wx * fit.zoom - pend.anchorX);
        stage.scrollTop = Math.max(0, m.y + pend.wy * fit.zoom - pend.anchorY);
        pendingScrollRef.current = null;
      }
    });
  };

  // PO4 mobile default: on narrow-but-not-phone widths (481–899px) the
  // first load frames only Chủ đề gốc + its direct children (cấp 1) at a
  // readable zoom (capped 1.0), never the whole tree tiny; "Vừa khung"
  // stays the explicit fit-all command. ≤480px keeps PO-M5 exactly.
  const applyRootLevelFit = (stage: HTMLDivElement) => {
    const rootIds = new Set(visible.filter((n) => n.parent === 0).map((n) => n.id));
    if (!rootIds.size) return false;
    const subset = sizedVisible.filter((_, i) => {
      const n = visible[i];
      return n.parent === 0 || (n.parent !== undefined && rootIds.has(n.parent));
    });
    const bounds = boundsOfSized(subset);
    if (!bounds) return false;
    const fit = fitView(bounds, { width: stage.clientWidth, height: stage.clientHeight }, { left: FIT_INSETS.left, top: FIT_INSETS.top, right: FIT_INSETS.right, bottom: dockHRef.current + 16 });
    const zoom = Math.min(1, Math.max(FIT_MIN_ZOOM, fit.zoom));
    lastFitZoomRef.current = null;
    zoomRef.current = zoom;
    setZoomLevel(zoom);
    pendingScrollRef.current = { wx: bounds.x + bounds.width / 2, wy: bounds.y + bounds.height / 2, anchorX: fit.centerX, anchorY: fit.centerY };
    window.requestAnimationFrame(() => {
      const pend = pendingScrollRef.current;
      if (pend && stageRef.current === stage) {
        const m = marginFor(stage.clientWidth, stage.clientHeight);
        stage.scrollLeft = Math.max(0, m.x + pend.wx * zoom - pend.anchorX);
        stage.scrollTop = Math.max(0, m.y + pend.wy * zoom - pend.anchorY);
        pendingScrollRef.current = null;
      }
    });
    return true;
  };

  // Switching to Balanced frames the tree once (ADR 0034): the new
  // arrangement has never been seen, so fit it like a first load.
  const balancedFitSeqRef = useRef(0);
  useEffect(() => {
    if ((mode !== "balanced" && mode !== "radial") || !modeHintPending || modeHintPending.mode !== mode) return;
    if (balancedFitSeqRef.current === modeHintPending.seq) return;
    balancedFitSeqRef.current = modeHintPending.seq;
    const stage = stageRef.current;
    if (stage) applyFitToStage(stage);
    // applyFitToStage reads the current render's treeBounds; modeHintPending
    // only changes via chooseMode, which flips mode in the same commit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, modeHintPending]);

  // ADR 0076: toggling the Thư viện sidebar on wide screens changes the stage
  // width (push layout), so a view still sitting at the last Fit zoom re-fits
  // with the 24px FIT_INSETS. A manually zoomed/panned view is left alone, and
  // plain viewport resizes keep the PO-CV4 centre-preserve behaviour above.
  const prevLibOpenRef = useRef(libOpen);
  useEffect(() => {
    const was = prevLibOpenRef.current;
    prevLibOpenRef.current = libOpen;
    if (was === libOpen || typeof window === "undefined" || !window.matchMedia("(min-width: 901px)").matches) return;
    if (view !== "map" || presentation) return;
    const lastFit = lastFitZoomRef.current;
    if (lastFit === null || Math.abs(zoomRef.current - lastFit) > 1e-6) return;
    const stage = stageRef.current;
    if (stage) applyFitToStage(stage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [libOpen]);

  const animatePresentationTo = (targetZoom: number, targetX: number, targetY: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const token = ++presentAnimTokenRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setPresentAnimMs(reduced ? 0 : 450);
    if (reduced) {
      zoomRef.current = targetZoom;
      setZoomLevel(targetZoom);
      stage.scrollLeft = Math.max(0, targetX);
      stage.scrollTop = Math.max(0, targetY);
      return;
    }
    const fromZoom = zoomRef.current;
    const fromX = stage.scrollLeft;
    const fromY = stage.scrollTop;
    // eslint-disable-next-line react-hooks/purity -- animation start timestamp, same pattern as pinch suppression below
    const t0 = performance.now();
    const frame = (now: number) => {
      if (presentAnimTokenRef.current !== token) return;
      const p = Math.min(1, (now - t0) / 450);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      const z = fromZoom + (targetZoom - fromZoom) * e;
      zoomRef.current = z;
      setZoomLevel(z);
      stage.scrollLeft = Math.max(0, fromX + (targetX - fromX) * e);
      stage.scrollTop = Math.max(0, fromY + (targetY - fromY) * e);
      if (p < 1) window.requestAnimationFrame(frame);
    };
    window.requestAnimationFrame(frame);
  };

  const framePresentationStep = (index: number) => {
    const sess = presentationRef.current;
    const stage = stageRef.current;
    if (!sess || !stage) return;
    const step = sess.steps[Math.min(index, sess.steps.length - 1)];
    let bounds: { x: number; y: number; width: number; height: number } | null = null;
    if (step.kind === "overview") {
      bounds = boundsOfSized(sizedVisible);
    } else {
      const ids = new Set<number>([step.topicId]);
      const topic = getTopic(displayMap, step.topicId);
      if (topic?.parent) ids.add(topic.parent);
      for (const n of visible) if (n.parent === step.topicId) ids.add(n.id);
      bounds = boundsOfSized(sizedVisible.filter((_, i) => ids.has(visible[i].id)));
    }
    if (!bounds) return;
    const insets = {
      left: FIT_INSETS.left + 48,
      top: FIT_INSETS.top + 48,
      right: FIT_INSETS.right + 48,
      bottom: FIT_INSETS.bottom + 48,
    };
    const fit = fitView(bounds, { width: stage.clientWidth, height: stage.clientHeight }, insets);
    const zoom = Math.min(2, Math.max(FIT_MIN_ZOOM, fit.zoom)); // ADR 0071: fit floor, not manual 0.3
    const m = marginFor(stage.clientWidth, stage.clientHeight);
    animatePresentationTo(
      zoom,
      m.x + (bounds.x + bounds.width / 2) * zoom - fit.centerX,
      m.y + (bounds.y + bounds.height / 2) * zoom - fit.centerY,
    );
  };

  const frameBranch = (id: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const roles = branchFocusRoles(map, id);
    const ids = new Set<number>([id]);
    for (const [nid, role] of roles) if (role !== "out") ids.add(nid);
    const bounds = boundsOfSized(sizedVisible.filter((_, i) => ids.has(visible[i].id)));
    if (!bounds) return;
    const fit = fitView(bounds, { width: stage.clientWidth, height: stage.clientHeight }, {
      left: FIT_INSETS.left + 48, top: FIT_INSETS.top + 48, right: FIT_INSETS.right + 48, bottom: FIT_INSETS.bottom + 48,
    });
    const zoom = Math.min(2, Math.max(FIT_MIN_ZOOM, fit.zoom));
    const m = marginFor(stage.clientWidth, stage.clientHeight);
    animatePresentationTo(zoom, m.x + (bounds.x + bounds.width / 2) * zoom - fit.centerX, m.y + (bounds.y + bounds.height / 2) * zoom - fit.centerY);
  };

  // ADR 0071: activating branch focus also moves the camera to frame the branch.
  useEffect(() => {
    if (focusedBranchId !== null && !presentation) frameBranch(focusedBranchId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedBranchId]);

  const enterPresentation = (scope?: { rootId: number | null; kind: PresentationSession["scopeKind"] }) => {
    if (presentationRef.current) return;
    const scopeRootId = scope?.rootId ?? null;
    const scopeKind = scope?.kind ?? "whole";
    const stage = stageRef.current;
    const collapsedAtEntry = map.nodes.filter((n) => n.collapsed).map((n) => n.id);
    const sess: PresentationSession = {
      snapshotState: cloneState(map),
      maxLevel,
      collapsedAtEntry,
      lang: curLang,
      steps: buildPresentationSteps(map, maxLevel, new Set(collapsedAtEntry), scopeRootId),
      scopeRootId,
      scopeKind,
      mode,
      restore: {
        zoom: zoomLevel,
        scrollLeft: stage?.scrollLeft ?? 0,
        scrollTop: stage?.scrollTop ?? 0,
        sel,
        multi: [...multi],
        view,
        focusMode,
        railOpen,
        ui,
        curSel,
      },
    };
    setLibOpen(false);
    closeMore();
    setGuideOpen(false);
    setPaletteOpen(false);
    setIconPopSel(null);
    setTbMenuSel(null);
    setRailOverride(false);
    presentationRef.current = sess;
    setPresentation(sess);
    setPresentIndex(
      presentationResumeIndex(
        sess.snapshotState,
        sess.steps,
        presentResumeRef.current.get(`${active.id}:${scopeRootId ?? "all"}`) ?? null,
        sel ?? null,
        scopeRootId,
      ),
    ); // ADR 0087 section 4 resume, then ADR 0071 selected topic
    setPresentNotesOn(false);
    setPresentChromeVisible(true);
    setView("map");
    try {
      const pending = stage?.requestFullscreen?.() as Promise<void> | undefined;
      pending?.catch(() => undefined);
    } catch {
      // No fullscreen here: the in-app stage below is the silent fallback.
    }
  };

  useEffect(() => {
    if (presentation) framePresentationStep(presentIndex);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presentation, presentIndex]);

  useEffect(() => {
    if (!presentation) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- show the bar immediately on entry, then the 3s timer owns it
    pokePresentChrome();
    const poke = () => pokePresentChrome();
    window.addEventListener("pointermove", poke);
    window.addEventListener("pointerdown", poke);
    return () => {
      window.removeEventListener("pointermove", poke);
      window.removeEventListener("pointerdown", poke);
      if (presentChromeTimerRef.current !== null) window.clearTimeout(presentChromeTimerRef.current);
    };
  }, [presentation]);

  useEffect(() => {
    const onFs = () => {
      if (!presentationRef.current) return;
      // Leaving fullscreen stays in presentation in-app (silent fallback stage); only Exit/Esc-outside-fullscreen ends it.
      framePresentationStep(presentIndex);
      pokePresentChrome();
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presentation, presentIndex]);

  useEffect(() => {
    if (presentation) return;
    const pend = presentRestoreScrollRef.current;
    const stage = stageRef.current;
    if (!pend || !stage) return;
    stage.scrollLeft = pend.left;
    stage.scrollTop = pend.top;
    presentRestoreScrollRef.current = null;
  }, [presentation, zoomLevel, view]);

  const fitDoneRef = useRef(false);
  // PO-MB3: a narrow first load of a large tree opens in the outline; the
  // first manual switch to Bản đồ then applies the PO-M5 first load (zoom
  // 1.0 anchored on the root) exactly once, whenever it happens.
  const outlineFirstPendingRef = useRef(false);
  const stageCallbackRef = (el: HTMLDivElement | null) => {
    stageRef.current = el;
    if (el && !fitDoneRef.current) {
      fitDoneRef.current = true;
      if (firstNarrowRef.current) {
        if (
          shouldOpenOutlineFirst(treeBounds, {
            width: el.clientWidth,
            height: el.clientHeight,
          })
        ) {
          outlineFirstPendingRef.current = true;
          setView("outline");
          return;
        }
        if (el.clientWidth > 480 && applyRootLevelFit(el)) return;
        const root = getTopic(displayMap, 1);
        if (root) {
          // ADR 0067: a forest anchors on the bounds centre; a single-root
          // map keeps the PO-M5 root anchor exactly as before.
          if (rootsOf(displayMap).length > 1 && treeBounds) {
            el.scrollLeft = Math.max(0, treeBounds.x + treeBounds.width / 2 - el.clientWidth / 2);
            el.scrollTop = Math.max(0, treeBounds.y + treeBounds.height / 2 - el.clientHeight / 2);
          } else {
            el.scrollLeft = Math.max(0, root.x - 20);
            el.scrollTop = Math.max(0, root.y + sizeOf(root).height / 2 - el.clientHeight / 2);
          }
        }
        return;
      }
      applyFitToStage(el);
    }
  };

  useEffect(() => {
    if (view !== "map" || !outlineFirstPendingRef.current) return;
    setZoomLevel(1);
    const raf = window.requestAnimationFrame(() => {
      // Clear only once applied: a StrictMode remount cancels the first
      // frame, and the flag must survive so the remount can re-apply.
      outlineFirstPendingRef.current = false;
      const stage = stageRef.current;
      if (stage && stage.clientWidth > 480 && applyRootLevelFit(stage)) return;
      const root = getTopic(displayMap, 1);
      if (stage && root) {
        if (rootsOf(displayMap).length > 1 && treeBounds) {
          stage.scrollLeft = Math.max(0, treeBounds.x + treeBounds.width / 2 - stage.clientWidth / 2);
          stage.scrollTop = Math.max(0, treeBounds.y + treeBounds.height / 2 - stage.clientHeight / 2);
        } else {
          stage.scrollLeft = Math.max(0, root.x - 20);
          stage.scrollTop = Math.max(0, root.y + sizeOf(root).height / 2 - stage.clientHeight / 2);
        }
      }
    });
    return () => window.cancelAnimationFrame(raf);
    // Runs once per entry into the map view by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const fitZoom = () => {
    const stage = stageRef.current;
    if (stage) applyFitToStage(stage);
  };

  const centreRoot = () => {
    const stage = stageRef.current;
    const root = getTopic(displayMap, 1);
    if (stage && root) {
      const z = zoomRef.current;
      const rs = sizeOf(root);
      const m = marginFor(stage.clientWidth, stage.clientHeight);
      // Root may sit near the canvas edge: scroll alone cannot centre it.
      // Add a temporary wrapper margin for the shortfall (cleared on zoom/fit).
      const needL = stage.clientWidth / 2 - (m.x + (root.x + rs.width / 2) * z - stage.scrollLeft);
      const needT = stage.clientHeight / 2 - (m.y + (root.y + rs.height / 2) * z - stage.scrollTop);
      setRootMargin({ l: Math.max(0, needL), t: Math.max(0, needT) });
      // The margin shifts content by max(0,need), so the scroll target must
      // include it (previously assumed scroll≈0, broken by centre-keeping zoom).
      stage.scrollTo({
        left: Math.max(0, m.x + Math.max(0, needL) + (root.x + rs.width / 2) * z - stage.clientWidth / 2),
        top: Math.max(0, m.y + Math.max(0, needT) + (root.y + rs.height / 2) * z - stage.clientHeight / 2),
        behavior: "smooth",
      });
      window.setTimeout(() => setRootAtCenter(true), 800);
    }
  };
  // ADR 0067: measured dock height (ResizeObserver) drives fit inset + canvas pad at every width.
  useEffect(() => {
    const el = document.querySelector(".km-dockw");
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => {
      const h = el.getBoundingClientRect().height;
      if (h > 0) { dockHRef.current = h; setDockH((prev) => (Math.abs(prev - h) > 0.5 ? h : prev)); }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [dockCollapsed]);
  // ADR 0076: measured topbar height (--km-top-h) keeps the Thư viện drawer
  // and its scrim below the topbar at every width / Easy Read size.
  useEffect(() => {
    const el = document.querySelector(".km-top");
    if (!el || typeof ResizeObserver === "undefined") return;
    const root = document.documentElement;
    const ro = new ResizeObserver(() => {
      const h = el.getBoundingClientRect().height;
      if (h > 0) root.style.setProperty("--km-top-h", `${h}px`);
    });
    ro.observe(el);
    return () => { ro.disconnect(); root.style.removeProperty("--km-top-h"); };
  }, []);
  const [rootAtCenter, setRootAtCenter] = useState(false);
  useEffect(() => {
    void stageScrollTick;
    const stage = stageRef.current; const root = getTopic(displayMap, 1);
    if (!stage || !root) { setRootAtCenter(false); return; }
    const el = stage.querySelector<HTMLElement>('[data-node-id="1"]');
    if (!el) { setRootAtCenter(false); return; }
    const r = el.getBoundingClientRect(); const s = stage.getBoundingClientRect();
    setRootAtCenter(Math.abs(r.x + r.width / 2 - (s.x + s.width / 2)) < 48 && Math.abs(r.y + r.height / 2 - (s.y + s.height / 2)) < 48);
    // Recompute on scroll/zoom/root moves by design.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stageScrollTick, zoomLevel, displayMap]);

  const onNodePointerDown = (e: React.PointerEvent<HTMLDivElement>, node: Topic) => {
    if (presentation) {
      const idx = presentation.steps.findIndex((st) => st.kind === "topic" && st.topicId === node.id);
      if (idx >= 0) goPresentStep(idx); // ADR 0071: clickable nodes during presentation
      return;
    }
    if (stagePointersRef.current.size >= 1 && !stagePointersRef.current.has(e.pointerId)) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement).closest("input, textarea, button")) return;
    if (editing === node.id) return;
    if (e.pointerType !== "mouse" && focusedBranchId === null) {
      if (nodeLongPressRef.current) clearTimeout(nodeLongPressRef.current.timer);
      const lp = { id: e.pointerId, nodeId: node.id, x: e.clientX, y: e.clientY, el: e.currentTarget as HTMLElement, timer: undefined as unknown as ReturnType<typeof setTimeout> };
      lp.el.classList.add("km-lp-pending");
      lp.timer = setTimeout(() => {
        nodeLongPressRef.current = null;
        lp.el.classList.remove("km-lp-pending");
        dragAbortRef.current?.();
        // eslint-disable-next-line react-hooks/purity -- event timestamp, not render
        suppressUntilRef.current = performance.now() + 600;
        openCtxMenu(node.id, lp.x, lp.y, false, true);
      }, 500);
      nodeLongPressRef.current = lp;
    }
    if (locked) {
      if (e.ctrlKey || e.metaKey) {
        const r = applyPointerSelect(session, node.id, "toggle");
        setSession(r.session);
      } else if (e.shiftKey) {
        const r = applyPointerSelect(session, node.id, "branch");
        setSession(r.session);
      } else if (!(multi.includes(node.id) && multi.length > 1)) {
        pick(node.id);
      }
      lockDownRef.current = { x: e.clientX, y: e.clientY };
      return;
    }

    if (linkFrom !== null) {
      if (node.id !== linkFrom) {
        commit(addCrossLink(map, linkFrom, node.id));
        endCrosslinkEpisode(true);
      } else {
        endCrosslinkEpisode(false);
      }
      setSession(clearLinkFrom);
      return;
    }

    // Branch focus (PO-BF): clicking a dimmed outside node moves focus to
    // that branch instead of selecting/editing it.
    if (focusedBranchId !== null && branchFocusRoles(map, focusedBranchId).get(node.id) === "out") {
      setFocusedBranchId(node.id);
      pick(node.id);
      return;
    }
    // ADR 0071: at overview zoom (< manual floor) a tap is jump-to-branch, not edit.
    if (isOverviewZoom(zoomLevel) && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      setFocusedBranchId(node.id);
      pick(node.id);
      return;
    }
    let dragIds: number[];
    if (e.ctrlKey || e.metaKey) {
      const r = applyPointerSelect(session, node.id, "toggle");
      setSession(r.session);
      dragIds = r.ids;
    } else if (e.shiftKey) {
      const r = applyPointerSelect(session, node.id, "branch");
      setSession(r.session);
      dragIds = r.ids;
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

    let dropEl: HTMLElement | null = null;
    const onMove = (ev: PointerEvent) => {
      const cur = dragRef.current;
      if (!cur) return;
      if (Math.hypot(ev.clientX - cur.startX, ev.clientY - cur.startY) > 6) {
        const hit = (document.elementsFromPoint(ev.clientX, ev.clientY) as HTMLElement[]).map((el) => el.closest("[data-node-id]") as HTMLElement | null).find((el) => el && !cur.ids.includes(Number(el.dataset.nodeId))) ?? null;
        if (hit !== dropEl) { dropEl?.classList.remove("km-drop-target"); dropEl = hit && cur.ids.length === 1 && Number(hit.dataset.nodeId) !== cur.ids[0] ? hit : null; dropEl?.classList.add("km-drop-target"); }
      }
      const dx = (ev.clientX - cur.startX) / zoomLevel;
      const dy = (ev.clientY - cur.startY) / zoomLevel;
      const moved = cur.moved || Math.hypot(dx, dy) > 6;
      const next = { ...cur, dx: moved ? dx : 0, dy: moved ? dy : 0, moved };
      dragRef.current = next;
      setDrag(next);
    };
    const abortDrag = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (dragAbortRef.current === abortDrag) dragAbortRef.current = null;
      dragRef.current = null;
      setDrag(null);
      dropEl?.classList.remove("km-drop-target");
    };
    const onUp = (ev: PointerEvent) => {
      if (dragAbortRef.current === abortDrag) dragAbortRef.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      const cur = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      dropEl?.classList.remove("km-drop-target");
      if (!cur || !cur.moved) return;
      const targetEl = (document.elementsFromPoint(ev.clientX, ev.clientY) as HTMLElement[]).map((el) => el.closest("[data-node-id]") as HTMLElement | null).find((el) => el && !cur.ids.includes(Number(el.dataset.nodeId))) ?? null;
      const targetId = Number(targetEl?.getAttribute("data-node-id"));
      let reorderBeforeId: number | null = null;
      if (mode !== "free" && mode !== "radial" && cur.ids.length === 1 && cur.ids[0] !== 1) {
        const draggedId = cur.ids[0];
        const topic = getTopic(map, draggedId);
        const shown = getTopic(displayMap, draggedId);
        if (topic && shown) {
          const sibs = childrenOf(displayMap, topic.parent)
            .filter((c) => c.id !== draggedId && c.level <= maxLevel);
          const below = mode === "topdown"
            ? sibs.find((c) => c.x > shown.x + cur.dx)
            : sibs.find((c) => c.y > shown.y + cur.dy);
          reorderBeforeId = below ? below.id : null;
        }
      }
      if (targetId) {
        const reparented = cur.ids.some((id) => {
          const before = getTopic(map, id);
          return before && before.parent !== targetId && before.id !== targetId;
        });
        if (reparented) learnHint(mode === "free" ? "free" : "auto");
      }
      if (moveToastTimer.current) clearTimeout(moveToastTimer.current);
      setMoveToast(true);
      moveToastTimer.current = setTimeout(() => setMoveToast(false), 8000);
      setSession((s) =>
        applyDrop(s, {
          ids: cur.ids,
          targetId: targetId || null,
          dx: cur.dx,
          dy: cur.dy,
          free: mode === "free",
          reorderBeforeId,
        }),
      );
    };
    dragAbortRef.current = abortDrag;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const anyPopoverOpen = libOpen || displayOpen || moreOpen || tbMenuOpen || ctxMenuOpen || emptyCtxOpen || iconPopOpen || dockZoomOpen;
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (e: WheelEvent) => {
      if (ctxMenuOpen) setCtxMenu(null);
      if (emptyCtxOpen) setEmptyCtxMenu(null);
      if (presentation) {
        e.preventDefault();
        return;
      }
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      if (editing !== null || anyPopoverOpen) return;
      const rect = stage.getBoundingClientRect();
      const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * rect.height : e.deltaY;
      const z0 = zoomRef.current;
      const z1 = clampManualZoom(z0 * Math.exp(-dy * 0.0015));
      if (z1 === z0) return;
      const anchorX = e.clientX - rect.left;
      const anchorY = e.clientY - rect.top;
      const mOld = marginFor(stage.clientWidth, stage.clientHeight);
      pendingScrollRef.current = {
        wx: (stage.scrollLeft - mOld.x + anchorX) / z0,
        wy: (stage.scrollTop - mOld.y + anchorY) / z0,
        anchorX,
        anchorY,
      };
      zoomRef.current = z1;
      setZoomLevel(z1);
    };
    const onGesture = (e: Event) => e.preventDefault();
    stage.addEventListener("wheel", onWheel, { passive: false });
    stage.addEventListener("gesturestart", onGesture as EventListener, { passive: false });
    return () => {
      stage.removeEventListener("wheel", onWheel);
      stage.removeEventListener("gesturestart", onGesture as EventListener);
    };
  }, [editing, anyPopoverOpen, ctxMenuOpen, emptyCtxOpen, presentation]);

  const clampZoom = clampManualZoom;
  const onStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (presentation) {
      pokePresentChrome();
      if (e.pointerType !== "mouse") {
        presentTouchRef.current = {
          x: e.clientX,
          y: e.clientY,
          id: e.pointerId,
          onNode: Boolean((e.target as HTMLElement).closest(".km-node")),
        };
      }
      return;
    }
    stagePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (stagePointersRef.current.size === 2 && !pinchRef.current) {
      if (editing === null && !anyPopoverOpen) {
        lassoRef.current = null;
        setLassoRect(null);
        dragAbortRef.current?.();
        cancelEmptyLongPress();
        panRef.current = null;
        const pts = [...stagePointersRef.current.entries()];
        const [a, b] = pts;
        const center = { x: (a[1].x + b[1].x) / 2, y: (a[1].y + b[1].y) / 2 };
        const stage = stageRef.current;
        if (stage) {
          const rect = stage.getBoundingClientRect();
          const anchorX = center.x - rect.left;
          const anchorY = center.y - rect.top;
          const mOld = marginFor(stage.clientWidth, stage.clientHeight);
          pinchRef.current = {
            ids: [a[0], b[0]],
            startDist: Math.hypot(a[1].x - b[1].x, a[1].y - b[1].y) || 1,
            startZoom: zoomRef.current,
            wx: (stage.scrollLeft - mOld.x + anchorX) / zoomRef.current,
            wy: (stage.scrollTop - mOld.y + anchorY) / zoomRef.current,
          };
        }
      }
      return;
    }
    if (
      stagePointersRef.current.size === 1 &&
      e.pointerType === "mouse" &&
      e.button === 0 &&
      editing === null &&
      !(e.target as HTMLElement).closest(".km-node") &&
      (e.shiftKey || e.ctrlKey || e.metaKey) &&
      canvasRef.current
    ) {
      const cr = canvasRef.current.getBoundingClientRect();
      lassoRef.current = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        cw: (e.clientX - cr.left) / zoomLevel,
        ch: (e.clientY - cr.top) / zoomLevel,
        additive: e.shiftKey || e.ctrlKey || e.metaKey,
        active: false,
      };
    }
    if (
      stagePointersRef.current.size === 1 &&
      (e.pointerType === "touch" || (e.pointerType === "mouse" && e.button === 0 && !e.shiftKey && !e.ctrlKey && !e.metaKey)) &&
      !(e.target as HTMLElement).closest(".km-node") &&
      stageRef.current
    ) {
      panRef.current = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        startScrollLeft: stageRef.current.scrollLeft,
        startScrollTop: stageRef.current.scrollTop,
        moved: false,
      };
      if (editing === null && e.pointerType === "touch") {
        cancelEmptyLongPress();
        const lp = { id: e.pointerId, x: e.clientX, y: e.clientY, timer: undefined as unknown as ReturnType<typeof setTimeout> };
        lp.timer = setTimeout(() => { emptyLongPressRef.current = null; openEmptyCtxMenu(lp.x, lp.y); }, 500);
        emptyLongPressRef.current = lp;
      }
    }
  };
  const onStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (presentation) {
      const touch = presentTouchRef.current;
      if (touch && touch.id === e.pointerId) {
        const dx = e.clientX - touch.x;
        const dy = e.clientY - touch.y;
        if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
          presentTouchRef.current = null;
          goPresentStep(presentIndex + (dx < 0 ? 1 : -1));
        }
      }
      return;
    }
    if (emptyLongPressRef.current && Math.hypot(e.clientX - emptyLongPressRef.current.x, e.clientY - emptyLongPressRef.current.y) > 10) cancelEmptyLongPress();
    if (nodeLongPressRef.current && Math.hypot(e.clientX - nodeLongPressRef.current.x, e.clientY - nodeLongPressRef.current.y) > 10) {
      clearTimeout(nodeLongPressRef.current.timer);
      nodeLongPressRef.current.el.classList.remove("km-lp-pending");
      nodeLongPressRef.current = null;
    }
    if (locked && lockDownRef.current && Math.hypot(e.clientX - lockDownRef.current.x, e.clientY - lockDownRef.current.y) > 6) {
      noteLockAttempt();
      lockDownRef.current = null;
    }
    if (stagePointersRef.current.has(e.pointerId)) {
    if (ctxMenuOpen && !(e.target as HTMLElement).closest("[data-ctxmenu]")) setCtxMenu(null);
    if (emptyCtxOpen && !(e.target as HTMLElement).closest("[data-emptyctxmenu]")) setEmptyCtxMenu(null);
    stagePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (editing !== null) pinchRef.current = null;
    const pinch = pinchRef.current;
    const stage = stageRef.current;
    if (pinch && stage) {
      const a = stagePointersRef.current.get(pinch.ids[0]);
      const b = stagePointersRef.current.get(pinch.ids[1]);
      if (a && b) {
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        const z1 = clampZoom(pinch.startZoom * (dist / pinch.startDist));
        const rect = stage.getBoundingClientRect();
        const cx = (a.x + b.x) / 2;
        const cy = (a.y + b.y) / 2;
        pendingScrollRef.current = {
          wx: pinch.wx,
          wy: pinch.wy,
          anchorX: cx - rect.left,
          anchorY: cy - rect.top,
        };
        zoomRef.current = z1;
        setZoomLevel(z1);
      }
      return;
    }
    const lasso = lassoRef.current;
    if (lasso && lasso.id === e.pointerId && canvasRef.current) {
      if (!lasso.active && Math.hypot(e.clientX - lasso.startX, e.clientY - lasso.startY) > 6) {
        lasso.active = true;
      }
      if (lasso.active) {
        const cr = canvasRef.current.getBoundingClientRect();
        const cx = (e.clientX - cr.left) / zoomLevel;
        const cy = (e.clientY - cr.top) / zoomLevel;
        setLassoRect({ x: Math.min(lasso.cw, cx), y: Math.min(lasso.ch, cy), w: Math.abs(cx - lasso.cw), h: Math.abs(cy - lasso.ch) });
      }
    }
    const pan = panRef.current;
    if (pan && pan.id === e.pointerId && stage) {
      if (Math.hypot(e.clientX - pan.startX, e.clientY - pan.startY) > 6) pan.moved = true;
      stage.scrollLeft = pan.startScrollLeft - (e.clientX - pan.startX);
      stage.scrollTop = pan.startScrollTop - (e.clientY - pan.startY);
    }
  };
  const onStagePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (presentation) {
      const touch = presentTouchRef.current;
      if (touch && touch.id === e.pointerId) {
        presentTouchRef.current = null;
        const dx = e.clientX - touch.x;
        const dy = e.clientY - touch.y;
        if (!touch.onNode && Math.abs(dx) < 40 && Math.abs(dy) < 40) {
          goPresentStep(presentIndex + (e.clientX < window.innerWidth / 2 ? -1 : 1));
        }
      }
      return;
    }
    if (emptyLongPressRef.current?.id === e.pointerId) cancelEmptyLongPress();
    if (nodeLongPressRef.current?.id === e.pointerId) {
      clearTimeout(nodeLongPressRef.current.timer);
      nodeLongPressRef.current.el.classList.remove("km-lp-pending");
      nodeLongPressRef.current = null;
    }
    stagePointersRef.current.delete(e.pointerId);
    const pinch = pinchRef.current;
    if (pinch && pinch.ids.includes(e.pointerId)) {
      pinchRef.current = null;
      // eslint-disable-next-line react-hooks/purity
      suppressUntilRef.current = performance.now() + 600;
      const remainingId = pinch.ids.find((id) => id !== e.pointerId);
      const stage = stageRef.current;
      const rem = remainingId !== undefined ? stagePointersRef.current.get(remainingId) : undefined;
      if (remainingId !== undefined && rem && stage) {
        panRef.current = {
          id: remainingId,
          startX: rem.x,
          startY: rem.y,
          startScrollLeft: stage.scrollLeft,
          startScrollTop: stage.scrollTop,
          moved: true,
        };
      }
      return;
    }
    const lasso = lassoRef.current;
    if (lasso && lasso.id === e.pointerId) {
      lassoRef.current = null;
      const rect = lassoRectRef.current;
      setLassoRect(null);
      lassoRectRef.current = null;
      if (lasso.active && rect) {
        const boxes = visible.map((n) => {
          const el = canvasRef.current?.querySelector<HTMLElement>(`[data-node-id="${n.id}"]`);
          if (el) return { id: n.id, x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
          const pp = posOf(n);
          const sz = sizeOf(n);
          return { id: n.id, x: pp.x, y: pp.y, w: sz.width, h: sz.height };
        });
        setSession((s) => applyLassoSelect(s, rect, boxes, lasso.additive));
        // eslint-disable-next-line react-hooks/purity
        suppressUntilRef.current = performance.now() + 600;
      }
      return;
    }
    const pan = panRef.current;
    if (pan && pan.id === e.pointerId) {
      panRef.current = null;
      // eslint-disable-next-line react-hooks/purity
      if (pan.moved) suppressUntilRef.current = performance.now() + 600;
    }
  };

  const onStageDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (presentation) return;
    if (performance.now() < suppressUntilRef.current) return;
    if (locked) {
      noteLockAttempt();
      return;
    }
    if ((e.target as HTMLElement).closest(".km-node")) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) / zoomLevel;
    const y = (e.clientY - rect.top) / zoomLevel;
    addChildAndEdit(sel, mode === "free" ? { x, y } : undefined);
    learnHint("child");
  };

  const clearOutlineSearch = () => {
    setOutlineQuery("");
    setCommittedQuery("");
  };
  const goToSearchResult = (id: number) => {
    learnHint("outline");
    clearOutlineSearch();
    setSession((s) => pickTopic({ ...s, map: expandAncestors(s.map, id) }, id));
    setView("map");
    window.setTimeout(() => {
      document
        .querySelector(`[data-node-id="${id}"]`)
        ?.scrollIntoView?.({ block: "center", inline: "center", behavior: "smooth" });
    }, 60);
  };
  const jumpFirstSearchResult = () => {
    const q = foldForSearch(committedQuery.trim());
    if (!q) return;
    const first = searchOutline(displayMap, maxLevel, q, onlyUnfinished, textOf)[0];
    if (first) goToSearchResult(first.id);
  };
  const goToTopic = (id: number) => {
    if (view === "outline") learnHint("outline");
    // ADR 0084: a jump target hidden under a collapsed branch opens its ancestors first.
    setSession((s) => ({ ...s, map: expandAncestors(s.map, id) }));
    pick(id);
    if (view === "map") {
      window.setTimeout(() => {
        document.querySelector(`[data-node-id="${id}"]`)?.scrollIntoView?.({ block: "center", inline: "center", behavior: "smooth" });
      }, 60); // ADR 0071: outline select in map view centres the node
    }
    if (view !== "map") {
      clearOutlineSearch();
      setView("map");
      window.setTimeout(() => {
        document
          .querySelector(`[data-node-id="${id}"]`)
          ?.scrollIntoView?.({ block: "center", inline: "center", behavior: "smooth" });
      }, 60);
    }
  };

  const getExportPalette = (): ExportPalette => {
    if (activeSheet) return { ...activeSheet.colors, sheet: { mode: activeSheet.mode, branchColors: activeSheet.branchColors } };
    if (activeRuntime) return { ...activeRuntime.colors };
    const rootStyle = getComputedStyle(document.documentElement);
    const cssVar = (name: string, fallback: string) =>
      rootStyle.getPropertyValue(name).trim() || fallback;
    // Stage-scoped tokens (mono --hull-*) live on .km-stage, not :root.
    const stageEl = document.querySelector("[data-km-stage]");
    const stageVar = (name: string) =>
      stageEl ? getComputedStyle(stageEl).getPropertyValue(name).trim() : "";
    return stageStyle === "mono" || stageStyle.startsWith("custom:") || stageStyle.startsWith("gallery:")
      ? {
          bg: cssVar("--surface", ""),
          nodeBg: cssVar("--bg", ""),
          nodeText: cssVar("--ink", ""),
          line: cssVar("--muted", ""),
          root: cssVar("--accent", ""),
          progress: cssVar("--accent", ""),
          hullLine: stageVar("--hull-line") || cssVar("--accent", ""),
          hullFill: stageVar("--hull-fill") || cssVar("--chip", ""),
        }
      : STAGE_EXPORT_PALETTES[stageStyle as Exclude<StageStyle, "mono">];
  };
  const slugMapName = (name: string) =>
    name.replace(/[^\p{L}\p{N}+-]+/gu, "-").replace(/^-+|-+$/g, "") || "kwanmind-map";
  // Download names carry a local YYYYMMDD-HHmm stamp so re-exporting the same
  // Bản đồ does not overwrite the previous download (content format unchanged).
  const exportFileName = (name: string, ext: "json" | "opml") => {
    const d = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    const stamp = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;
    return `${slugMapName(name)}-${stamp}.${ext}`;
  };
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [viewerImageSrc, setViewerImageSrc] = useState<string | null>(null);
  const nodeImgTapRef = useRef<{ x: number; y: number } | null>(null);
  const [attachmentUrls, setAttachmentUrls] = useState<Record<string, string>>({});
  const attachmentRefsKey = map.nodes.flatMap((n) => (n.attachments ?? []).map((a) => a.ref)).join(",");
  useEffect(() => { let alive = true; if (!map.nodes.some((n) => n.attachments?.length)) return; void import("@/lib/node-image").then(({ loadAttachmentUrls }) => loadAttachmentUrls(map)).then((u) => { if (alive) setAttachmentUrls(u); }).catch(() => {}); return () => { alive = false; }; // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attachmentRefsKey]);
  const imageRefsKey = map.nodes.map((n) => n.image?.ref ?? "").join(",");
  useEffect(() => {
    let alive = true;
    if (!imageRefsKey.split(",").some(Boolean)) return;
    // Lazy (ADR 0045): media-store chunk loads only for maps that carry images.
    void import("@/lib/node-image").then(({ loadImageUrls }) => loadImageUrls(map)).then((urls) => { if (alive) setImageUrls(urls); }).catch(() => {});
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageRefsKey]);
  const attachImage = async (file: File) => {
    if (!selected) return;
    try {
      const { resizeAndStoreImage } = await import("@/lib/node-image");
      const { image } = await resizeAndStoreImage(file);
      commit(setTopicImage(map, selected.id, image));
    } catch { setPdfError(t.imageBudgetWarn); window.setTimeout(() => setPdfError(null), 6000); }
  };
  const attachFile = async (file: File) => {
    if (!selected) return;
    try { const { storeAttachment } = await import("@/lib/node-image"); const att = await storeAttachment(file); commit(addAttachment(map, selected.id, att)); }
    catch { setPdfError(t.imageBudgetWarn); window.setTimeout(() => setPdfError(null), 6000); }
  };
  const removeAttachmentById = (attachmentId: string) => {
    if (!selected) return;
    const att = (selected.attachments ?? []).find((a) => a.id === attachmentId);
    commit(removeAttachment(map, selected.id, attachmentId));
    if (att && !map.nodes.some((n) => (n.attachments ?? []).some((a) => a.ref === att.ref && a.id !== attachmentId))) void import("@/lib/node-image").then(({ deleteMedia }) => deleteMedia(att.ref)).catch(() => {});
  };
  const removeImage = () => {
    if (!selected?.image) return;
    const ref = selected.image.ref;
    commit(setTopicImage(map, selected.id, null));
    if (!map.nodes.some((n) => n.id !== selected.id && n.image?.ref === ref)) void import("@/lib/node-image").then(({ deleteMedia }) => deleteMedia(ref)).catch(() => {});
  };
  const exportPdf = async () => {
    try {
      const { buildMapPdf } = await import("@/lib/export-pdf");
      const base = slugMapName(active.name);
      const bytes = await buildMapPdf(displayMap, {
        lang: curLang,
        maxLevel,
        palette: getExportPalette(),
        title: base,
        layout: mode,
        showHulls: hullOn,
        showSecond: !easyRead && maxLevel > 1,
        nodeImageBytes: await (await import("@/lib/node-image")).loadImageBytes(displayMap),
      });
      const url = URL.createObjectURL(new Blob([bytes.slice()], { type: "application/pdf" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${base}.pdf`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch {
      setPdfError(t.pdfError);
      window.setTimeout(() => setPdfError(null), 6000);
    }
  };
  const serializeMap = (m: MapState) =>
    JSON.stringify(serializeMindmap(m, m.langs[0]).file, null, 2);
  const normalizeCloudText = (text: string) =>
    serializeMap(parseMindmapTextDetailed(text).state);
  const applyCloudRecord = async (rec: CloudLinkRecord) => {
    await putCloudLink(rec);
    setCloudNewerCheck(null);
    setCloudRecords((prev) => ({ ...prev, [rec.entryId]: rec }));
  };
  const removeCloudRecord = async (entryId: string) => {
    await deleteCloudLink(entryId);
    setCloudRecords((prev) => {
      const next = { ...prev };
      delete next[entryId];
      return next;
    });
  };
  // ADR 0090 Dec.5 (panel-open half; the before-save half already runs in
  // persistDriveMap): when the Cloud panel opens on a Drive-linked map with
  // a stored token, compare the cloud file with this device's trace. A
  // difference means another device saved — never assert "clean" then. No
  // token or a failed download keeps the old status (a 401 surfaces the
  // existing relogin state); nothing is pulled or merged here.
  const activeDriveRec = cloudRecords[active.id]?.backend === "drive" ? (cloudRecords[active.id] as DriveCloudLinkRecord) : null;
  const activeDriveTrace = activeDriveRec?.content ?? "";
  const activeDriveFileId = activeDriveRec?.fileId ?? "";
  useEffect(() => {
    if (!ioOpen || !activeDriveFileId || !hasStoredDriveToken()) return;
    let cancelled = false;
    const checkKey = `${active.id}:${activeDriveFileId}:${activeDriveTrace}`;
    void (async () => {
      try {
        const token = await getDriveToken();
        const remoteText = await downloadDriveFileText(token, activeDriveFileId);
        if (cancelled) return;
        setCloudNewerCheck({ key: checkKey, value: normalizeCloudText(remoteText) !== activeDriveTrace });
      } catch (err) {
        if (!cancelled && err instanceof DriveReloginError) setDriveRelogin(true);
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- panel-open check keyed on map/file/trace, not every edit
  }, [ioOpen, active.id, activeDriveFileId, activeDriveTrace]);

  const ensureWritePermission = async (handle: CloudHandleLike): Promise<boolean> => {
    if (!handle.queryPermission && !handle.requestPermission) return true;
    try {
      const q = handle.queryPermission ? await handle.queryPermission({ mode: "readwrite" }) : "prompt";
      if (q === "granted") return true;
      if (q === "denied") return false;
      return handle.requestPermission ? (await handle.requestPermission({ mode: "readwrite" })) === "granted" : false;
    } catch {
      return false;
    }
  };
  const writeToHandle = async (handle: CloudHandleLike, content: string) => {
    const w = await handle.createWritable();
    await w.write(content);
    await w.close();
  };
  const confirmOverwrite = (fileName: string) =>
    new Promise<boolean>((resolve) => setCloudConfirm({ fileName, resolve }));
  const ioFeedback = (msg: string, err: boolean) => {
    setIoErr(err);
    setIoMsg(msg);
  };
  // ADR 0041 amend: quota-fail toast once per map/session; near-cap toast once until below 70%.
  useEffect(() => {
    if (!histPersistFailed) return;
    const key = `quota:${active.id}`;
    if (histQuotaRef.current === key) return;
    histQuotaRef.current = key;
    ioFeedback(t.histPersistFailed, true);
  }, [histPersistFailed, active.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const st = historyCapStatus(session);
    const key = `cap:${active.id}`;
    if (st.steps < Math.floor(st.ramCap * 0.7) && histWarnedRef.current === key) histWarnedRef.current = null;
    if (!st.near || histWarnedRef.current === key) return;
    histWarnedRef.current = key;
    ioFeedback(t.histCapNearToast.replace("{n}", String(st.steps)).replace("{cap}", String(st.ramCap)), true);
  }, [session.undoStack.length, session.redoStack.length, active.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const cloudWriteError = (err: unknown, fileName: string) => {
    const name = err instanceof Error ? err.name : "";
    setCloudLastErrorKind("error");
    if (name === "QuotaExceededError") ioFeedback(t.cloudQuota.replace("{name}", fileName), true);
    else ioFeedback(t.cloudPermission.replace("{name}", fileName), true);
  };
  const driveFileNameFor = (entryId: string, mapName: string) => {
    const id8 = (entryId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "00000000").padEnd(8, "0").slice(0, 8);
    return `${slugMapName(mapName)}-${id8}.json`;
  };
  const withCloudSaving = async (fn: () => Promise<boolean>): Promise<boolean> => {
    if (cloudSavingRef.current) return false;
    cloudSavingRef.current = true;
    setCloudSaving(true);
    try {
      return await fn();
    } finally {
      cloudSavingRef.current = false;
      setCloudSaving(false);
    }
  };
  /** Save/link the active Bản đồ on its Drive file. Throws nothing: failures
   * land in ioFeedback + driveFailureRef (for the guide card) and return false. */
  const persistDriveMap = async (content: string): Promise<boolean> => {
    const entryId = active.id;
    const rec = cloudRecords[entryId] ?? null;
    try {
      const token = await getDriveToken();
      const folder = await ensureKwanmindDriveFolder(token);
      const blob = new Blob([content], { type: "application/json" });
      if (rec?.backend === "drive") {
        let remoteText: string;
        try {
          remoteText = await downloadDriveFileText(token, rec.fileId);
        } catch (err) {
          if (err instanceof DriveReloginError) throw err;
          if (err instanceof Error && /\b404\b/.test(err.message)) {
            await removeCloudRecord(entryId);
            setCloudLastErrorKind("error");
            const msg = t.cloudMissing.replace("{name}", rec.fileName);
            ioFeedback(msg, true);
            driveFailureRef.current = msg;
            return false;
          }
          throw err;
        }
        let normalized: string;
        try {
          normalized = normalizeCloudText(remoteText);
        } catch (err) {
          setCloudLastErrorKind("error");
          const msg = t.cloudInvalid.replace("{detail}", err instanceof Error ? err.message : String(err));
          ioFeedback(msg, true);
          driveFailureRef.current = msg;
          return false;
        }
        if (normalized === content) {
          await applyCloudRecord({ ...rec, content });
          setCloudLastErrorKind(null);
          ioFeedback(t.savedToCloud, false);
          return true;
        }
        if (normalized !== rec.content) {
          const ok = await confirmOverwrite(rec.fileName);
          if (!ok) {
            driveFailureRef.current = t.driveSaveCancelled;
            return false;
          }
        }
        const uploaded = await uploadDriveFile(token, { folderId: folder.id, name: rec.fileName, content: blob, mimeType: "application/json", existingId: rec.fileId, appProperties: { kwanmindEntryId: entryId, kwanmindSavedAt: new Date().toISOString() } });
        await applyCloudRecord({ ...rec, fileName: uploaded.name || rec.fileName, content });
        setCloudLastErrorKind(null);
        ioFeedback(t.savedToCloud, false);
        return true;
      }
      const fileName = driveFileNameFor(entryId, active.name);
      const uploaded = await uploadDriveFile(token, { folderId: folder.id, name: fileName, content: blob, mimeType: "application/json", appProperties: { kwanmindEntryId: entryId, kwanmindSavedAt: new Date().toISOString() } });
      await applyCloudRecord({ backend: "drive", entryId, fileName: uploaded.name || fileName, content, fileId: uploaded.id });
      setCloudLastErrorKind(null);
      ioFeedback(t.savedToCloud, false);
      return true;
    } catch (err) {
      if (err instanceof DriveReloginError) {
        setDriveRelogin(true);
        setCloudLastErrorKind("relogin");
        ioFeedback(t.driveReloginMsg, true);
        driveFailureRef.current = t.driveReloginMsg;
        return false;
      }
      const msg = err instanceof Error ? err.message : String(err);
      setCloudLastErrorKind("error");
      ioFeedback(msg, true);
      driveFailureRef.current = msg;
      return false;
    }
  };
  const scanCloudDiscover = async () => {
    setCloudDiscoverScanning(true);
    try {
      const token = await getDriveToken();
      const folder = await ensureKwanmindDriveFolder(token);
      const files = await listDriveFiles(token, `'${folder.id}' in parents and trashed = false`);
      const linked = new Set(Object.values(cloudRecords).flatMap((r) => (r.backend === "drive" ? [r.fileId] : [])));
      setCloudDiscover({ candidates: findUnlinkedDriveFiles(files, lib.entries.map((e) => e.id), linked), scanned: true });
    } catch (err) {
      if (err instanceof DriveReloginError) { setDriveRelogin(true); ioFeedback(t.driveReloginMsg, true); }
      else ioFeedback(err instanceof Error ? err.message : String(err), true);
      setCloudDiscover((v) => ({ ...v, scanned: true }));
    } finally { setCloudDiscoverScanning(false); }
  };
  // ADR 0090: import ONE explicitly confirmed Drive file, or manually link it
  // to the single local entry its id8 matched. Full entryId comes from
  // appProperties when present; otherwise a fresh entryId is minted.
  const importCloudDiscover = async (fileId: string) => {
    const cand = cloudDiscover.candidates.find((c) => c.id === fileId);
    if (!cand) return;
    try {
      const token = await getDriveToken();
      const text = await downloadDriveFileText(token, fileId);
      let parsed: ReturnType<typeof parseMindmapTextDetailed>;
      try { parsed = parseMindmapTextDetailed(text); } catch (err) {
        ioFeedback(t.cloudInvalid.replace("{detail}", err instanceof Error ? err.message : String(err)), true); return;
      }
      // ADR 0090 Dec.3 manual link: id8 matched exactly one local entry and
      // the person chose this file for it — link that entry (trace = cloud
      // content) without overwriting its local state; never guess otherwise.
      if (cand.match === "id8-local" && cand.localEntryId) {
        await applyCloudRecord({ backend: "drive", entryId: cand.localEntryId, fileName: cand.name, content: serializeMap(parsed.state), fileId });
        setCloudDiscover((v) => ({ ...v, candidates: v.candidates.filter((c) => c.id !== fileId) }));
        ioFeedback(t.cloudDiscoverLinked.replace("{name}", cand.name), false);
        return;
      }
      // eslint-disable-next-line react-hooks/purity -- event-handler id/timestamp
      const entryId = cand.entryId && !lib.entries.some((e) => e.id === cand.entryId)
        ? cand.entryId
        : (globalThis.crypto?.randomUUID?.() ?? `map-${Date.now()}`);
      const name = cand.name.replace(/\.json$/i, "") || mapTitle(parsed.state);
      const flushed = withActiveState(lib, map, active.updatedAt);
      // eslint-disable-next-line react-hooks/purity -- event-handler timestamp
      setLibEdited(addLibraryEntry(flushed, { id: entryId, name, updatedAt: Date.now(), state: parsed.state, folderId: null }));
      await applyCloudRecord({ backend: "drive", entryId, fileName: cand.name, content: serializeMap(parsed.state), fileId });
      setCloudDiscover((v) => ({ ...v, candidates: v.candidates.filter((c) => c.id !== fileId) }));
      ioFeedback(t.cloudDiscoverImported.replace("{name}", cand.name), false);
    } catch (err) {
      if (err instanceof DriveReloginError) { setDriveRelogin(true); ioFeedback(t.driveReloginMsg, true); }
      else ioFeedback(err instanceof Error ? err.message : String(err), true);
    }
  };
  const openFromCloud = async () => {
    const w = pickerWindow();
    if (!w.showOpenFilePicker) return;
    let handles: CloudHandleLike[];
    try {
      handles = await w.showOpenFilePicker({
        types: [{ description: t.mapFileDesc, accept: { "application/json": [".json"] } }],
        multiple: false,
      });
    } catch {
      return;
    }
    const handle = handles[0];
    if (!handle) return;
    for (const rec of Object.values(cloudRecords)) {
      if (rec.backend !== "fsa") continue;
      // ADR 0053 #7: a trashed entry keeps its cloud link, but re-opening the
      // same cloud file creates an independent new entry instead of switching
      // to the trashed one.
      if (lib.entries.find((e) => e.id === rec.entryId)?.trashedAt != null) continue;
      let same = false;
      try {
        same = rec.handle.isSameEntry ? await rec.handle.isSameEntry(handle) : false;
      } catch {
        same = false;
      }
      if (same) {
        setLibOpen(false);
        switchToMap(rec.entryId);
        return;
      }
    }
    let parsed: ReturnType<typeof parseMindmapDetailed>;
    try {
      const text = await (await handle.getFile()).text();
      parsed = parseMindmapTextDetailed(text);
    } catch (err) {
      setLibOpen(false);
      setIoOpen(true);
      setCloudLastErrorKind("error");
      ioFeedback(t.cloudInvalid.replace("{detail}", err instanceof Error ? err.message : String(err)), true);
      return;
    }
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
    const entryId = globalThis.crypto?.randomUUID?.() ?? `map-${Date.now()}`;
    const name = handle.name.replace(/\.json$/i, "") || mapTitle(parsed.state);
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
    const entry = { id: entryId, name, updatedAt: Date.now(), state: parsed.state, folderId: null };
    const flushed = withActiveState(lib, map, active.updatedAt);
    setLibEdited(addLibraryEntry(flushed, entry));
    await applyCloudRecord({
      backend: "fsa",
      entryId,
      fileName: handle.name,
      content: serializeMap(parsed.state),
      handle,
    });
    setCloudLastErrorKind(null);
    setLibOpen(false);
  };
  // Estimate in the Share tab as soon as the panel opens (item #6), so an
  // oversized map shows the overage + export button before any confirm.
  useEffect(() => {
    if (!ioOpen) return;
    let cancelled = false;
    void import("@/lib/share-link")
      .then(({ estimateShareLength }) => estimateShareLength(map))
      .then((est) => { if (!cancelled) setShareOver(est.fits ? null : { length: est.length, overBy: est.overBy, max: est.max }); })
      .catch(() => { if (!cancelled) setShareOver(null); });
    return () => { cancelled = true; };
  }, [ioOpen, map]);
  const createShareLink = async () => {
    const { encodeShareFragment, estimateShareLength, SHARE_HASH_PREFIX, SHARE_MAX_CHARS, ShareLinkError } = await import("@/lib/share-link");
    const shareOpts = { expiryDays: shareExpiryDays, createdAt: Date.now() } as const;
    // Pre-flight (item #6): warn with the overage BEFORE the privacy confirm,
    // so an oversized map never dead-ends after the user already confirmed.
    try {
      const est = await estimateShareLength(map, shareOpts);
      if (!est.fits) {
        setShareOver({ length: est.length, overBy: est.overBy, max: est.max });
        ioFeedback(t.shareTooLargePrecheck.replace("{len}", String(est.length)).replace("{over}", String(est.overBy)).replace("{max}", String(est.max)), true);
        return;
      }
      setShareOver(null);
    } catch { /* unsupported browser: fall through to the confirm + encode path */ }
    if (!window.confirm(t.sharePrivacy)) return;
    try {
      const frag = await encodeShareFragment(map, shareOpts);
      const url = `${window.location.pathname}${window.location.search}${SHARE_HASH_PREFIX}${frag}`;
      const full = new URL(url, window.location.href).href;
      let copied = false;
      try { await navigator.clipboard.writeText(full); copied = true; } catch { /* show in panel text */ }
      setIoText(full);
      // ADR 0093 Decision 3: remember this link on this device only.
      try {
        const { recordCreatedShareLink } = await import("@/lib/share-list");
        const { shareExpiryFromDays } = await import("@/lib/share-link");
        const expiresAt = shareExpiryFromDays(shareExpiryDays, shareOpts.createdAt) ?? undefined;
        recordCreatedShareLink({ title: mapTitle(map), createdAt: shareOpts.createdAt, ...(expiresAt ? { expiresAt } : {}), url: full });
        setShareListVersion((v) => v + 1);
      } catch { /* storage unavailable: link still copied/shown */ }
      ioFeedback(copied ? t.shareCopied : t.shareCopyFailed, !copied);
    } catch (e) {
      if (e instanceof ShareLinkError && e.code === "too-large") ioFeedback(t.shareTooLarge.replace("{max}", String(SHARE_MAX_CHARS)), true);
      else ioFeedback(e instanceof Error ? e.message : String(e), true);
    }
  };
  const exportSharePage = async () => {
    try {
      const { buildStandaloneShareHtml } = await import("@/lib/share-view");
      const html = buildStandaloneShareHtml(map, { title: mapTitle(map) });
      const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `${slugMapName(active.name)}-xem.html`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      ioFeedback(t.sharePageDone, false);
    } catch (e) {
      ioFeedback(e instanceof Error ? e.message : String(e), true);
    }
  };
  const exportPublishPage = async () => {
    // Lazy package feature-publish-web (ADR 0044): gated by the manifest's
    // enabledWhen, then loaded only now that the user opened Publish.
    const manifest = getFeatureManifest("publish-web");
    if (manifest?.enabledWhen && !manifest.enabledWhen()) return;
    try {
      const { buildPublishedHtml } = await import(
        /* webpackChunkName: "feature-publish-web" */
        "@/features/publish-web"
      );
      const page = buildPublishedHtml(map, { title: mapTitle(map) });
      const url = URL.createObjectURL(new Blob([page.html], { type: "text/html;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = page.fileName;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      ioFeedback(t.publishPageDone, false);
    } catch (e) {
      ioFeedback(e instanceof Error ? e.message : String(e), true);
    }
  };
  const exportOpml = () => {
    const title = map.title[ui] || map.title[map.langs[0]] || active.name;
    let result: ReturnType<typeof buildOpml>;
    try {
      result = buildOpml(map, { uiLang: ui, title });
    } catch {
      return;
    }
    const blob = new Blob([result.xml], { type: "text/xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFileName(active.name, "opml");
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    ioFeedback(
      t.opmlExported.replace("{n}", String(result.topicCount)).replace("{filled}", String(result.filled)),
      false,
    );
  };
  const importOpmlFile = async (file: File) => {
    if (file.size > OPML_MAX_BYTES) {
      ioFeedback(t.opmlTooLarge, true);
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch (err) {
      ioFeedback(t.opmlInvalid.replace("{detail}", err instanceof Error ? err.message : String(err)), true);
      return;
    }
    let result: ReturnType<typeof parseOpml>;
    try {
      result = parseOpml(text, { lang: ui, fileName: file.name, rootFallback: t.opmlRootFallback });
    } catch (err) {
      if (err instanceof OpmlError && err.code === "empty") ioFeedback(t.opmlEmpty, true);
      else if (err instanceof OpmlError && err.code === "limit") ioFeedback(t.opmlLimit, true);
      else if (err instanceof OpmlError && err.code === "no-text")
        ioFeedback(t.opmlNoText.replace("{n}", String(err.index ?? 1)), true);
      else
        ioFeedback(
          t.opmlInvalid.replace("{detail}", err instanceof Error ? err.message : String(err)),
          true,
        );
      return;
    }
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
    const entryId = globalThis.crypto?.randomUUID?.() ?? `map-${Date.now()}`;
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
    const entry = { id: entryId, name: result.mapName, updatedAt: Date.now(), state: result.state, folderId: null };
    const flushed = withActiveState(lib, map, active.updatedAt);
    setLibEdited(addLibraryEntry(flushed, entry));
    setIoText(serializeMap(result.state));
    ioFeedback(
      t.opmlImported.replace("{n}", String(result.topicCount)).replace("{name}", result.mapName),
      false,
    );
  };

  const saveToCloud = async () => {
    if (cloudSavingRef.current) return;
    cloudSavingRef.current = true;
    setCloudSaving(true);
    try {
      await saveToCloudInner();
    } finally {
      cloudSavingRef.current = false;
      setCloudSaving(false);
    }
  };
  const saveToCloudInner = async () => {
    const w = pickerWindow();
    const entryId = active.id;
    const content = serializeMap(session.map);
    const rec = cloudRecords[entryId] ?? null;
    if (rec?.backend === "drive") {
      await persistDriveMap(content);
      return;
    }
    if (!rec) {
      if (!w.showSaveFilePicker) return;
      let handle: CloudHandleLike;
      try {
        handle = await w.showSaveFilePicker({
          suggestedName: `${slugMapName(active.name)}.json`,
          types: [{ description: t.mapFileDesc, accept: { "application/json": [".json"] } }],
        });
      } catch {
        return;
      }
      if (!(await ensureWritePermission(handle))) {
        setCloudLastErrorKind("error");
        ioFeedback(t.cloudPermission.replace("{name}", handle.name), true);
        return;
      }
      try {
        await writeToHandle(handle, content);
      } catch (err) {
        cloudWriteError(err, handle.name);
        return;
      }
      await applyCloudRecord({ backend: "fsa", entryId, fileName: handle.name, content, handle });
      setCloudLastErrorKind(null);
      ioFeedback(t.savedToCloud, false);
      return;
    }
    if (!(await ensureWritePermission(rec.handle))) {
      setCloudLastErrorKind("error");
      ioFeedback(t.cloudPermission.replace("{name}", rec.fileName), true);
      return;
    }
    let cloudText: string;
    try {
      cloudText = await (await rec.handle.getFile()).text();
    } catch {
      await removeCloudRecord(entryId);
      setCloudLastErrorKind("error");
      ioFeedback(t.cloudMissing.replace("{name}", rec.fileName), true);
      return;
    }
    let normalized: string;
    try {
      normalized = normalizeCloudText(cloudText);
    } catch (err) {
      setCloudLastErrorKind("error");
      ioFeedback(t.cloudInvalid.replace("{detail}", err instanceof Error ? err.message : String(err)), true);
      return;
    }
    if (normalized === content) {
      await applyCloudRecord({ ...rec, content });
      setCloudLastErrorKind(null);
      ioFeedback(t.savedToCloud, false);
      return;
    }
    if (normalized !== rec.content) {
      const ok = await confirmOverwrite(rec.fileName);
      if (!ok) return;
    }
    try {
      await writeToHandle(rec.handle, content);
    } catch (err) {
      cloudWriteError(err, rec.fileName);
      return;
    }
    await applyCloudRecord({ ...rec, content });
    setCloudLastErrorKind(null);
    ioFeedback(t.savedToCloud, false);
  };
  const unlinkCloud = () => {
    setCloudLastErrorKind(null);
    void removeCloudRecord(active.id);
  };

  const driveServices: DriveServices = {
    configured: () => isGoogleDriveConfigured(),
    originSupported: () => isDriveOriginSupported(),
    active: () => ({ linked: cloudRecords[active.id]?.backend === "drive", email: storedDriveEmail() }),
    signIn: async () => {
      const result = await signInWithGoogle();
      setDriveRelogin(false);
      setCloudLastErrorKind((k) => (k === "relogin" ? null : k));
      return result.email;
    },
    link: async () => {
      const ok = await withCloudSaving(() => persistDriveMap(serializeMap(session.map)));
      if (!ok) throw new Error(driveFailureRef.current || t.driveSaveCancelled);
    },
    disconnect: async () => {
      await disconnectGoogle();
      setDriveRelogin(false);
      const rec = cloudRecords[active.id];
      if (rec?.backend === "drive") await removeCloudRecord(active.id);
    },
  };
  const runDriveEvent = async (event: DriveEvent) => {
    setDriveBusy(true);
    try {
      setDriveFlow(await runDrive(driveFlow, event, driveServices));
    } finally {
      setDriveBusy(false);
    }
  };
  const openDriveCard = () => {
    setGuideOpen(true);
    void runDriveEvent({ type: "OPEN" });
  };
  const saveToDriveFromPanel = async () => {
    if (!hasStoredDriveToken()) {
      if (!isGoogleDriveConfigured()) ioFeedback(t.driveNotConfigured, true);
      openDriveCard();
      return;
    }
    await withCloudSaving(() => persistDriveMap(serializeMap(session.map)));
  };

  const persistEnabledFeatures = (ids: Set<string>) => {
    try {
      window.localStorage.setItem(FEATURES_ENABLED_KEY, JSON.stringify(Object.fromEntries([...ids].map((id) => [id, true]))));
    } catch {
      // Preference only.
    }
    try {
      navigator.serviceWorker?.controller?.postMessage({ type: "KWANMIND_FEATURES", ids: [...ids] });
    } catch {
      // No service worker yet; the next enable/load re-sends the list.
    }
  };
  const buildFeaturePorts = (manifest: FeatureManifest): FeaturePorts => ({
    map: {
      selection: () => {
        const topic = getTopic(pomodoroMapRef.current, pomodoroSelRef.current);
        if (!topic) return null;
        const lang = pomodoroLangRef.current;
        return { id: topic.id, text: topic.text[lang] ?? Object.values(topic.text)[0] ?? "" };
      },
      topicText: (topicId, lang) => topicSubtreeText(pomodoroMapRef.current, topicId, lang ?? pomodoroLangRef.current),
      writeDone: (topicId, done) => {
        if (pomodoroLockedRef.current) {
          if (!lockAttemptedRef.current) {
            lockAttemptedRef.current = true;
            setLockHintPending(true);
          }
          return { ok: false, reason: "locked" };
        }
        const current = pomodoroMapRef.current;
        if (!getTopic(current, topicId)) return { ok: false, reason: "missing" };
        pomodoroCommitRef.current(setDone(current, topicId, done));
        return { ok: true };
      },
      tasks: () => pomodoroMapRef.current.nodes.filter((n) => n.done !== null).map((n) => ({ id: n.id, due: n.due ?? null, done: n.done, text: textOf(n) })),
    },
    clock: {
      now: () => Date.now(),
      every: (ms, cb) => {
        const id = window.setInterval(cb, ms);
        return () => window.clearInterval(id);
      },
    },
    storage: {
      get: () => {
        try {
          const raw = window.localStorage.getItem(manifest.storageNamespace);
          return raw ? (JSON.parse(raw) as unknown) : null;
        } catch {
          return null;
        }
      },
      set: (value) => {
        try {
          window.localStorage.setItem(manifest.storageNamespace, JSON.stringify(value));
        } catch {
          // Storage can be unavailable; the session still runs in memory.
        }
      },
      clear: () => {
        try {
          window.localStorage.removeItem(manifest.storageNamespace);
        } catch {
          // Nothing to clear.
        }
      },
    },
    notify: (message) => {
      // Time-up breaks focus silence: show even in Focus mode.
      setPomodoroToast(pomodoroUiRef.current === "en" ? message.en : message.vi);
      if (pomodoroToastTimerRef.current !== null) window.clearTimeout(pomodoroToastTimerRef.current);
      pomodoroToastTimerRef.current = window.setTimeout(() => setPomodoroToast(null), 6000);
    },
    ui: {
      palette: {
        register: (command) => {
          setFeatureRegisteredCommands((prev) =>
            prev.some((c) => c.featureId === manifest.id && c.id === command.id)
              ? prev
              : [...prev, { featureId: manifest.id, id: command.id, label: command.label, run: command.run }],
          );
        },
      },
      chip: { set: (chip) => setPomodoroChip(chip) },
      speaking: { set: (s, paused, pauseSupported, rate) => { if (manifest.id === TTS_MANIFEST.id) { setTtsSpeaking(s); setTtsPaused(!!paused); if (pauseSupported !== undefined) setTtsPauseSupported(pauseSupported); if (rate !== undefined) setTtsRate(rate); } } },
      openPanel: () => { setPanelFeatureId(manifest.id); setPomodoroPanelOpen(true); },
    },
  });
  const loadFeature = async (manifest: FeatureManifest): Promise<boolean> => {
    if (manifest.enabledWhen && !manifest.enabledWhen()) return false;
    if (featureHandlesRef.current.has(manifest.id)) return true;
    try {
      const mod = await manifest.loader();
      const handle = mod.create(buildFeaturePorts(manifest));
      featureHandlesRef.current.set(manifest.id, handle);
      if (mod.Panel) {
        setPanelByFeature((prev) => ({ ...prev, [manifest.id]: mod.Panel as ComponentType<{ t: StudioStrings; onClose?: () => void }> }));
      }
      setLoadedFeatures((prev) => new Set(prev).add(manifest.id));
      setFeatureLoadError((prev) => (prev?.id === manifest.id ? null : prev));
      return true;
    } catch {
      setFeatureLoadError({ id: manifest.id });
      return false;
    }
  };
  const toggleFeature = async (manifest: FeatureManifest) => {
    if (enabledFeatures.has(manifest.id)) {
      featureHandlesRef.current.get(manifest.id)?.dispose();
      featureHandlesRef.current.delete(manifest.id);
      const next = new Set(enabledFeatures);
      next.delete(manifest.id);
      setEnabledFeatures(next);
      persistEnabledFeatures(next);
      setLoadedFeatures((prev) => {
        const copy = new Set(prev);
        copy.delete(manifest.id);
        return copy;
      });
      setFeatureRegisteredCommands((prev) => prev.filter((c) => c.featureId !== manifest.id));
      if (manifest.id === POMODORO_MANIFEST.id) setPomodoroChip(null);
      if (manifest.id === TTS_MANIFEST.id) setTtsSpeaking(false);
      setPanelByFeature((prev) => { const copy = { ...prev }; delete copy[manifest.id]; return copy; });
      setPanelFeatureId((prev) => { if (prev === manifest.id) { setPomodoroPanelOpen(false); return null; } return prev; });
      setFeatureLoadError((prev) => (prev?.id === manifest.id ? null : prev));
      return;
    }
    const next = new Set(enabledFeatures).add(manifest.id);
    setEnabledFeatures(next);
    persistEnabledFeatures(next);
    const ok = await loadFeature(manifest);
    if (ok) {
      setClipNotice(t.featureEnabled.replace("{name}", manifest.name[ui]));
      if (manifest.ports.includes("ui.openPanel")) { setPanelFeatureId(manifest.id); setPomodoroPanelOpen(true); }
    }
  };
  useEffect(() => {
    if (featureAutoLoadRef.current) return;
    featureAutoLoadRef.current = true;
    if (enabledFeatures.size === 0) return;
    persistEnabledFeatures(enabledFeatures);
    for (const manifest of [POMODORO_MANIFEST, DUE_MANIFEST]) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time lazy load of a previously enabled package
      if (enabledFeatures.has(manifest.id)) void loadFeature(manifest);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const exportPng = async () => {
    const palette = getExportPalette();
    const svg = buildMapSvg(displayMap, {
      lang: curLang,
      maxLevel,
      palette,
      layout: mode,
      showHulls: hullOn,
      showSecond: !easyRead && maxLevel > 1,
      nodeImages: await (await import("@/lib/node-image")).loadImageDataUrls(displayMap),
    });
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
    try {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("svg load failed"));
        img.src = url;
      });
      const scale = 2;
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth * scale;
      canvas.height = img.naturalHeight * scale;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/png"),
      );
      if (!blob) return;
      const name =
        mapTitle(map)
          .replace(/[^\p{L}\p{N}+-]+/gu, "-")
          .replace(/^-+|-+$/g, "") || "kwanmind-map";
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${name}.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch {
      // Rasterizing failed; the JSON export still works.
    } finally {
      URL.revokeObjectURL(url);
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

  const exportJsonFile = () => {
    try {
      const text = serializeMap(map);
      const url = URL.createObjectURL(new Blob([text], { type: "application/json;charset=utf-8" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = exportFileName(active.name, "json");
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setIoErr(false);
      setIoMsg(t.exportedFile);
    } catch (err) {
      setIoErr(true);
      setIoMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const doImport = (raw: string) => {
    try {
      const { state: next, skippedIcons, skippedExternalLinks, skippedShapes } =
        parseMindmapTextDetailed(raw);
      setIoErr(false);
      let msg = ui === "vi" ? `Đã nhập ${next.nodes.length} chủ đề.` : `Imported ${next.nodes.length} topics.`;
      let warnings = "";
      if (skippedIcons.length) {
        const parts = skippedIcons.map((w) =>
          w.root
            ? ui === "vi"
              ? `Chủ đề gốc (“${w.id}”)`
              : `root topic (“${w.id}”)`
            : `${w.path} (“${w.id}”)`,
        );
        warnings +=
          ui === "vi"
            ? ` Đã bỏ ${skippedIcons.length} Biểu tượng: ${parts.join(", ")}.`
            : ` Skipped ${skippedIcons.length} marks: ${parts.join(", ")}.`;
      }
      if (skippedShapes.length) {
        const parts = skippedShapes.map((w) => `${w.path} (“${w.id}”)`);
        warnings +=
          ui === "vi"
            ? ` Đã bỏ ${skippedShapes.length} Hình dạng: ${parts.join(", ")}.`
            : ` Skipped ${skippedShapes.length} shapes: ${parts.join(", ")}.`;
      }
      if (skippedExternalLinks.length) {
        const parts = skippedExternalLinks.map((w) => `${w.path} (“${w.url}”)`);
        warnings +=
          ui === "vi"
            ? ` Đã bỏ ${skippedExternalLinks.length} Liên kết ngoài: ${parts.join(", ")}.`
            : ` Skipped ${skippedExternalLinks.length} external links: ${parts.join(", ")}.`;
      }
      msg += warnings;
      setImportConfirm({ next, msg, warnings, title: mapTitle(next) });
    } catch (err) {
      setIoErr(true);
      setIoMsg(err instanceof Error ? err.message : String(err));
    }
  };

  const applyImportReplace = () => {
    if (!importConfirm) return;
    const { next, msg } = importConfirm;
    setImportConfirm(null);
    commit(next);
    setCurLang(next.langs[0]);
    pick(1);
    setIoMsg(msg + t.impReplacedUndo);
  };
  const applyImportAddNew = () => {
    if (!importConfirm) return;
    const { next, title, warnings } = importConfirm;
    setImportConfirm(null);
    const flushed = withActiveState(lib, map, active.updatedAt);
    setLibEdited(addLibraryEntry(flushed, { id: newMapId(), name: title, updatedAt: Date.now(), state: next, folderId: null }));
    setIoErr(false);
    setIoMsg(t.impAddedNew.replace("{title}", title) + warnings);
  };

  const copyIoText = () => {
    void navigator.clipboard
      ?.writeText(ioText)
      .then(() => {
        setIoErr(false);
        setIoMsg(ui === "vi" ? "Đã sao chép." : "Copied.");
      })
      .catch(() => {
        setIoErr(true);
        setIoMsg(
          ui === "vi"
            ? "Hãy chọn ô rồi nhấn Ctrl/⌘+C để sao chép."
            : "Select the box, then press Ctrl/⌘+C to copy.",
        );
      });
  };

  const resetSampleMap = () => {
    const fresh = sampleState();
    commit(fresh);
    setCurLang(fresh.langs[0]);
    pick(1);
    setIoErr(false);
    setIoMsg(ui === "vi" ? "Đã nạp lại bản đồ mẫu." : "Sample map reloaded.");
  };

  const onIoFile = (file: File) => {
    void file.text().then((text) => {
      setIoText(text);
      doImport(text);
    });
  };

  const selected = getTopic(map, sel) ?? getTopic(map, 1);
  const crumbs: string[] = [];
  const crumbIds: number[] = [];
  for (let cur: Topic | undefined = selected; cur; cur = getTopic(map, cur.parent)) {
    crumbs.unshift(textOf(cur));
    crumbIds.unshift(cur.id);
  }
  const asideRows: AsideRow[] = flattenOutline(displayMap, maxLevel, false).map((n) => ({
    id: n.id,
    text: textOf(n),
    level: n.level,
    depth: crumbsDepth(map, n.id),
    active: n.id === sel,
  }));

  const sheetAssigns = activeSheet ? assignBranchColors(displayMap.nodes, activeSheet) : null;
  const lines: { d: string; id: number }[] = [];
  for (const n of visible) {
    const parent = getTopic(displayMap, n.parent);
    if (!parent || !visibleIds.has(parent.id)) continue;
    const p = posOf(parent);
    const c = posOf(n);
    const pSize = sizeOf(parent);
    const cSize = sizeOf(n);
    if (effectiveMode === "topdown") {
      const x1 = p.x + pSize.width / 2;
      const y1 = p.y + pSize.height;
      const x2 = c.x + cSize.width / 2;
      const my = (y1 + c.y) / 2;
      lines.push({ d: `M${x1} ${y1}C${x1} ${my} ${x2} ${my} ${x2} ${c.y}`, id: n.id });
      continue;
    }
    if (effectiveMode === "radial") {
      const x1 = p.x + pSize.width / 2;
      const y1 = p.y + pSize.height / 2;
      const x2 = c.x + cSize.width / 2;
      const y2 = c.y + cSize.height / 2;
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      lines.push({ d: `M${x1} ${y1}C${mx} ${my} ${mx} ${my} ${x2} ${y2}`, id: n.id });
      continue;
    }
    const onLeft = effectiveMode === "balanced" && c.x < p.x;
    const x1 = onLeft ? p.x : p.x + pSize.width;
    const x2 = onLeft ? c.x + cSize.width : c.x;
    const y1 = p.y + pSize.height / 2;
    const mx = (x1 + x2) / 2;
    lines.push({
      d: `M${x1} ${y1}C${mx} ${y1} ${mx} ${c.y + cSize.height / 2} ${x2} ${c.y + cSize.height / 2}`,
      id: n.id,
    });
  }
  const crossPaths: string[] = [];
  for (const link of map.links) {
    const a = getTopic(displayMap, link.from);
    const b = getTopic(displayMap, link.to);
    if (!a || !b || !visibleIds.has(a.id) || !visibleIds.has(b.id)) continue;
    const pa = posOf(a);
    const pb = posOf(b);
    const paSize = sizeOf(a);
    const pbSize = sizeOf(b);
    crossPaths.push(
      `M${pa.x + paSize.width / 2} ${pa.y + paSize.height}Q${(pa.x + pb.x) / 2 + paSize.width / 2} ${Math.max(pa.y + paSize.height, pb.y + pbSize.height) + 57} ${pb.x + pbSize.width / 2} ${pb.y + pbSize.height}`,
    );
  }

  // Welcome line is the single active hint while visible (ADR 0049): smart hints stay suppressed.
  const showWelcome = !welcomeSeen && view === "map" && !focusMode && !presentation;
  // Sample-map signpost (#7): unlike the dismissible welcome line, this label
  // stays on the canvas while the bundled sample map is open, so nobody mistakes
  // it for their own finished map; its button adds a topic in one tap (no double-tap).
  const showSampleChip = active.id === "sample" && view === "map" && !focusMode && !presentation;
  const hintAvail = (id: HintId, sig: string) =>
    !suppressedSigs.includes(sig) && (canShowHint(id) || activeHint?.sig === sig);
  let candidate: { id: HintId; sig: string; text: string } | null = null;
  if (!focusMode && !showWelcome) {
    if (editing !== null && hintAvail("edit", `edit:${editSeq}`)) {
      candidate = { id: "edit", sig: `edit:${editSeq}`, text: t.hintEdit };
    } else if (linkFrom !== null && hintAvail("crosslink", `link:${armSeq}`)) {
      candidate = { id: "crosslink", sig: `link:${armSeq}`, text: t.hintLink };
    } else if (locked && lockHintPending && hintAvail("lock", `lock:${lockSeq}`)) {
      candidate = { id: "lock", sig: `lock:${lockSeq}`, text: t.lockHint };
    } else if (view === "map" && childrenOf(map, 1).length === 0 && hintAvail("child", `child:${active.id}`)) {
      candidate = { id: "child", sig: `child:${active.id}`, text: t.hintChild };
    } else if (
      view === "map" &&
      modeHintPending &&
      modeHintPending.mode === mode &&
      hintAvail(mode, `mode:${modeHintPending.seq}`)
    ) {
      candidate = {
        id: mode,
        sig: `mode:${modeHintPending.seq}`,
        text: mode === "auto" ? t.hintAutoMode : mode === "topdown" ? t.hintTopdownMode : mode === "balanced" ? t.hintBalancedMode : mode === "radial" ? t.hintRadialMode : t.hintFreeMode,
      };
    } else if (view === "outline" && !isTouchCoarse && hintAvail("outline", `outline:${outlineSeq}`)) {
      candidate = { id: "outline", sig: `outline:${outlineSeq}`, text: t.hintOutline };
    } else if (levelHintPending !== null && hintAvail("level", `level:${levelHintPending}`)) {
      candidate = { id: "level", sig: `level:${levelHintPending}`, text: t.hintLevel };
    } else if (view === "map" && isTouchCoarse && sel !== 1 && hintAvail("longpress", `longpress:${active.id}`)) {
      candidate = { id: "longpress", sig: `longpress:${active.id}`, text: t.hintLongPress };
    } else if (view === "outline" && isTouchCoarse && sel !== 1 && hintAvail("doubletap", `doubletap:${outlineSeq}:${active.id}`)) {
      candidate = { id: "doubletap", sig: `doubletap:${outlineSeq}:${active.id}`, text: t.hintDoubleTap };
    } else if (view === "outline" && gripSeq > 0 && hintAvail("grip", `grip:${gripSeq}`)) {
      candidate = { id: "grip", sig: `grip:${gripSeq}`, text: t.hintGrip };
    }
  }
  const candidateSig = candidate ? `${candidate.id}:${candidate.sig}` : null;
  useEffect(() => {
    if (!candidate) return;
    if (handledSigRef.current === candidate.sig) return;
    handledSigRef.current = candidate.sig;
    // One-time-per-episode activation; the guarded ref keeps this idempotent.
    setActiveHint({ id: candidate.id, sig: candidate.sig });
    if (candidate.id !== "crosslink") {
      const id = candidate.id;
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHintStore((st) => (st[id].off ? st : { ...st, [id]: { n: st[id].n + 1, off: st[id].off } }));
    }
    const sig = candidate.sig;
    const timer = window.setTimeout(() => {
      setActiveHint((cur) => (cur?.sig === sig ? null : cur));
      setSuppressedSigs((arr) => (arr.includes(sig) ? arr : [...arr, sig]));
    }, 6000);
    return () => window.clearTimeout(timer);
    // candidateSig identifies the episode; candidate itself is rebuilt each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateSig]);

  const selTopic = selected;
  const ctxTopic = ctxMenu ? getTopic(map, ctxMenu.id) : undefined;
  const selChildren = selTopic ? childrenOf(map, selTopic.id) : [];
  const showFloatbar =
    view === "map" && !presentation && !focusMode && editing === null && drag === null && !!selTopic && visibleIds.has(selTopic.id);
  const floatCount = !selTopic ? 0 : selTopic.id === 1 ? 1 : narrow480 ? 4 : selChildren.length > 0 ? 6 : 5;
  // The floatbar is a child of .km-canvas but OUTSIDE the scale(zoomLevel)
  // world div, so its left/top are outer-canvas pixels (world coords times
  // zoom), while the buttons keep their screen size (48px, ADR 0044) at
  // every zoom. PR #48 dropped the zoom factor assuming the bar sat inside
  // the scaled world; it does not, so the bar drifted off the selected
  // topic as soon as zoom differed from 1.
  const fbButton = 48; // --control-min (ADR 0044); label row adds ~26px height / wider buttons
  // ADR 0061: floatbar text labels are full-length on wide screens (wider than
  // the old per-button estimate), so measure the real bar width and use it for
  // placement; at <=480px labels are hidden, leaving the icon-only bar.
  const fbRef = useRef<HTMLDivElement | null>(null);
  const [fbMeasW, setFbMeasW] = useState(0);
  const [fbMeasH, setFbMeasH] = useState(0);
  useEffect(() => {
    const el = fbRef.current;
    if (!showFloatbar || !el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      setFbMeasW(r.width);
      setFbMeasH(r.height);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [showFloatbar, floatCount, selTopic?.id, ui]);
  const fbEstW = fbMeasW > 0 ? fbMeasW : floatCount * (narrow480 ? 52 : 62) + Math.max(0, floatCount - 1) * 4 + 8;
  const fbEstH = fbMeasH > 0 ? fbMeasH : fbButton + 26;
  const selPos = selTopic ? posOf(selTopic) : null;
  let fbLeft = 0;
  let fbTop = 0;
  if (selPos && selTopic) {
    const selSize = sizeOf(selTopic);
    const z = zoomLevel;
    const selLeft = selPos.x * z;
    const selRight = selLeft + selSize.width * z;
    const selTop = selPos.y * z;
    const selH = selSize.height * z;
    const canvasOuterW = canvasW * z;
    const canvasOuterH = canvasH * z;
    // Visible stage rect in outer-canvas coords; subtract the auto margin
    // the flex-centred canvas gets when it is smaller than the stage.
    const hasViewport = stageView.w > 0 && stageView.h > 0;
    const visLeft = stageView.x - Math.max(0, (stageView.w - canvasOuterW) / 2);
    const visTop = stageView.y - Math.max(0, (stageView.h - canvasOuterH) / 2);
    const visRight = visLeft + stageView.w;
    const visBottom = visTop + stageView.h;
    // Audit C2: anchor the bar directly beside the SELECTED topic, centred
    // on it just above (fallback just below), clamped into the visible stage.
    const selCenterX = (selLeft + selRight) / 2;
    fbLeft = selCenterX - fbEstW / 2;
    const aboveTop = selTop - fbEstH - 8;
    fbTop = hasViewport && aboveTop < visTop ? selTop + selH + 8 : aboveTop;
    if (hasViewport) {
      const loX = Math.max(0, visLeft);
      const hiX = visRight - fbEstW;
      fbLeft = hiX >= loX ? Math.min(Math.max(fbLeft, loX), hiX) : Math.max(0, fbLeft);
      const loY = Math.max(0, visTop);
      const hiY = visBottom - fbEstH;
      fbTop = hiY >= loY ? Math.min(Math.max(fbTop, loY), hiY) : Math.max(0, fbTop);
    } else {
      fbLeft = Math.max(0, fbLeft);
      fbTop = Math.max(0, fbTop);
    }
    // The clamp above can push the bar back over the selected topic (near a
    // stage edge), swallowing the second click of a double-click edit.
    // Keep the bar off the topic itself whenever a free side exists.
    const overlapsSel =
      fbLeft < selRight && fbLeft + fbEstW > selLeft && fbTop < selTop + selH && fbTop + fbEstH > selTop;
    if (overlapsSel) {
      const below = selTop + selH + 8;
      fbTop = !hasViewport || below + fbEstH <= visBottom ? below : Math.max(0, selTop - fbEstH - 8);
    }
  }
  const cloudStatus: Record<string, { fileName: string; dirty: boolean }> = {};
  if (libOpen || ioOpen) {
    for (const e of lib.entries) {
      const rec = cloudRecords[e.id];
      if (rec) {
        cloudStatus[e.id] = {
          fileName: rec.fileName,
          dirty: serializeMap(e.id === active.id ? session.map : e.state) !== rec.content,
        };
      }
    }
  }
  const activeCloudRec = cloudRecords[active.id] ?? null;
  const cloudNewerOnCloud =
    activeCloudRec?.backend === "drive" &&
    cloudNewerCheck?.key === `${active.id}:${activeCloudRec.fileId}:${activeCloudRec.content}` &&
    cloudNewerCheck.value;
  const activeSerialized = serializeMap(session.map);
  const fsaSupported = cloudFileSupport();
  const activeCloudStatus = deriveCloudStatus({
    supported: activeCloudRec?.backend === "drive" ? true : cloudHeaderSupported,
    rec: activeCloudRec,
    serialized: activeSerialized,
    saving: cloudSaving,
    lastErrorKind: cloudLastErrorKind,
    relogin: driveRelogin && activeCloudRec?.backend === "drive",
    newerOnCloud: cloudNewerOnCloud,
  });
  const cloudStatusLabel =
    activeCloudStatus === "clean"
      ? t.cloudCleanNamed.replace("{file}", activeCloudRec?.fileName ?? "")
      : activeCloudStatus === "dirty"
        ? t.cloudDirtyNamed.replace("{file}", activeCloudRec?.fileName ?? "")
        : activeCloudStatus === "saving"
          ? t.cloudSavingLabel
          : activeCloudStatus === "failed"
            ? t.cloudFailedLabel
            : activeCloudStatus === "relogin"
              ? t.cloudReloginLabel
              : activeCloudStatus === "unsupported"
                ? t.cloudUnsupportedLabel
                : activeCloudStatus === "newer"
                  ? t.cloudNewerLabel
                  : t.cloudUnlinked;
  const cloudBadgeLabel =
    activeCloudStatus === "dirty" ? t.cloudBadgeDirty : activeCloudStatus === "failed" ? t.cloudBadgeFailed : activeCloudStatus === "relogin" ? t.cloudBadgeRelogin : activeCloudStatus === "newer" ? t.cloudBadgeNewer : null;
  // ADR 0067: one button = one job — always toggles the Cloud panel (except while saving).
  // Saving happens only via the labelled button inside the panel, never directly from here.
  const cloudTogglesPanel = true;
  const onCloudPress = () => {
    if (activeCloudStatus === "saving") return;
    if (!ioOpen) setIoInitialTab("cloud");
    setIoOpen((v) => !v);
  };
  const cloudPanelInfo = {
    supported: fsaSupported,
    fileName: activeCloudRec?.fileName ?? null,
    dirty: activeCloudRec ? activeSerialized !== activeCloudRec.content : false,
    backend: activeCloudRec?.backend ?? null,
    driveConfigured: isGoogleDriveConfigured(),
    newerOnCloud: cloudNewerOnCloud,
  };

  const guideServices: FirstMapServices = {
    apply: async (payload, signal) => {
      if (locked) throw new Error(t.lockedReviewHint);
      if (signal.aborted) throw new Error("aborted");
      let next = map;
      const name = payload.centerName.trim();
      const rootNow = getTopic(map, 1);
      if (name && rootNow && name !== (rootNow.text[curLang] ?? "")) {
        next = setText(next, 1, curLang, name);
      }
      for (const b of payload.branches) {
        const nm = b.trim();
        if (!nm) continue;
        if (childrenOf(next, 1).some((c) => (c.text[curLang] ?? "").trim().toLowerCase() === nm.toLowerCase())) continue;
        next = addTopic(next, 1, curLang, nm).state;
      }
      if (next !== map) commit(next);
    },
  };
  const runFlow = (ev: FirstMapEvent) => {
    if (flowBusyRef.current) return;
    flowBusyRef.current = true;
    setFlowBusy(true);
    void (async () => {
      const { runFirstMap } = await import("@/lib/guide/first-map-machine");
      return runFirstMap(flow, ev, guideServices);
    })()
      .then((next) => setFlow(next))
      .finally(() => {
        flowBusyRef.current = false;
        setFlowBusy(false);
      });
  };
  const guideReviewLines: string[] = [];
  if (flow.step === "review") {
    const rootNow = getTopic(map, 1);
    const nm = (flow.centerName ?? "").trim();
    if (rootNow && nm && nm !== (rootNow.text[curLang] ?? "")) {
      guideReviewLines.push(`${t.reviewRename}: ${rootNow.text[curLang] ?? ""} → ${nm}`);
    }
    for (const b of flow.branches) {
      if (!childrenOf(map, 1).some((c) => (c.text[curLang] ?? "").trim().toLowerCase() === b.toLowerCase())) {
        guideReviewLines.push(`${t.reviewAdd}: ${b}`);
      }
    }
    if (!guideReviewLines.length) guideReviewLines.push(t.reviewNothing);
  }

  const enterFocus = () => {
    setLibOpen(false);
    closeMore();
    setIoOpen(false);
    closeMore();
    setGuideOpen(false);
    setFrOpen(false);
    setPomodoroPanelOpen(false);
    setPomodoroToast(null);
    setFocusMode(true);
  };
  /* eslint-disable react-hooks/refs -- command handlers run only on user activation */
  const paletteCommands: PaletteCommand[] = (() => {
    const V = STR.vi;
    const E = STR.en;
    const cmd = (
      id: string,
      vi: string,
      en: string,
      run: () => void,
      shortcut?: string,
      disabled?: boolean,
      disabledReason?: { vi: string; en: string },
    ): PaletteCommand => ({
      id,
      label: ui === "vi" ? vi : en,
      labelVi: vi,
      labelEn: en,
      shortcut,
      disabled,
      disabledReason: disabledReason ? (ui === "vi" ? disabledReason.vi : disabledReason.en) : undefined,
      run,
    });
    const zoomOut = () => zoomKeepingCenter(stepManualZoom(zoomRef.current, -1));
    const zoomIn = () => zoomKeepingCenter(stepManualZoom(zoomRef.current, 1));
    if (focusMode) {
      return [
        cmd("zoomOut", V.zoomOut, E.zoomOut, zoomOut),
        cmd("zoomIn", V.zoomIn, E.zoomIn, zoomIn),
        cmd("fit", V.fit, E.fit, fitZoom),
        cmd("root", V.rootTip, E.rootTip, centreRoot),
        cmd("undo", V.undone, E.undone, undo, "Ctrl/⌘+Z", locked || !session.undoStack.length, !session.undoStack.length ? { vi: V.undoNoneReason, en: E.undoNoneReason } : locked ? { vi: V.blockedLockedNote ?? "", en: E.blockedLockedNote ?? "" } : undefined),
        cmd("redo", V.redone, E.redone, redo, "Shift+Ctrl/⌘+Z", locked || !session.redoStack.length, !session.redoStack.length ? { vi: V.redoNoneReason, en: E.redoNoneReason } : locked ? { vi: V.blockedLockedNote ?? "", en: E.blockedLockedNote ?? "" } : undefined),
        cmd("exitFocus", V.exitFocus, E.exitFocus, () => setFocusMode(false)),
        cmd("present", V.present, E.present, enterPresentation),
      ];
    }
    const out: PaletteCommand[] = [];
    if (view === "map" && selTopic) {
      out.push(cmd("child", V.child, E.child, () => addChildAndEdit(sel), "Tab", locked));
      if (selTopic.id !== 1) {
        out.push(
          cmd("sibling", V.sibling, E.sibling, () => addSiblingAndEdit(sel), "Enter", locked),
          cmd("checkbox", V.checkbox, E.checkbox, () =>
            commit(setDone(map, sel, selTopic.done === null ? false : null)), undefined, locked),
          cmd("multi", V.multi, E.multi, () => pick(sel)),
          cmd("crosslink", V.crosslink, E.crosslink, toggleCrosslink, "Ctrl/⌘+L", locked),
          cmd("openRail", V.openRail, E.openRail, openRail),
          cmd("del", V.del, E.del, deleteSelected, "Del", locked),
        );
        if (selChildren.length > 0) {
          out.push(
            cmd("collapse", V.collapse, E.collapse, () =>
              commit(setCollapsed(map, sel, !selTopic.collapsed)),
            ),
          );
        }
      }
    }
    out.push(
      cmd("map", V.map, E.map, () => {
        clearOutlineSearch();
        setView("map");
      }),
      cmd("outline", V.outline, E.outline, () => setView("outline")),
      cmd("library", V.library, E.library, () => {
        libOpenerRef.current = narrow480 ? "more" : "burger";
        setLibOpen((v) => !v);
        closeMore();
      }),
      cmd("level1", `${V.detailLevel} — ${V.short}`, `${E.detailLevel} — ${E.short}`, () => trackLevelChange(1)),
      cmd("level2", `${V.detailLevel} — ${V.details}`, `${E.detailLevel} — ${E.details}`, () => trackLevelChange(2)),
      cmd("level3", `${V.detailLevel} — ${V.full}`, `${E.detailLevel} — ${E.full}`, () => trackLevelChange(3)),
    );
    out.push(
      cmd("findReplace", V.frCommand, E.frCommand, () => openFindReplace(moreBtnRef.current), "Ctrl/⌘+F", locked, locked ? { vi: V.blockedLockedNote ?? "", en: E.blockedLockedNote ?? "" } : undefined),
    );
    if (view === "map") {
      out.push(
        cmd("zoomOut", V.zoomOut, E.zoomOut, zoomOut),
        cmd("zoomIn", V.zoomIn, E.zoomIn, zoomIn),
        cmd("fit", V.fit, E.fit, fitZoom),
        cmd("root", V.rootTip, E.rootTip, centreRoot),
        cmd("layoutAuto", V.layoutAuto, E.layoutAuto, () => chooseMode("auto")),
        cmd("layoutTopdown", V.layoutTopdown, E.layoutTopdown, () => chooseMode("topdown")),
        cmd("layoutBalanced", V.layoutBalanced, E.layoutBalanced, () => chooseMode("balanced")),
        cmd("layoutRadial", V.layoutRadial, E.layoutRadial, () => chooseMode("radial")),
        cmd("layoutFree", V.layoutFree, E.layoutFree, () => chooseMode("free")),
      );
    }
    out.push(
      cmd("expandAll", V.expandAll, E.expandAll, expandAll, undefined, expandAllDisabled, expandAllDisabled ? { vi: V.alreadyExpanded, en: E.alreadyExpanded } : undefined),
      cmd("collapseAll", V.collapseAll, E.collapseAll, collapseAll, undefined, collapseAllDisabled, collapseAllDisabled ? { vi: childrenOf(map, 1).length === 0 ? V.noBranchesYet : V.alreadyCollapsed, en: childrenOf(map, 1).length === 0 ? E.noBranchesYet : E.alreadyCollapsed } : undefined),
      cmd("undo", V.undone, E.undone, undo, "Ctrl/⌘+Z", locked || !session.undoStack.length, !session.undoStack.length ? { vi: V.undoNoneReason, en: E.undoNoneReason } : locked ? { vi: V.blockedLockedNote ?? "", en: E.blockedLockedNote ?? "" } : undefined),
      cmd("redo", V.redone, E.redone, redo, "Shift+Ctrl/⌘+Z", locked || !session.redoStack.length, !session.redoStack.length ? { vi: V.redoNoneReason, en: E.redoNoneReason } : locked ? { vi: V.blockedLockedNote ?? "", en: E.blockedLockedNote ?? "" } : undefined),
      cmd("focus", V.focusMode, E.focusMode, enterFocus),
      cmd("history", V.historyTitle, E.historyTitle, () => setHistoryOpen(true)),
      cmd("png", V.exportPng, E.exportPng, () => void exportPng()),
      cmd("filemap", V.fileMap, E.fileMap, () => { setIoInitialTab("file"); setIoOpen((v) => !v); }),
      cmd("guide", V.guideAssistant, E.guideAssistant, () => setGuideOpen(true)),
      cmd("present", V.present, E.present, enterPresentation),
    );
    for (const fc of commandsForEnabledFeatures(enabledFeatures, loadedFeatures)) {
      out.push(
        cmd(fc.id, fc.label.vi, fc.label.en, () =>
          featureHandlesRef.current.get(fc.featureId)?.runCommand(fc.id),
        ),
      );
    }
    for (const rc of featureRegisteredCommands) {
      if (!out.some((c) => c.id === rc.id)) out.push(cmd(rc.id, rc.label.vi, rc.label.en, rc.run));
    }
    return out;
  })();
  /* eslint-enable react-hooks/refs */

  const startRailResize = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = effRailWidth;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => setRailWidth(startW + (startX - ev.clientX));
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
  };
  const onRailResizeKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      setRailWidth(effRailWidth + 8);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      setRailWidth(effRailWidth - 8);
    } else if (e.key === "Home") {
      e.preventDefault();
      setRailWidth(railMin);
    } else if (e.key === "End") {
      e.preventDefault();
      setRailWidth(railMax);
    }
  };
  const startSheetDrag = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const startY = e.clientY;
    const startH =
      dragSheetH ??
      (sheetStop === "expanded" ? (kbInset > 0 ? vvHeight : window.innerHeight * 0.85) : window.innerHeight * 0.3);
    gripMovedRef.current = false;
    const move = (ev: PointerEvent) => {
      if (Math.abs(ev.clientY - startY) > 6) gripMovedRef.current = true;
      setDragSheetH(Math.max(60, startH - (ev.clientY - startY)));
    };
    const up = (ev: PointerEvent) => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      const h = startH - (ev.clientY - startY);
      setDragSheetH(null);
      const ratio = h / window.innerHeight;
      if (ratio < 0.15) closeRail();
      else if (ratio < 0.57) setSheetStop("collapsed");
      else setSheetStop("expanded");
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
  };
  const sheetHeightCss =
    dragSheetH !== null
      ? `${dragSheetH}px`
      : kbInset > 0 && sheetStop === "expanded"
        ? `${vvHeight}px`
        : kbInset > 0
          ? `${Math.round(vvHeight * 0.45)}px`
          : sheetStop === "expanded"
            ? "85dvh"
            : "30dvh";


  return (
    <main
      className={`km-main${focusMode ? " focus-mode" : ""}${presentation ? " presenting" : ""}${libOpen ? " lib-open" : ""}`}
      style={{
        background: activeRuntime
          ? activeRuntime.colors.bg
          : stageStyle === "mono" || stageStyle.startsWith("custom:") || stageStyle.startsWith("gallery:")
            ? "var(--surface)"
            : STAGE_EXPORT_PALETTES[stageStyle as Exclude<StageStyle, "mono">].bg,
      }}
    >
      {focusMode ? null : (
      <header className="km-top">
        <span className="km-popwrap km-libwrap">
          <button ref={burgerBtnRef} className={libOpen ? "on" : ""} aria-label={libOpen ? t.closeLibrary : t.openLibrary} title={libOpen ? t.closeLibrary : t.openLibrary} aria-expanded={libOpen} onClick={() => { libOpenerRef.current = "burger"; setLibOpen((v) => !v); closeMore(); }}>
            <HeaderIcon id="burger" />
            <span className="km-easy-label">{libOpen ? t.closeLibrary : t.openLibrary}</span>
          </button>
          {libOpen ? (
            <>
              <button
                className="km-drawerscrim"
                aria-label={t.closeRail}
                onClick={() => setLibOpen(false)}
              />
              <LibraryPanel
                t={t}
                ui={ui}
                lib={lib}
                onCreate={createMap}
                onCreateFromTemplate={(id) => { void createMapFromTemplate(id); }}
                userTemplates={userTemplates}
                onCreateFromUserTemplate={createMapFromUserTemplate}
                onSaveCurrentAsTemplate={saveCurrentAsUserTemplate}
                onSwitch={switchToMap}
                onRename={renameMap}
                onDelete={deleteMap}
                onRestore={restoreMap}
                onPurge={purgeMapForever}
                onPurgeAll={purgeAllTrashForever}
                onRestoreExpiringAll={restoreExpiringMaps}
                cloudSupported={cloudFileSupport()}
                cloudStatus={cloudStatus}
                onOpenFromCloud={() => void openFromCloud()}
                onClose={() => setLibOpen(false)}
                closeOnSelect={narrow}
                initialExpanded={libExpandedInit}
                onExpandedChange={onLibExpandedChange}
                libSearchText={libSearchText}
                onLibSearchTextChange={setLibSearchText}
                libSearchQuery={libSearchQuery}
                onLibSearchQueryChange={setLibSearchQuery}
                libColorFilter={libColorFilter}
                onLibColorFilterChange={setLibColorFilter}
                libSort={libSort}
                onLibSortChange={setLibSort}
                onCreateFolder={createFolder}
                onRenameFolder={renameFolder}
                onDeleteFolder={deleteFolder}
                onMoveEntry={moveEntryToFolder}
              />
            </>
          ) : null}
        </span>
        {topRenameDraft !== null ? (
          <input
            className="km-mapname km-mapname-input"
            type="text"
            value={topRenameDraft}
            aria-label={t.rename}
            data-testid="topbar-rename-input"
            autoFocus
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setTopRenameDraft(e.target.value)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") {
                renameMap(active.id, topRenameDraft);
                setTopRenameDraft(null);
              } else if (e.key === "Escape") {
                topRenameCancelledRef.current = true;
                setTopRenameDraft(null);
              }
            }}
            onBlur={() => {
              if (topRenameCancelledRef.current) { topRenameCancelledRef.current = false; return; }
              renameMap(active.id, topRenameDraft);
              setTopRenameDraft(null);
            }}
          />
        ) : locked ? (
          <button
            type="button"
            className="km-mapname km-mapname-btn"
            data-testid="topbar-mapname"
            aria-disabled={true}
            aria-label={t.blockedLockedReason.replace("{label}", t.rename)}
            title={`${active.name} — ${t.blockedLockedReason.replace("{label}", t.rename)}`}
          ><span className="km-mapname-text">{active.name}</span></button>
        ) : (
          <button
            type="button"
            className="km-mapname km-mapname-btn"
            data-testid="topbar-mapname"
            aria-label={`${t.rename}: ${active.name}`}
            title={active.name}
            onClick={() => { topRenameCancelledRef.current = false; setTopRenameDraft(active.name); }}
          ><span className="km-mapname-text">{active.name}</span></button>
        )}
        <div className="km-seg" role="group" aria-label={t.viewGroup}>
          <button className={view === "map" ? "on" : ""} aria-label={t.map} aria-pressed={view === "map"} onClick={() => { clearOutlineSearch(); setView("map"); }}>
            <span className="km-seglabel">{t.map}</span>
          </button>
          <button className={view === "outline" ? "on" : ""} aria-label={t.outline} aria-pressed={view === "outline"} onClick={() => setView("outline")}>
            <span className="km-seglabel">{t.outline}</span>
          </button>
        </div>
        <div className="km-topright">
        <button
          className={`km-easybtn${easyRead ? " on" : ""}`}
          aria-label={`${t.easyRead}: ${t.easyReadDesc}`}
          title={`${t.easyRead} — ${t.easyReadDesc}`}
          aria-pressed={easyRead}
          data-testid="easy-read-shortcut"
          onClick={() => setEasyRead(!easyRead)}
        >
          <span className="km-easybtn-label">{t.easyShort}</span>
          <span className={`km-togglepill${easyRead ? " on" : ""}`}>{easyRead ? t.easyReadOn : t.easyReadOff}</span>
        </button>
        <span className="km-popwrap">
          <button
            ref={themeBtnRef}
            className="km-iconbtn km-themebtn"
            aria-label={`${t.themeQuick}: ${themeLabel}`}
            title={`${t.themeQuick}: ${themeLabel}`}
            data-testid="theme-quick-toggle"
            aria-haspopup="menu"
            aria-expanded={themeMenuOpen}
            onClick={() => setThemeMenuOpen((v) => !v)}
          >
            <span className="km-seglabel">{theme === "auto" ? t.themeAuto : themeLabel}</span>
          </button>
          {themeMenuOpen ? (
            <>
              <button className="km-popscrim" aria-label={t.themeQuick} onClick={() => setThemeMenuOpen(false)} />
              <div className="km-pop km-themepop" role="menu" aria-label={t.themePick} onKeyDown={(e) => { if (e.key === "Escape") { setThemeMenuOpen(false); themeBtnRef.current?.focus(); } }}>
                <div className="km-lb">{t.themeGroup}</div>
                <div className="km-seg km-popseg" role="group" aria-label={t.themeGroup}>
                  {([
                      ["auto", themeAutoLabel],
                    ["light", t.themeLight],
                    ["dark", t.themeDark],
                    ["contrast", t.themeContrast],
                  ] as [ThemeMode, string][]).map(([value, label]) => (
                    <button key={value} className={theme === value ? "on" : ""} role="menuitemradio" aria-checked={theme === value} data-testid={`theme-pick-${value}`} onClick={() => { setTheme(value); setThemeMenuOpen(false); }}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </span>
        <button
          ref={cloudBtnRef}
          className={`km-iconbtn km-cloudbtn${activeCloudStatus === "dirty" || (cloudTogglesPanel && ioOpen) ? " on" : ""}`}
          aria-label={cloudStatusLabel}
          title={cloudStatusLabel}
          aria-expanded={cloudTogglesPanel ? ioOpen : undefined}
          aria-disabled={activeCloudStatus === "saving"}
          data-cloud-status={activeCloudStatus}
          onClick={onCloudPress}
        >
          <HeaderIcon id="cloud" cloudState={activeCloudStatus} />
          <span className="km-cloudword">{t.cloudWord}</span>
        </button>
        {locked ? (
          <span className="km-narrow-lockchip" role="status"><HeaderIcon id="lock" /><span>{t.narrowLocked}</span></span>
        ) : null}
        {activeCloudStatus === "dirty" || activeCloudStatus === "saving" || activeCloudStatus === "failed" || activeCloudStatus === "relogin" || activeCloudStatus === "newer" ? (
          <span className="km-narrow-clouddot" role="status" aria-label={`${t.cloudAttention}: ${cloudStatusLabel}`} title={cloudStatusLabel} data-cloud-attention={activeCloudStatus}>{cloudBadgeLabel ? <span className="km-cloudbadge">{cloudBadgeLabel}</span> : null}</span>
        ) : null}
        <button
          className={`km-iconbtn km-lockbtn${locked ? " on" : ""}`}
          aria-label={locked ? t.unlockEditing : t.lockEditing}
          title={locked ? t.unlockEditing : t.lockEditing}
          aria-pressed={locked}
          onClick={toggleLock}
        >
          <HeaderIcon id={locked ? "lock" : "unlock"} />
          <span className="km-easy-label">{locked ? t.unlockEditing : t.lockEditing}</span>
        </button>
        <button
          ref={guideBtnRef}
          className={`km-iconbtn km-guidebtn${guideOpen ? " on" : ""}`}
          aria-label={t.guideAssistant}
          title={t.guideAssistant}
          aria-pressed={guideOpen}
          onClick={() => setGuideOpen((v) => !v)}
        >
          <HeaderIcon id="guide" />
          <span className="km-easy-label">{t.guideShort}</span>
        </button>
        <button className="km-iconbtn km-presentbtn" aria-label={t.present} title={t.present} onClick={() => enterPresentation()}>{t.present}</button>
        <span className="km-popwrap">
          <button ref={moreBtnRef} className="km-iconbtn km-morebtn" aria-label={t.moreActions} title={t.moreActions} aria-expanded={moreOpen} onClick={() => { const open = morePage === null; setMorePage(open ? "more" : null); setLibOpen(false); if (open) requestAnimationFrame(() => displayRowRef.current?.focus()); }}>
            <HeaderIcon id="more" />
            <span className="km-easy-label">{t.moreActions}</span>
          </button>
          {morePage ? (
            <>
              <button
                className="km-popscrim"
                aria-label={t.moreActions}
                onClick={morePage === "display" ? backToMore : closeMore}
              />
              <div className="km-pop km-displaypop" {...(morePage === "display" ? { role: "dialog" as const, "aria-label": t.display } : {})}>
                {morePage === "display" ? (
                  <>
                    <button ref={backBtnRef} className="km-backbtn" onClick={backToMore}>
                      {"← "}{t.backBtn}{" — "}{t.moreActions}
                    </button>
<div className="km-lb">{t.themeGroup} · {t.scopeThisDevice}</div>
                <div className="km-seg km-popseg" role="group" aria-label={t.themeGroup}>
                  {(
                    [
                    ["auto", themeAutoLabel],
                      ["light", t.themeLight],
                      ["dark", t.themeDark],
                      ["contrast", t.themeContrast],
                    ] as [ThemeMode, string][]
                  ).map(([value, label]) => (
                    <button key={value} className={theme === value ? "on" : ""} aria-pressed={theme === value} onClick={() => setTheme(value)}>
                      {label}
                    </button>
                  ))}
                </div>
                <div className="km-lb">{t.canvasStyle} · {t.scopeThisDevice}</div>
                <div className="km-seg km-popseg" role="group" aria-label={t.canvasStyle}>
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
                      aria-pressed={stageStyle === value}
                      onClick={() => chooseStageStyle(value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <div className="km-lb">{t.canvasGallery}</div>
                <div className="km-gallery" role="group" aria-label={t.canvasGallery}>
                  {STYLE_GALLERY.map((g) => (
                    <button
                      key={g.id}
                      className={stageStyle === `gallery:${g.id}` ? "on" : ""}
                      aria-pressed={stageStyle === `gallery:${g.id}`}
                      title={ui === "vi" ? g.nameVi : g.nameEn}
                      onClick={() => chooseStageStyle(`gallery:${g.id}`)}
                    >
                      <span className="km-gal-sw" style={{ background: g.colors.bg, borderColor: g.colors.line }}>
                        <span className="km-gal-node" aria-hidden="true" style={{ background: g.colors.nodeBg, color: g.colors.nodeText, borderColor: g.colors.root }}>{ui === "vi" ? g.nameVi : g.nameEn}</span>
                      </span>
                      <span className="km-stage-name">{ui === "vi" ? g.nameVi : g.nameEn}</span>
                    </button>
                  ))}
                </div>
                <div className="km-lb">{t.canvasSheets}</div>
                <div className="km-sheets" role="group" aria-label={t.canvasSheets}>
                  {STYLE_SHEETS.map((sh) => (
                    <div key={sh.id} className={stageStyle === `sheet:${sh.id}` ? "km-sheet on" : "km-sheet"}>
                      <button
                        className="km-sheet-pick"
                        aria-pressed={stageStyle === `sheet:${sh.id}`}
                        title={ui === "vi" ? sh.nameVi : sh.nameEn}
                        onClick={() => chooseStageStyle(`sheet:${sh.id}`)}
                      >
                        <span className="km-sheet-prev" style={{ background: sh.colors.bg }}>
                          <span className="km-sheet-root" aria-hidden="true" style={{ background: sh.colors.root, color: sh.colors.nodeText }}>{ui === "vi" ? sh.nameVi : sh.nameEn}</span>
                          {sh.branchColors.slice(0, 3).map((bc, i) => (
                            <span
                              key={i}
                              className="km-sheet-leaf"
                              style={sh.mode === "fill" ? { background: bc.bg, color: bc.text, borderColor: bc.bg } : sh.mode === "lines" ? { borderColor: bc.bg } : { borderColor: bc.bg, background: sh.colors.nodeBg, color: sh.colors.nodeText }}
                            />
                          ))}
                        </span>
                        <span className="km-stage-name">{ui === "vi" ? sh.nameVi : sh.nameEn}</span>
                      </button>
                      <button onClick={() => openStyleEditorFromSheet(sh.id)} title={t.sheetFromSample}>{t.canvasEdit}</button>
                    </div>
                  ))}
                </div>
                <div className="km-lb">{t.canvasMine}</div>
                {canvasStylesState.styles.map((s) => (
                  <div key={s.id} className="km-seg km-popseg" role="group" aria-label={s.name}>
                    <button
                      className={stageStyle === `custom:${s.id}` ? "on" : ""}
                      aria-pressed={stageStyle === `custom:${s.id}`}
                      onClick={() => chooseStageStyle(`custom:${s.id}`)}
                    >
                      {s.name}
                    </button>
                    <button onClick={() => openStyleEditorEdit(s)}>{t.canvasEdit}</button>
                  </div>
                ))}
                <button
                  disabled={canvasStylesState.styles.length >= MAX_CUSTOM_STYLES}
                  title={
                    canvasStylesState.styles.length >= MAX_CUSTOM_STYLES
                      ? t.canvasMaxReached
                      : undefined
                  }
                  onClick={() => openStyleEditorCreate()}
                >
                  {t.canvasNew}
                </button>
                <>
                <span className="km-sep km-seph" aria-hidden="true" />
                <div className="km-lb">{t.layoutGroup} · {t.scopeThisMap}</div>
                <div className="km-seg km-popseg" role="group" aria-label={t.layoutGroup}>
                  <button className={mode === "auto" ? "on" : ""} aria-pressed={mode === "auto"} onClick={() => chooseMode("auto")}>
                    {t.layoutAuto}
                  </button>
                  <button className={mode === "topdown" ? "on" : ""} aria-pressed={mode === "topdown"} onClick={() => chooseMode("topdown")}>
                    {t.layoutTopdown}
                  </button>
                  <button className={mode === "balanced" ? "on" : ""} aria-pressed={mode === "balanced"} onClick={() => chooseMode("balanced")}>
                    {t.layoutBalanced}
                  </button>
                  <button className={mode === "radial" ? "on" : ""} aria-pressed={mode === "radial"} onClick={() => chooseMode("radial")}>
                    {t.layoutRadial}
                  </button>
                  <button className={mode === "free" ? "on" : ""} aria-pressed={mode === "free"} onClick={() => chooseMode("free")}>
                    {t.layoutFree}
                  </button>
                </div>
                </>
                <div className="km-lb">{t.uiLanguage} · {t.scopeThisDevice}</div>
                <div className="km-seg km-popseg" role="group" aria-label={t.uiLanguage}>
                  <button className={ui === "vi" ? "on" : ""} aria-label={`${t.uiLanguage}: ${t.langVi}`} aria-pressed={ui === "vi"} onClick={() => setUi("vi")}>
                    {t.langVi}
                  </button>
                  <button className={ui === "en" ? "on" : ""} aria-label={`${t.uiLanguage}: ${t.langEn}`} aria-pressed={ui === "en"} onClick={() => setUi("en")}>
                    {t.langEn}
                  </button>
                </div>
                <span className="km-sep km-seph" aria-hidden="true" />
                <button
                  className={easyRead ? "on" : ""}
                  aria-pressed={easyRead}
                  data-testid="easy-read-display-toggle"
                  onClick={() => setEasyRead(!easyRead)}
                >
                  <span>{t.easyRead}</span>
                  <span className={`km-togglepill${easyRead ? " on" : ""}`}>{easyRead ? t.easyReadOn : t.easyReadOff}</span>
                </button>
                <div className="km-lb" data-testid="easy-read-desc">{t.easyReadDesc}</div>
                <div className="km-lb">{t.branchHull}</div>
                <button
                  className={hullOn ? "on" : ""}
                  aria-pressed={hullOn}
                  data-testid="hull-toggle"
                  onClick={() => setHullOn(!hullOn)}
                >
                  <span>{t.branchHull}</span>
                  <span aria-hidden="true" className={`km-togglepill${hullOn ? " on" : ""}`}>{hullOn ? t.featureOn : t.featureOff}</span>
                </button>
                <div className="km-lb">{t.textSize} · {t.scopeThisDevice}</div>
                <div className="km-seg km-popseg" role="group" aria-label={t.textSize}>
                  <button
                    aria-label={t.textSmaller}
                    disabled={textScale <= 100}
                    onClick={() => setTextScale(textScale - 12)}
                  >
                    {"A−"}
                  </button>
                  <span className="km-scaleval">{textScale}%</span>
                  <button
                    aria-label={t.textLarger}
                    disabled={textScale >= 125}
                    onClick={() => setTextScale(textScale + 12)}
                  >
                    {"A+"}
                  </button>
                </div>
                  </>
                ) : (
                <div className="km-menucol" role="menu">
                  <div className="km-moregroup">{t.moreGroupView}</div>
                  <button ref={displayRowRef} role="menuitem" aria-haspopup="menu" onClick={() => { setMorePage("display"); requestAnimationFrame(() => backBtnRef.current?.focus()); }}>
                    <span>{t.display}</span> <span aria-hidden="true">{"›"}</span>
                  </button>
                  <button role="menuitem" className="km-menuitemrow" onClick={() => { closeMore(); openPalette(); }}>
                    <span>{t.findCommand}</span>
                    <span className="km-palettekey">{"⌘K"}</span>
                  </button>
                  {narrow480 ? (
                    <button role="menuitem" onClick={() => { closeMore(); libOpenerRef.current = "more"; setLibOpen(true); }}>
                      {t.library}
                    </button>
                  ) : null}
                  {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- PO side-panel toggle state */}
                  <button role="menuitem" aria-pressed={railOpen} onClick={() => { closeMore(); toggleRail(); }}>
                    <span>{t.railToggle}</span>
                    <span aria-hidden="true" className={`km-togglepill${railOpen ? " on" : ""}`}>{railOpen ? t.featureOn : t.featureOff}</span>
                  </button>
                  <button role="menuitem" onClick={() => { closeMore(); enterFocus(); }}>
                    <span className="km-menuitemrow"><span>{t.focusMode}</span><span className="km-layoutdesc">{t.focusTip}</span></span>
                  </button>
                  <span className="km-sep km-seph" aria-hidden="true" />
                  <div className="km-moregroup">{t.moreGroupMap}</div>
                  {narrow480 ? (
                    <button role="menuitem" onClick={() => { closeMore(); enterPresentation(); }}>
                      {t.present}
                    </button>
                  ) : null}
                  <button role="menuitem" aria-disabled={expandAllDisabled || undefined} title={expandAllReason ?? undefined} aria-label={expandAllReason ? `${t.expandAll} — ${expandAllReason}` : undefined} onClick={() => { if (expandAllDisabled) return; closeMore(); expandAll(); }}>
                    {t.expandAll}{expandAllReason ? <span className="km-disabledreason">{" — "}{expandAllReason}</span> : null}
                  </button>
                  <button role="menuitem" aria-disabled={collapseAllDisabled || undefined} title={collapseAllReason ?? undefined} aria-label={collapseAllReason ? `${t.collapseAll} — ${collapseAllReason}` : undefined} onClick={() => { if (collapseAllDisabled) return; closeMore(); collapseAll(); }}>
                    {t.collapseAll}{collapseAllReason ? <span className="km-disabledreason">{" — "}{collapseAllReason}</span> : null}
                  </button>
                  <button role="menuitem" onClick={() => { setGuideOpen(true); closeMore(); }}>
                    {t.help}
                  </button>
                  <span className="km-sep km-seph" aria-hidden="true" />
                  <div className="km-moregroup">{t.moreGroupStudy}</div>
                  <button role="menuitem" onClick={() => { closeMore(); openRail(); requestAnimationFrame(() => window.setTimeout(() => { const el = document.querySelector<HTMLElement>('[data-testid="study-focus-group"]'); el?.scrollIntoView({ block: "start" }); el?.focus({ preventScroll: true }); }, 60)); }}>
                    <span>{t.moreStudyHint}</span>
                  </button>
                  {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- PO read-aloud toggle state */}
                  <button role="menuitem" data-testid="more-read-aloud" aria-pressed={enabledFeatures.has(TTS_MANIFEST.id)} onClick={() => { closeMore(); void (async () => { if (!("speechSynthesis" in window)) { setPomodoroToast(t.ttsUnsupported); globalThis.setTimeout(() => setPomodoroToast(null), 6000); return; } if (!enabledFeatures.has(TTS_MANIFEST.id)) await toggleFeature(TTS_MANIFEST); else if (!loadedFeatures.has("tts")) await loadFeature(TTS_MANIFEST); featureHandlesRef.current.get("tts")?.runCommand("tts.toggle"); })(); }}>
                    <span>{t.readAloudMenu}</span>
                    <span aria-hidden="true" className={`km-togglepill${enabledFeatures.has(TTS_MANIFEST.id) ? " on" : ""}`}>{enabledFeatures.has(TTS_MANIFEST.id) ? t.featureOn : t.featureOff}</span>
                  </button>
                  <span className="km-sep km-seph" aria-hidden="true" />
                  <div className="km-moregroup">{t.moreGroupFile}</div>
                  <button role="menuitem" onClick={() => { closeMore(); void exportPng(); }}>
                    {t.exportPng}
                  </button>
                  <button role="menuitem" onClick={() => { closeMore(); void exportPdf(); }}>
                    {t.exportPdf}
                  </button>
                  <button role="menuitem" onClick={() => { setIoInitialTab("file"); setIoOpen((v) => !v); closeMore(); }}>
                    {t.fileMap}
                  </button>
                  <button role="menuitem" data-save-template-menu="true" onClick={() => { closeMore(); saveCurrentAsUserTemplate(); }}>
                    {t.saveAsTemplate}
                  </button>
                  {narrow480 ? (
                    <button role="menuitem" aria-pressed={locked} onClick={() => { closeMore(); toggleLock(); }}>
                      {locked ? t.unlockEditing : t.lockEditing}
                    </button>
                  ) : null}
                  {narrow480 ? (
                    <button role="menuitem" data-cloud-status={activeCloudStatus} onClick={() => { closeMore(); onCloudPress(); }}>
                      {cloudStatusLabel}
                    </button>
                  ) : null}
                </div>
                )}
              </div>
            </>
          ) : null}
        </span>
        </div>
      </header>
      )}
      {easyRead && narrow480 ? (
        <div className="km-easymorehint" data-testid="easy-more-hint" role="note">{t.easyMoreHint}</div>
      ) : null}

      <section className="km-section" aria-label="Kwanmind studio">
        {focusMode ? null : (<>
        {view === "outline" ? (
          <div className="km-bar km-actions">
            <span className="km-searchbox">
              <input
                ref={searchInputRef}
                type="text"
                value={outlineQuery}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchInOutline}
                onChange={(e) => {
                  setOutlineQuery(e.target.value);
                  if (!composingRef.current) setCommittedQuery(e.target.value);
                }}
                onCompositionStart={() => {
                  composingRef.current = true;
                }}
                onCompositionEnd={(e) => {
                  composingRef.current = false;
                  setCommittedQuery(e.currentTarget.value);
                }}
                onKeyDown={(e) => {
                  if (composingRef.current) return;
                  if (e.key === "Enter") {
                    e.preventDefault();
                    jumpFirstSearchResult();
                  } else if (e.key === "Escape") {
                    e.stopPropagation();
                    if (outlineQuery !== "") {
                      clearOutlineSearch();
                    } else {
                      e.currentTarget.blur();
                    }
                  }
                }}
              />
              {outlineQuery !== "" ? (
                <button
                  aria-label={t.clearSearch}
                  title={t.clearSearch}
                  onClick={() => {
                    clearOutlineSearch();
                    searchInputRef.current?.focus();
                  }}
                >
                  {"×"}
                </button>
              ) : null}
            </span>
            <button className={locked ? "km-ol-blocked" : undefined} aria-disabled={locked || undefined} aria-label={locked ? t.blockedLockedReason.replace("{label}", t.frOpen) : undefined} title={locked ? t.blockedLockedReason.replace("{label}", t.frOpen) : undefined} onClick={(e) => { if (!locked) openFindReplace(e.currentTarget); }}>{t.frOpen}</button>
            <button className={onlyUnfinished ? "on" : ""} aria-pressed={onlyUnfinished} onClick={() => setOnlyUnfinished((v) => !v)}>
              <span>{t.onlyUnfinished}</span>
              <span aria-hidden="true" className={`km-togglepill${onlyUnfinished ? " on" : ""}`}>{onlyUnfinished ? t.featureOn : t.featureOff}</span>
            </button>
            <select aria-label={t.outlineSortLabel} title={t.outlineSortLabel} value={outlineSort} onChange={(e) => setOutlineSort(e.target.value === "due" ? "due" : "tree")}>
              <option value="tree">{t.outlineSortTree}</option>
              <option value="due">{t.outlineSortDue}</option>
            </select>
          </div>
        ) : null}

        {sharedMap ? (
          <div role="region" aria-label={t.shareReadonlyTitle} style={{ marginBottom: 12, border: "1px solid var(--line, #ccc)", borderRadius: 10, padding: 12, background: "var(--surface, #fff)" }}>
            <strong>{t.shareReadonlyTitle}: {mapTitle(sharedMap)}</strong>
            <p className="km-hint">{t.shareReadonlyNote}</p>
            {sharedCreatedAt ? <p className="km-hint">{t.shareCreatedOn.replace("{date}", new Date(sharedCreatedAt).toLocaleDateString(ui === "vi" ? "vi-VN" : "en-US"))}</p> : null}
            <button onClick={saveSharedCopy}>{t.saveCopyToLibrary}</button>
            <div style={{ overflow: "auto", position: "relative", height: 360, marginTop: 10 }}>
              <svg style={{ position: "absolute", inset: 0 }} width={Math.max(...sharedMap.nodes.map((n) => n.x + 220), 640)} height={Math.max(...sharedMap.nodes.map((n) => n.y + 60), 360)} aria-hidden="true">
                {sharedMap.nodes.filter((n) => n.parent !== 0).map((n) => { const p = sharedMap.nodes.find((x) => x.id === n.parent); return p ? <line key={`e${n.id}`} x1={p.x + 200} y1={p.y + 19} x2={n.x} y2={n.y + 19} stroke="var(--muted, #888)" /> : null; })}
                {sharedMap.links.map((l, i) => { const a = sharedMap.nodes.find((x) => x.id === l.from); const b = sharedMap.nodes.find((x) => x.id === l.to); return a && b ? <line key={`l${i}`} x1={a.x + 200} y1={a.y + 19} x2={b.x} y2={b.y + 19} stroke="var(--accent, #07594a)" strokeDasharray="5 4" /> : null; })}
              </svg>
              {sharedMap.nodes.map((n) => (
                <div key={n.id} style={{ position: "absolute", left: n.x, top: n.y, width: 200, minHeight: 38, boxSizing: "border-box", padding: "8px 10px", border: "1px solid var(--line, #ccc)", borderRadius: 8, background: "var(--bg, #fff)", color: "var(--ink, inherit)", overflowWrap: "anywhere" }}>
                  <div>{Object.values(n.text).filter(Boolean)[0] ?? ""}</div>
                  {Object.values(n.text).filter(Boolean).slice(1).map((v, i) => <div key={i} style={{ opacity: 0.7, fontSize: "0.85em" }}>{v}</div>)}
                </div>
              ))}
            </div>
          </div>
        ) : sharedExpired ? (
          <div role="alert" style={{ marginBottom: 12, border: "1px solid var(--line, #ccc)", borderRadius: 10, padding: 12, background: "var(--surface, #fff)" }}>
            <strong>{t.shareExpiredTitle}</strong>
            <p className="km-hint">{t.shareExpiredNote}</p>
          </div>
        ) : sharedError ? (
          <p className="km-hint err" role="alert">{t.shareInvalid}</p>
        ) : null}

        {ioOpen ? (
          <JsonPanel
            t={t}
            ui={ui}
            text={ioText}
            msg={ioMsg}
            err={ioErr}
            onTextChange={setIoText}
            onImport={() => doImport(ioText)}
            onExport={doExport}
            onExportFile={exportJsonFile}
            onCopy={copyIoText}
            onReset={resetSampleMap}
            onFile={onIoFile}
            cloud={cloudPanelInfo}
            cloudDiscover={isGoogleDriveConfigured() ? { candidates: cloudDiscover.candidates, scanning: cloudDiscoverScanning, scanned: cloudDiscover.scanned, onScan: () => void scanCloudDiscover(), onImport: (id) => void importCloudDiscover(id) } : undefined}
            onSaveCloud={() => void saveToCloud()}
            onSaveToDrive={() => void saveToDriveFromPanel()}
            onUnlinkCloud={unlinkCloud}
            onExportOpml={exportOpml}
            onImportOpmlFile={(file) => void importOpmlFile(file)}
            onShareLink={() => void createShareLink()}
            onSharePage={() => void exportSharePage()}
            shareOver={shareOver}
            shareExpiryDays={shareExpiryDays}
            onShareExpiryChange={setShareExpiryDays}
            shareListVersion={shareListVersion}
            onPublishPage={() => void exportPublishPage()}
            mapName={active.name}
            onClose={() => { setIoOpen(false); setShareOver(null); focusCloudBtn(); }}
            onSaveExternalAi={saveExternalAi}
            extAiFolders={lib.folders}
            extAiEntries={lib.entries.filter((e) => !e.trashedAt).map((e) => ({ name: e.name, folderId: e.folderId ?? null }))}
            onAskAssistant={(q) => openGuideWith(q)}
            initialTab={ioInitialTab}
            multiLang={map.langs.length > 1}
          />
        ) : null}
        </>)}

        <div
          className={`km-wrap${railOpen ? " rail-open" : ""}`}
          style={{ ["--rail-w" as string]: `${effRailWidth}px` } as React.CSSProperties}
        >
          <div style={{ minWidth: 0, minHeight: 0, height: "100%" }}>
            {view === "map" ? (
              <div
                ref={stageCallbackRef}
                className={`km-stage${presentation && !presentChromeShown ? " km-stage-present-hidecursor" : ""}`}
                data-s={activeRuntime ? stageStyle.split(":")[0] : stageStyle}
                data-km-stage=""
                tabIndex={-1}
                data-present={presentation ? "on" : undefined}
                data-present-anim-duration={presentation ? presentAnimMs : undefined}
                onDoubleClick={onStageDoubleClick}
                onScroll={() => setStageScrollTick((n) => n + 1)}
                onContextMenu={(e) => {
                  if (presentation) return;
                  if ((e.target as HTMLElement).closest(".km-node")) return;
                  if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable='true'], button")) return;
                  if (editing !== null) return;
                  e.preventDefault();
                  openEmptyCtxMenu(e.clientX, e.clientY);
                }}
                onPointerDown={onStagePointerDown}
                onPointerMove={onStagePointerMove}
                onPointerUp={onStagePointerEnd}
                onPointerCancel={onStagePointerEnd}
                onClickCapture={(e) => {
                  if (performance.now() < suppressUntilRef.current) {
                    e.preventDefault();
                    e.stopPropagation();
                  }
                }}
              >
                <div className="km-center" style={{ marginLeft: rootMargin.l || undefined, marginTop: rootMargin.t || undefined }}>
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
                      {hullOn
                        ? branchHulls(displayMap, presentation ? presentation.maxLevel : maxLevel, effectiveMode, (n) =>
                            topicSize(getTopic(displayMap, n.id) ?? n, effectiveMode, {
                              primaryLang: curLang,
                              secondLang: secondLangCode,
                              parentIsRoot: getTopic(displayMap, n.parent)?.parent === 0,
                              showSecond: showSecondLine(n),
                            }),
                          ).map((h) => (
                            <rect
                              key={`hull-${h.branchId}`}
                              className="km-hull"
                              data-branch-id={h.branchId}
                              x={h.x}
                              y={h.y}
                              width={h.width}
                              height={h.height}
                              rx={18}
                            />
                          ))
                        : null}
                      {lines.map((l, i) => (
                        <path
                          key={`l${i}`}
                          className="km-line"
                          d={l.d}
                          style={activeSheet && activeSheet.mode !== "slate" && sheetAssigns?.get(l.id) ? { stroke: sheetAssigns.get(l.id)!.line } : undefined}
                        />
                      ))}
                      {crossPaths.map((d, i) => (
                        <path key={`x${i}`} className="km-line x" d={d} />
                      ))}
                    </svg>
                    {lassoRect ? (
                      <div
                        className="km-lasso"
                        role="status"
                        aria-label={t.lassoSelect}
                        style={{ left: lassoRect.x, top: lassoRect.y, width: lassoRect.w, height: lassoRect.h }}
                      />
                    ) : null}
                    {visible.map((n) => {
                      const p = posOf(n);
                      const sz = sizeOf(n);
                      const progress = progressOf(displayMap, n.id, maxLevel);
                      const otherLang = map.langs.find((c) => c !== curLang);
                      return (
                        <div
                          key={n.id}
                          data-node-id={n.id}
                          data-branch-role={branchRoles.get(n.id) ?? "in"}
                          data-topic-color={normalizeTopicColor(n.color)}
                          data-node-role={nodeRole(n, displayMap)}
                          tabIndex={branchRoles.get(n.id) === "out" ? -1 : 0}
                          aria-hidden={branchRoles.get(n.id) === "out" || undefined}
                          role="button"
                          title={textOf(n)}
                          aria-label={n.color && n.color !== "neutral" ? `${textOf(n)} (${t.topicColor}: ${topicColorLabels[n.color]})` : textOf(n)}
                          className={[
                            "km-node",
                            mode !== "free" ? "auto" : "",
                            n.parent === 0 ? "root" : "",
                            n.shape === "rect" ? "km-node--rect" : n.shape === "pill" ? "km-node--pill" : "",
                            n.image ? "km-node--with-image" : "",
                            branchRoles.get(n.id) === "out" ? "branch-out" : branchRoles.get(n.id) === "ancestor" ? "branch-ancestor" : "",
                            !presentation && multi.includes(n.id) ? "sel" : "",
                            topicColorFilter && topicColorDimmedIds(map, topicColorFilter).has(n.id) ? "color-dim" : "",
                            presentation && n.id === presentTopicId ? "present-target" : "",
                            presentation && presentTopicId !== null && !presentAtEnd && n.id !== presentTopicId ? "present-dim" : "",
                            drag && drag.moved && drag.ids.includes(n.id) ? "km-dragging" : "",
                            linkFrom !== null && n.id !== linkFrom ? "tg" : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                          style={{
                            left: p.x, top: p.y, width: sz.width, minHeight: sz.height,
                            ...(activeSheet && sheetAssigns?.get(n.id)
                              ? activeSheet.mode === "fill"
                                ? { background: sheetAssigns.get(n.id)!.bg, color: sheetAssigns.get(n.id)!.text, borderColor: sheetAssigns.get(n.id)!.line }
                                : activeSheet.mode === "outline"
                                  ? { background: activeSheet.colors.nodeBg, borderColor: sheetAssigns.get(n.id)!.line, borderWidth: 2 }
                                  : activeSheet.mode === "slate"
                                    ? { borderColor: sheetAssigns.get(n.id)!.line }
                                    : {}
                              : {}),
                          }}
                          onPointerDown={(e) => onNodePointerDown(e, n)}
                          onContextMenu={(e) => {
                            if (presentation) return;
                            if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable='true']")) return;
                            if (editing === n.id) return;
                            e.preventDefault();
                            e.stopPropagation();
                            openCtxMenu(n.id, e.clientX, e.clientY, false, true);
                          }}
                          onDoubleClick={(e) => {
                            if (presentation) return;
                            // Alt+double-click toggles branch focus (PO-BF);
                            // plain double-click keeps the edit contract.
                            if (e.altKey) {
                              e.preventDefault();
                              toggleBranchFocus(n.id);
                              return;
                            }
                            if (branchRoles.get(n.id) === "out") return;
                            if (locked) {
                              noteLockAttempt();
                              return;
                            }
                            if ((e.target as HTMLElement).closest("input, textarea, button")) return;
                            setSession((s) => beginEditSession(s, n.id, curLang));
                          }}
                          onKeyDown={(e) => {
                            if (presentation) return;
                            if (e.key === "Enter" && editing === null) {
                              e.preventDefault();
                              pick(n.id);
                            } else if (e.key === "F2" && editing === null) {
                              e.preventDefault();
                              e.stopPropagation();
                              setSession((s) => beginEditSession(s, n.id, curLang));
                            }
                          }}
                        >
                          {n.image && imageUrls[n.image.ref] ? (
                            <img className="km-nodeimg" src={imageUrls[n.image.ref]} alt="" draggable={false} data-testid="node-image"
                              onPointerDown={(e) => { nodeImgTapRef.current = { x: e.clientX, y: e.clientY }; }}
                              onPointerUp={(e) => { const d = nodeImgTapRef.current; nodeImgTapRef.current = null; if (!d || presentation) return; if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 10) return; e.preventDefault(); e.stopPropagation(); setViewerImageSrc(imageUrls[n.image!.ref] ?? null); }}
                              onClick={(e) => e.stopPropagation()} />
                          ) : null}
                          {n.id === 1 ? <Sprout /> : null}
                          {n.done !== null ? (
                            <input
                              type="checkbox"
                              aria-label={textOf(n)}
                              checked={n.done}
                              disabled={!!presentation || branchRoles.get(n.id) === "out"}
                              onClick={(e) => e.stopPropagation()}
                              onChange={(e) => commit(setDone(map, n.id, e.target.checked))}
                              onPointerDown={(e) => e.stopPropagation()}
                            />
                          ) : null}
                          {n.color && n.color !== "neutral" ? (<span className="km-topiccolor-dot" data-topic-color={n.color} title={`${t.topicColor}: ${topicColorLabels[n.color]}`} aria-label={`${t.topicColor}: ${topicColorLabels[n.color]}`} />) : null}
                          {n.icon ? (
                            <span className="km-nodeicon" title={iconLabels[n.icon]}>
                              <TopicIcon id={n.icon} size={16} />
                            </span>
                          ) : null}
                          {n.url && editing !== n.id ? (
                            <a
                              className="km-nodeicon"
                              href={n.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={t.openExternalLink}
                              title={t.openExternalLink}
                              onClick={(e) => e.stopPropagation()}
                              onPointerDown={(e) => e.stopPropagation()}
                              onDoubleClick={(e) => e.stopPropagation()}
                            >
                              <LinkIcon size={16} />
                            </a>
                          ) : null}
                          {n.attachments?.length ? (
                            <span className="km-nodeicon km-attachbadge" role="img" aria-label={t.nodeAttachmentsBadge.replace("{n}", String(n.attachments.length))} title={t.nodeAttachmentsBadge.replace("{n}", String(n.attachments.length))}>
                              <AttachmentIcon size={16} />{n.attachments.length}
                            </span>
                          ) : null}
                          <div className="tx">
                            {editing === n.id ? (
                              <>
                              <textarea
                                ref={(el) => {
                                  editRef.current = el;
                                  if (el) resizeEdit(el);
                                }}
                                className="edit"
                                rows={1}
                                autoFocus
                                value={editText}
                                aria-label={t.editHint}
                                onChange={(e) => {
                                  setSession((s) => setEditDraft(s, e.target.value));
                                  resizeEdit(e.currentTarget);
                                }}
                                onBlur={finishEdit}
                                onClick={(e) => e.stopPropagation()}
                                onPointerDown={(e) => e.stopPropagation()}
                                onCompositionStart={() => {
                                  editComposingRef.current = true;
                                }}
                                onCompositionEnd={() => {
                                  editComposingRef.current = false;
                                }}
                                onKeyDown={(e) => {
                                  e.stopPropagation();
                                  if (isImeComposing(e.nativeEvent) || editComposingRef.current) {
                                    if (e.key === "Tab") e.preventDefault();
                                    return;
                                  }
                                  if (e.key === "F2") {
                                    return;
                                  }
                                  if (e.key === "Escape") {
                                    // ADR 0072: Esc discards the draft on the Map too; guardFinishing wins over onBlur.
                                    e.preventDefault();
                                    learnHint("edit");
                                    guardFinishing();
                                    setSession((s) => cancelEditSession(s));
                                  } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                                    e.preventDefault();
                                    learnHint("edit");
                                    finishEdit();
                                  } else if (e.key === "Enter" && e.altKey) {
                                    e.preventDefault();
                                    if (n.id !== 1) {
                                      const pos = e.currentTarget.selectionStart ?? normalizeEditDraft(editText).length;
                                      learnHint("edit");
                                      guardFinishing();
                                      setSession((s) => splitTopicSession(s, curLang, pos));
                                    }
                                  } else if (e.key === "Tab" && e.shiftKey) {
                                    e.preventDefault();
                                    learnHint("edit");
                                    guardFinishing();
                                    setSession((s) => commitAndOutdentSession(s, curLang));
                                  } else if (e.key === "Enter") {
                                    e.preventDefault();
                                    learnHint("edit");
                                    guardFinishing();
                                    setSession((s) => commitAndAddSiblingSession(s, curLang));
      } else if (e.key === "Tab") {
                                    e.preventDefault();
                                    learnHint("edit");
                                    guardFinishing();
                                    setSession((s) => commitAndIndentSession(s, curLang));
                                  }
                                }}
                              />
                              <span className="km-edit-actions">
                                <button type="button" className="km-edit-btn" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); learnHint("edit"); finishEdit(); }}>{t.editDone}</button>
                                <button type="button" className="km-edit-btn" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); learnHint("edit"); guardFinishing(); setSession((s) => cancelEditSession(s)); }}>{t.cancel}</button>
                              </span>
                              <span className="km-ol-hint">{t.editHint}</span>
                              </>
                            ) : (
                              <>
                                <span
                                  title={textOf(n)}
                                  style={
                                    mode === "free" && n.id === 1
                                      ? { whiteSpace: "normal", overflow: "visible", textOverflow: "clip" }
                                      : undefined
                                  }
                                >
                                  {textOf(n)}
                                </span>
                                {otherLang && n.text[otherLang] && !easyRead && (maxLevel > 1 || n.id === sel) ? (
                                  <small
                                    title={n.text[otherLang]}
                                    style={
                                      mode === "free" && n.id === 1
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
                              className={n.collapsed ? "cb cb-count" : "cb"}
                              aria-label={n.collapsed ? t.expandTopicCount.replace("{n}", String(hiddenDescendantCount(map, n.id))) : t.collapse}
                              aria-expanded={!n.collapsed}
                              disabled={!!presentation}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (presentation) return;
                                pick(n.id);
                                commit(setCollapsed(map, n.id, !n.collapsed));
                              }}
                              onPointerDown={(e) => e.stopPropagation()}
                            >
                              <span aria-hidden="true">{n.collapsed ? `+ ${hiddenDescendantCount(map, n.id)}` : "−"}</span>
                            </button>
                          ) : null}
                          {progress !== null ? (
                            <b className="pg" style={{ width: `${Math.round(progress * 100)}%` }} />
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                  {minimap ? (
                    <div className="km-minimap" data-km-minimap="" style={{ left: minimap.left, top: minimap.top }} aria-hidden="true">
                      <svg
                        width={minimap.model.width} height={minimap.model.height}
                        onPointerDown={(e) => { e.stopPropagation(); (e.target as Element).setPointerCapture?.(e.pointerId); panMinimapTo(e.clientX, e.clientY, e.currentTarget); }}
                        onPointerMove={(e) => { if (e.buttons) panMinimapTo(e.clientX, e.clientY, e.currentTarget); }}
                        onDoubleClick={(e) => e.stopPropagation()}
                        style={{ touchAction: "none", display: "block" }}
                      >
                        {minimap.model.rects.map((r) => (
                          <rect key={r.id} className="km-minimap-rect" data-topic-color={r.color} data-branch-role={r.role} x={r.x} y={r.y} width={r.width} height={r.height} />
                        ))}
                        <rect className="km-minimap-viewport" x={minimap.model.viewport.x} y={minimap.model.viewport.y} width={minimap.model.viewport.width} height={minimap.model.viewport.height} />
                      </svg>
                      {!minimapHintSeen ? <div className="km-minimap-hint">{t.minimapHint}</div> : null}
                    </div>
                  ) : null}
                  {showFloatbar && selTopic && selPos ? (
                    <div
                      ref={fbRef}
                      className="km-floatbar"
                      style={{ left: fbLeft, top: fbTop }}
                      onDoubleClick={(e) => e.stopPropagation()}
                    >
                      <button aria-label={t.child} title={t.child} disabled={locked} onClick={() => addChildAndEdit(sel)}>
                        <span aria-hidden="true">{"＋"}</span><span className="km-docklab">{t.floatChild}</span>
                      </button>
                      {selTopic.id !== 1 ? (
                        <>
                          <button
                            className={focusedBranchId === sel ? "on" : ""}
                            aria-pressed={focusedBranchId === sel}
                            aria-label={t.branchFocus}
                            title={`${t.branchFocus} (F)`}
                            onClick={() => toggleBranchFocus(sel)}
                          >
                            <span aria-hidden="true">{"◎"}</span><span className="km-docklab">{t.branchFocus}</span>
                          </button>
                          {!narrow480 ? (
                          <button aria-label={t.sibling} title={t.sibling} disabled={locked} onClick={() => addSiblingAndEdit(sel)}>
                            <span aria-hidden="true">{"⊕"}</span><span className="km-docklab">{t.floatSibling}</span>
                          </button>
                          ) : null}
                          <button
                            className={selTopic.done !== null ? "on" : ""}
                            aria-pressed={selTopic.done !== null}
                            disabled={locked}
                            aria-label={t.checkbox}
                            title={t.checkbox}
                            onClick={() =>
                              commit(setDone(map, sel, selTopic.done === null ? false : null))
                            }
                          >
                            <span aria-hidden="true">{"☑"}</span><span className="km-docklab">{t.floatDone}</span>
                          </button>
                          {!narrow480 && selChildren.length > 0 ? (
                            <button
                              aria-label={selTopic.collapsed ? t.expandTopicCount.replace("{n}", String(hiddenDescendantCount(map, sel))) : t.collapseTopic}
                              title={selTopic.collapsed ? t.expandTopicCount.replace("{n}", String(hiddenDescendantCount(map, sel))) : t.collapseTopic}
                              aria-expanded={!selTopic.collapsed}
                              onClick={() => commit(setCollapsed(map, sel, !selTopic.collapsed))}
                            >
                              <span aria-hidden="true">{selTopic.collapsed ? `+ ${hiddenDescendantCount(map, sel)}` : "−"}</span><span className="km-docklab">{selTopic.collapsed ? t.expandTopic : t.collapseTopic}</span>
                            </button>
                          ) : null}
                          <span className="km-popwrap">
                            <button
                              ref={tbBtnRef}
                              aria-label={t.moreActions}
                              title={t.moreActions}
                              aria-expanded={tbMenuOpen}
                              onClick={() => { if (!tbMenuOpen) void probeSystemClip(); setTbMenuSel(tbMenuOpen ? null : sel); }}
                            >
                              <span aria-hidden="true">{"⋯"}</span>
                              {multi.length > 1 ? (
                                <span className="km-badge" aria-hidden="true">
                                  {`×${multi.length}`}
                                </span>
                              ) : null}
                            </button>
                            {tbMenuOpen ? (
                              <>
                                <button
                                  className="km-popscrim"
                                  aria-label={t.moreActions}
                                  onClick={() => setTbMenuSel(null)}
                                />
                                <div className="km-pop km-tbpop">
                                  <NodeActionsMenu
                                  labels={t}
                                  actions={{
                                    addChild: () => addChildAndEdit(sel),
                                    copyTopic: () => copyTopics(multi.length ? multi : [sel]),
                                    pasteAsChild: () => void pasteTopicsTo(sel),
                                    pasteAsSibling: () => pasteSiblingOf(sel),
                                    addSibling: () => addSiblingAndEdit(sel),
                                    toggleDone: () => commit(setDone(map, sel, selTopic.done === null ? false : null)),
                                    toggleCollapse: () => commit(setCollapsed(map, sel, !selTopic.collapsed)),
                                    toggleMulti: () => pick(sel),
                                    toggleBranchFocus: () => toggleBranchFocus(sel),
                                    presentBranch: resolvePresentationBranchRoot(map, sel, focusedBranchId) === null ? undefined : () => enterPresentation({ rootId: resolvePresentationBranchRoot(map, sel, focusedBranchId) as number, kind: "branch" }),
                                    presentFromTopic: () => enterPresentation({ rootId: sel, kind: "topic" }),
                                    openIcon: () => setIconPopSel(sel),
                                    openShape: () => setShapePopSel(sel),
                                    toggleCrosslink: () => toggleCrosslink(),
                                    openRail: () => openRail(),
                                    delete: () => deleteSelected(),
                                  }}
                                  onClose={() => setTbMenuSel(null)}
                                  locked={locked}
                                  isRoot={selTopic.id === 1}
                                  full={narrow480}
                                  done={selTopic.done}
                                  collapsed={selTopic.collapsed}
                                  hasChildren={selChildren.length > 0}
                                  multiActive={multi.length > 1}
                                  branchFocused={focusedBranchId === sel}
                                  crosslinkActive={linkFrom !== null}
blockedReason={(label: string) => t.blockedLockedReason.replace("{label}", label)} lockedNote={t.blockedLockedNote}
                                  canPaste={canPasteAny}
                                /></div>
                              </>
                            ) : null}
                            {iconPopOpen ? (
                              <>
                                <button
                                  className="km-popscrim"
                                  aria-label={t.mark}
                                  onClick={() => setIconPopSel(null)}
                                />
                                <div className="km-pop km-tbpop km-iconpop">
                                  <IconPicker
                                    labels={iconLabels}
                                    value={selTopic.icon}
                                    noneLabel={t.clearIcon}
                                    locked={locked}
                                    onPick={(id) => {
                                      if (locked) return;
                                      commit(setTopicIcon(map, sel, id));
                                      setIconPopSel(null);
                                    }}
                                    onRemove={() => {
                                      if (locked) return;
                                      commit(setTopicIcon(map, sel, null));
                                      setIconPopSel(null);
                                    }}
                                  />
                                </div>
                              </>
                            ) : null}
                            {shapePopOpen && !locked ? (
                              <>
                                <button
                                  className="km-popscrim"
                                  aria-label={t.shape}
                                  onClick={() => setShapePopSel(null)}
                                />
                                <div className="km-pop km-tbpop km-iconpop">
                                  <ShapePicker
                                    labels={shapeLabels}
                                    value={selTopic.shape ?? null}
                                    noneLabel={t.shapeDefault}
                                    locked={locked}
                                    onPick={(id) => {
                                      commit(setTopicShape(map, sel, id));
                                      setShapePopSel(null);
                                    }}
                                    onRemove={() => {
                                      commit(setTopicShape(map, sel, null));
                                      setShapePopSel(null);
                                    }}
                                  />
                                </div>
                              </>
                            ) : null}
                          </span>
                        </>
                      ) : null}
                    </div>
                  ) : null}
                  {ctxMenu && ctxTopic && view === "map" && !presentation ? (
                    <div
                      ref={ctxRef}
                      data-ctxmenu=""
                      style={{
                        position: "fixed",
                        left: Math.max(8, Math.min(ctxMenu.x, vw - 248)),
                        top: Math.max(8, Math.min(ctxMenu.y, Math.max(8, window.innerHeight - 500))),
                        zIndex: 80,
                      }}
                    >
                      <button className="km-popscrim" aria-label={t.moreActions} onClick={closeCtxMenu} />
                      <div className="km-pop km-tbpop" style={{ position: "relative" }}>
                        <NodeActionsMenu
                          labels={t}
                          actions={{
                            addChild: () => addChildAndEdit(ctxMenu.id),
                            copyTopic: () => copyTopics(multi.includes(ctxMenu.id) ? multi : [ctxMenu.id]),
                            pasteAsChild: () => void pasteTopicsTo(ctxMenu.id),
                            pasteAsSibling: () => pasteSiblingOf(ctxMenu.id),
                            addSibling: () => addSiblingAndEdit(ctxMenu.id),
                            toggleDone: () => commit(setDone(map, ctxMenu.id, ctxTopic.done === null ? false : null)),
                            toggleCollapse: () => commit(setCollapsed(map, ctxMenu.id, !ctxTopic.collapsed)),
                            toggleMulti: () => pick(ctxMenu.id),
                            toggleBranchFocus: () => toggleBranchFocus(ctxMenu.id),
                            presentBranch: resolvePresentationBranchRoot(map, ctxMenu.id, focusedBranchId) === null ? undefined : () => enterPresentation({ rootId: resolvePresentationBranchRoot(map, ctxMenu.id, focusedBranchId) as number, kind: "branch" }),
                            presentFromTopic: () => enterPresentation({ rootId: ctxMenu.id, kind: "topic" }),
                            openIcon: () => setIconPopSel(ctxMenu.id),
                            openShape: () => setShapePopSel(ctxMenu.id),
                            toggleCrosslink: () => toggleCrosslink(),
                            openRail: () => openRail(),
                            delete: () => deleteSelected(),
                          }}
                          onClose={closeCtxMenu}
                          locked={locked}
                          isRoot={ctxTopic.id === 1}
                          full
                          done={ctxTopic.done}
                          collapsed={ctxTopic.collapsed}
                          hasChildren={childrenOf(map, ctxTopic.id).length > 0}
                          multiActive={multi.length > 1}
                          branchFocused={focusedBranchId === ctxMenu.id}
                          crosslinkActive={linkFrom !== null}
blockedReason={(label: string) => t.blockedLockedReason.replace("{label}", label)} lockedNote={t.blockedLockedNote}
                          canPaste={canPasteAny}
                          autoFocus={ctxMenu.autoFocus}
                        />
                      </div>
                    </div>
                  ) : null}
                  {emptyCtxMenu && view === "map" && !presentation ? (
                    <div
                      ref={ctxRef}
                      data-emptyctxmenu=""
                      style={{
                        position: "fixed",
                        left: Math.max(8, Math.min(emptyCtxMenu.x, vw - 248)),
                        top: Math.max(8, Math.min(emptyCtxMenu.y, Math.max(8, window.innerHeight - 500))),
                        zIndex: 80,
                      }}
                    >
                      <button className="km-popscrim" aria-label={t.moreActions} onClick={closeEmptyCtxMenu} />
                      <div className="km-pop km-tbpop" style={{ position: "relative" }}>
                        <EmptyCanvasMenu
                          childLabel={t.child}
                          pasteLabel={canPasteAny ? (sel !== 1 ? t.pasteTopicChild : t.pasteTopicRoot) : undefined}
                          onPaste={() => void pasteTopicsTo(sel, mode === "free" ? { x: emptyCtxMenu.cx, y: emptyCtxMenu.cy } : undefined)}
                          fitLabel={t.fit}
                          locked={locked}
                          onAddChild={() => {
                            addChildAndEdit(sel, mode === "free" ? { x: emptyCtxMenu.cx, y: emptyCtxMenu.cy } : undefined);
                            learnHint("child");
                          }}
                          onFit={fitZoom}
                          onClose={closeEmptyCtxMenu}
                        />
                      </div>
                    </div>
                  ) : null}
                </div>
                </div>
                {presentation && presentNotesOn && !presentAtEnd ? (
                  <div className="km-present-notes" role="note">
                    {presentNotesText || t.presentNoNote}
                  </div>
                ) : null}
                {presentation && !presentAtEnd && !presentChromeShown ? (
                  <div className="km-present-hintstrip" role="note">{t.presentHintStrip}</div>
                ) : null}
                {presentation && !presentAtEnd ? (
                  <div className={`km-present-bar${presentChromeShown ? "" : " km-presenting-hidden-bar"}`}>
                    <div className="km-present-meta">
                      <span className="km-mapname">{active.name}</span>
                      <span>
                        {t.presentStepOf
                          .replace("{n}", String(Math.min(presentIndex + 1, presentation.steps.length)))
                          .replace("{total}", String(presentation.steps.length))}
                      </span>
                      <span>
                        {presentation.scopeKind === "whole" || presentation.scopeRootId === null
                          ? t.presentScopeWhole
                          : (presentation.scopeKind === "branch" ? t.presentScopeBranch : t.presentScopeTopic).replace(
                              "{name}",
                              getTopic(presentation.snapshotState, presentation.scopeRootId)?.text[presentation.lang]
                                ?? getTopic(presentation.snapshotState, presentation.scopeRootId)?.text[presentation.snapshotState.langs[0]]
                                ?? "",
                            )}
                      </span>
                    </div>
                    <div
                      className="km-present-progress"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={presentation.steps.length}
                      aria-valuenow={Math.min(presentIndex + 1, presentation.steps.length)}
                      aria-label={t.present}
                    >
                      <span style={{ width: `${Math.round((Math.min(presentIndex + 1, presentation.steps.length) / presentation.steps.length) * 100)}%` }} />
                    </div>
                    <div className="km-present-controls">
                      <button
                        type="button"
                        aria-label={t.presentPrev}
                        title={t.presentPrev}
                        disabled={presentIndex === 0}
                        onClick={() => goPresentStep(presentIndex - 1)}
                      >
                        <span aria-hidden="true">{"‹"}</span>
                        <span className="km-easy-label">{t.presentPrev}</span>
                      </button>
                      <button
                        type="button"
                        className={presentAtLastBranch ? "km-ol-blocked" : undefined}
                        aria-disabled={presentAtLastBranch || undefined}
                        aria-label={presentAtLastBranch ? `${t.presentNextBranch} — ${t.presentLastBranchReason}` : t.presentNextBranch}
                        title={presentAtLastBranch ? `${t.presentNextBranch} — ${t.presentLastBranchReason} (B)` : `${t.presentNextBranch} (B)`}
                        onClick={() => goPresentNextBranch()}
                      >
                        <span aria-hidden="true">{"»"}</span>
                        <span className="km-easy-label">{t.presentNextBranch}</span>
                      </button>
                      <button
                        type="button"
                        aria-pressed={presentNotesOn}
                        title={presentNotesText ? t.presentNotes : `${t.presentNotes} — ${t.presentNoNote}`}
                        aria-label={presentNotesText ? t.presentNotes : `${t.presentNotes}. ${t.presentNoNote}`}
                        onClick={() => setPresentNotesOn((v) => !v)}
                      >
                        <span aria-hidden="true">{"☰"}</span>
                        <span className="km-easy-label">{t.presentNotes}</span>
                        <span aria-hidden="true" className={`km-togglepill${presentNotesOn ? " on" : ""}`}>{presentNotesOn ? t.featureOn : t.featureOff}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={t.presentNext}
                        title={t.presentNext}
                        onClick={() => goPresentStep(presentIndex + 1)}
                      >
                        <span aria-hidden="true">{"›"}</span>
                        <span className="km-easy-label">{t.presentNext}</span>
                      </button>
                      <button
                        type="button"
                        aria-label={t.presentExit}
                        title={t.presentExit}
                        data-km-present-exit="true"
                        onClick={() => exitPresentation()}
                      >
                        <span aria-hidden="true">{"×"}</span>
                        <span className="km-easy-label">{t.presentExit}</span>
                      </button>
                    </div>
                  </div>
                ) : null}
                {presentation && presentAtEnd ? (
                  <div className="km-present-end" role="dialog" aria-label={active.name}>
                    <b>{active.name}</b>
                    <span>{t.presentFinished}</span>
                    <div className="km-present-controls">
                      <button
                        type="button"
                        data-km-present-again="true"
                        onClick={() => goPresentStep(0)}
                      >
                        {t.presentAgain}
                      </button>
                      <button
                        type="button"
                        data-km-present-exit="true"
                        onClick={() => exitPresentation()}
                      >
                        {t.presentExit}
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <OutlineView
                displayMap={displayMap}
                root={getTopic(displayMap, 1) as Topic}
                maxLevel={maxLevel}
                onlyUnfinished={onlyUnfinished}
                outlineSort={outlineSort}
                emptyText={t.emptyOutline}
                query={committedQuery}
                noResultsText={t.noResults}
                textOf={(topic) => textOf(topic)}
                secondTextOf={(topic) => (showSecondLine(topic) ? topic.text[secondLangCode as string] : null)}
                secondLangCode={secondLangCode}
                currentLang={curLang}
                searchMatchedIn={t.searchMatchedIn}
                searchWhereText={t.searchWhereText}
                searchWhereDef={t.searchWhereDef}
                onToggleDone={(id, done) => commit(setDone(map, id, done))}
                onJump={goToTopic}
                onResultJump={goToSearchResult}
                hiddenByDetailLabel={t.hiddenByDetail}
                hiddenSearchLabel={t.hiddenSearchMatches}
                expandDetailLabel={t.expandDetailOne}
                onExpandDetail={() => trackLevelChange(Math.min(3, maxLevel + 1))}
                selectedId={sel}
                locked={locked}
                onSelect={pick}
                onRename={(id, value) => { const v = value.trim(); const cur = getTopic(map, id); if (cur && v && v !== textOf(cur)) commit(setText(map, id, curLang, v)); }}
                onAddSibling={(id, value) => { if (locked || id === 1) return -1; const v = value.trim(); const base = v ? setText(map, id, curLang, v) : map; const r = addSibling(base, id, curLang); if (r.id < 0) return -1; commit(r.state); return r.id; }}
                onSplit={(id, left, right) => { if (locked || id === 1) return -1; const l = left.trim(); const r = right.trim(); const base = l ? setText(map, id, curLang, l) : map; const added = addSibling(base, id, curLang, r || "Ý mới"); if (added.id < 0) return -1; commit(added.state); return added.id; }}
                keptPreviousLabel={t.outlineKeptPreviousText}
                onAddChild={(id, value) => { if (locked) return -1; const v = value.trim(); const base = v ? setText(map, id, curLang, v) : map; const r = addTopic(base, id, curLang); if (r.id < 0) return -1; commit(r.state); return r.id; }}
                onIndent={(id, value) => { if (locked) return false; const par = outlineIndentParentId(map, id); if (par === null) return false; const v = value.trim(); const base = v ? setText(map, id, curLang, v) : map; commit(moveTopic(base, id, par)); return true; }}
                onOutdent={(id, value) => { if (locked) return false; const par = outlineOutdentParentId(map, id); if (par === null) return false; const v = value.trim(); const base = v ? setText(map, id, curLang, v) : map; commit(moveTopic(base, id, par)); return true; }}
                onMove={(id, targetId) => { if (!locked) { commit(applyOutlineDrop(map, id, targetId)); learnHint("grip"); } }}
                onEditStart={() => learnHint("doubletap")}
                onGripEngage={() => setGripSeq((n) => n + 1)}
                lockedNote={t.blockedLockedNote}
                blockedLockedReason={t.blockedLockedReason}
                blockedFilteredReason={t.blockedFilteredReason}
                filteredHint={t.outlineFilteredHint}
                editHint={t.outlineEditHint}
                editDoneLabel={t.editDone}
                editCancelLabel={t.cancel}
                editHintFiltered={t.outlineFilteredEditHint}
                jumpLabel={t.outlineJump}
                addChildLabel={t.outlineAddChild}
                addSiblingLabel={t.outlineAddSibling}
                indentLabel={t.outlineIndent}
                outdentLabel={t.outlineOutdent}
                dragLabel={t.outlineDrag}
                jumpShort={t.outlineJumpShort}
                addChildShort={t.outlineAddChildShort}
                addSiblingShort={t.outlineAddSiblingShort}
                indentShort={t.outlineIndentShort}
                outdentShort={t.outlineOutdentShort}
                dragShort={t.outlineDragShort}
                moveUpShort={t.outlineMoveUpShort}
                moveDownShort={t.outlineMoveDownShort}
                moveUpLabel={t.outlineMoveUp}
                moveDownLabel={t.outlineMoveDown}
                movedToLabel={t.outlineMovedTo}
                movedUndoLabel={t.movedUndo}
                undoLabel={t.undone}
                onMoveStep={(id, dir) => { if (!locked) { const next = outlineMoveByStep(map, id, dir); if (next !== map) commit(next); } }}
                onUndoMove={() => { if (!locked) undo(); }}
                iconLabels={iconLabels}
                externalLinkLabel={t.openExternalLink}
                colorFilter={topicColorFilter}
                onColorFilter={setTopicColorFilter}
                colorLabels={topicColorLabels}
                allColorLabel={t.topicColorAll}
                dueLabels={{ today: t.dueToday, overdue1: t.dueOverdue1, overdue: t.dueOverdueDays, in1: t.dueIn1, inDays: t.dueInDays, done: t.dueDone, milestone: t.dueMilestone, recurDaily: t.rptDaily, recurWeekly: t.rptWeekly, recurMonthly: t.rptMonthly }}
              />
            )}

          </div>

          {railOpen ? (
            <button
              className="km-scrim"
              aria-label={t.closeRail}
              onClick={closeRail}
            />
          ) : null}
          <NotePanel
            className="km-rail"
            style={
              narrow
                ? {
                    height: sheetHeightCss,
                    ["--keyboard-inset" as string]: `${kbInset}px`,
                    bottom: kbInset > 0 ? kbInset : undefined,
                    transition: dragSheetH !== null ? "none" : undefined,
                  }
                : undefined
            }
            onClose={closeRail}
            locked={locked}
            studyToggles={[
              { id: "pomodoro", label: t.pomodoroTitle, pressed: enabledFeatures.has(POMODORO_MANIFEST.id), onToggle: () => { void toggleFeature(POMODORO_MANIFEST); } },
              { id: "tts", label: t.ttsTitle, pressed: enabledFeatures.has(TTS_MANIFEST.id), onToggle: () => { void toggleFeature(TTS_MANIFEST); } },
              { id: "due", label: t.dueTitle, pressed: enabledFeatures.has(DUE_MANIFEST.id), onToggle: () => { const on = !enabledFeatures.has(DUE_MANIFEST.id); try { window.localStorage.setItem(DUE_MANIFEST.storageNamespace, JSON.stringify({ enabled: on })); } catch {} void toggleFeature(DUE_MANIFEST); } },
            ]}
            studyLoadError={featureLoadError ? t.packageLoadError.replace("{name}", getFeatureManifest(featureLoadError.id)?.name[ui] ?? featureLoadError.id) : null}
            onStudyRetry={() => { const m = featureLoadError ? getFeatureManifest(featureLoadError.id) : null; if (m) void loadFeature(m).then((ok) => { if (ok && m.ports.includes("ui.openPanel")) { setPanelFeatureId(m.id); setPomodoroPanelOpen(true); } }); }}
            definitionEmptyWarning={selected && !(selected.def[curLang] ?? "").trim() && map.langs.some((l) => l !== curLang && (selected.def[l] ?? "").trim()) ? t.defEmptyInLang.replace("{lang}", curLang.toUpperCase()) : null}
            readAloud={
              loadedFeatures.has("tts") && typeof window !== "undefined" && "speechSynthesis" in window
                ? {
                    label: ttsSpeaking && !ttsPaused ? t.ttsStop : ttsPaused ? t.ttsResume : t.ttsRead,
                    speaking: ttsSpeaking,
                    paused: ttsPaused,
                    pauseSupported: ttsPauseSupported,
                    pauseLabel: t.ttsPause,
                    onToggle: () => featureHandlesRef.current.get("tts")?.runCommand("tts.toggle"),
                    onPauseToggle: () => featureHandlesRef.current.get("tts")?.runCommand("tts.pause"),
                    rate: ttsRate,
                    rates: [0.75, 1, 1.25, 1.5],
                    onRate: (r) => { setTtsRate(r); featureHandlesRef.current.get("tts")?.runCommand(`tts.rate.${r}`); },
                    speedLabel: t.ttsSpeed,
                    speedTitle: t.ttsSpeedNext,
                  }
                : null
            }
            resizeHandle={
              <div
                className="km-railresize"
                role="separator"
                aria-orientation="vertical"
                aria-label={t.resizeRail}
                aria-valuemin={railMin}
                aria-valuemax={railMax}
                aria-valuenow={effRailWidth}
                tabIndex={0}
                onPointerDown={startRailResize}
                onKeyDown={onRailResizeKey}
              />
            }
            sheetHandle={
              <button
                type="button"
                className="km-sheetgrip"
                aria-label={t.sheetGrip}
                onPointerDown={startSheetDrag}
                onClick={() => {
                  if (gripMovedRef.current) return;
                  setSheetStop(sheetStop === "expanded" ? "collapsed" : "expanded");
                }}
              >
                <span className="km-sheetbar" aria-hidden="true" />
              </button>
            }
            t={t}
            crumbs={crumbs}
            crumbIds={crumbIds}
            selectedLevel={selected?.level ?? 1}
            selectedIsRoot={!selected || selected.id === 1}
            parentLevel={getTopic(map, selected?.parent ?? 0)?.level ?? 1}
            definition={selected?.def[curLang] ?? ""}
            curLang={curLang}
            langs={map.langs}
            rows={asideRows}
            onLevelChange={(level) => {
              if (selected) commit(setLevel(map, selected.id, level));
            }}
            onDefinitionFocus={() => {
              setDefFocused(true);
              setSession(beginDefinitionEdit);
              if (narrow) setSheetStop("expanded");
            }}
            onDefinitionBlur={() => {
              setDefFocused(false);
              setSession(endDefinitionEdit);
            }}
            onDefinitionKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                e.currentTarget.blur();
              }
            }}
            onDefinitionChange={(value) => {
              if (selected) setSession((s) => setDefinitionDraft(s, curLang, value));
            }}
            onLangChange={setCurLang}
            onJump={goToTopic}
            iconValue={selected?.icon ?? null}
            dueValue={selected?.due ?? null}
            rptValue={selected?.rpt ?? null}
            onRptChange={selected && selected.done !== null ? (v) => { if (!locked) commit(setRecurrence(map, selected.id, v)); } : undefined}
            onDueChange={selected ? (v) => { if (!locked) commit(setDue(map, selected.id, v)); } : undefined}
            dueIsMilestone={selected ? selected.done === null : undefined}
            externalUrl={selected?.url ?? null}
            onExternalUrlChange={(value) => {
              if (!selected) return;
              const current = selected.url ?? null;
              const next = value === "" ? null : value;
              if (next === current) return;
              commit(setTopicUrl(map, selected.id, next));
            }}
            iconLabels={iconLabels}
            onPickIcon={(id) => {
              if (selected && !locked) commit(setTopicIcon(map, selected.id, id));
            }}
            onRemoveIcon={() => {
              if (selected && !locked) commit(setTopicIcon(map, selected.id, null));
            }}
            imageUrl={selected?.image ? imageUrls[selected.image.ref] ?? null : null}
            imageOverBudget={map.nodes.reduce((sum, n) => sum + (n.image?.bytes ?? 0), 0) > 50 * 1024 * 1024}
            onAttachImage={attachImage}
            onRemoveImage={removeImage}
            attachments={selected?.attachments ?? []}
            attachmentUrls={attachmentUrls}
            onAttachFile={attachFile}
            onRemoveAttachment={removeAttachmentById}
            shapeValue={selected?.shape ?? null}
            shapeLabels={shapeLabels}
            onPickShape={(id) => {
              if (selected && !locked) commit(setTopicShape(map, selected.id, id));
            }}
            onRemoveShape={() => {
              if (selected && !locked) commit(setTopicShape(map, selected.id, null));
            }}
            colorValue={selected?.color ?? null}
            colorLabels={topicColorLabels}
            onPickColor={(id) => { if (selected && !locked) commit(setTopicColor(map, selected.id, id)); }}
            onRemoveColor={() => { if (selected && !locked) commit(setTopicColor(map, selected.id, null)); }}
            onApplyColorToBranch={() => { if (selected && !locked && selected.color) commit(setTopicColorForBranch(map, selected.id, selected.color)); }}
          />
        </div>
      </section>

      {styleEditor ? (
        <div className="km-helpwrap">
          <button
            className="km-helpscrim"
            aria-label={t.cancel}
            onClick={() => closeStyleEditor()}
          />
          <div
            className="km-help"
            role="dialog"
            aria-modal="true"
            aria-label={
              styleEditor.mode === "create" ? t.canvasNewTitle : t.canvasEditTitle
            }
            onKeyDownCapture={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                e.nativeEvent.stopImmediatePropagation();
                closeStyleEditor();
              }
            }}
          >
            <b>
              {styleEditor.mode === "create" ? t.canvasNewTitle : t.canvasEditTitle}
            </b>
            <label className="km-lb" htmlFor="km-style-name">
              {t.canvasNameLabel}
            </label>
            <input
              id="km-style-name"
              type="text"
              value={styleEditor.name}
              autoFocus
              onChange={(e) =>
                setStyleEditor((prev) => (prev ? { ...prev, name: e.target.value } : prev))
              }
            />
            {(
              [
                ["bg", t.colorStageBg],
                ["nodeBg", t.colorNodeBg],
                ["nodeText", t.colorNodeText],
                ["line", t.colorEdge],
                ["root", t.colorRoot],
                ["progress", t.colorProgress],
              ] as [Exclude<keyof CanvasStyleColors, "hullLine" | "hullFill">, string][]
            ).map(([key, label]) => {
              const raw = styleEditor.colors[key];
              const invalid = normalizeHexColor(raw) === null;
              return (
                <div key={key} style={{ marginTop: 8 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span className="km-lb" style={{ minWidth: 110 }}>
                      {label}
                    </span>
                    <input
                      type="color"
                      aria-label={label}
                      value={normalizeHexColor(raw) ?? "#000000"}
                      onChange={(e) =>
                        setStyleEditor((prev) =>
                          prev
                            ? { ...prev, colors: { ...prev.colors, [key]: e.target.value } }
                            : prev,
                        )
                      }
                    />
                    <input
                      type="text"
                      aria-label={label}
                      spellCheck={false}
                      value={raw}
                      style={{ flex: 1, minWidth: 0 }}
                      aria-invalid={invalid}
                      onChange={(e) =>
                        setStyleEditor((prev) =>
                          prev
                            ? { ...prev, colors: { ...prev.colors, [key]: e.target.value } }
                            : prev,
                        )
                      }
                    />
                  </div>
                  {invalid ? (
                    <div className="km-lb" role="alert" style={{ color: "var(--danger)" }}>
                      {t.canvasInvalidHex}
                    </div>
                  ) : null}
                </div>
              );
            })}
            {(() => {
              const normalized = normalizeCanvasColors(styleEditor.colors);
              if (!normalized) return null;
              const ratios = paletteContrast(normalized);
              const worst = Math.min(ratios.nodeOnNode, ratios.nodeOnStage);
              if (worst >= 7) return null;
              return (
                <div
                  className="km-lb"
                  role="alert"
                  style={{ marginTop: 8, color: "var(--danger)" }}
                >
                  {t.canvasContrastBlock.replace(
                    "{ratio}",
                    worst.toFixed(1),
                  )}
                </div>
              );
            })()}
            <div className="km-lb" style={{ marginTop: 8 }}>
              {t.canvasLocalOnly}
            </div>
            <div className="km-confirmrow">
              <button
                disabled={
                  !normalizeCanvasColors(styleEditor.colors) ||
                  (() => {
                    const normalized = normalizeCanvasColors(styleEditor.colors);
                    if (!normalized) return true;
                    const ratios = paletteContrast(normalized);
                    return Math.min(ratios.nodeOnNode, ratios.nodeOnStage) < 7;
                  })()
                }
                onClick={() => saveStyleEditor()}
              >
                {t.saveName}
              </button>
              <button onClick={() => closeStyleEditor()}>{t.cancel}</button>
              <button
                onClick={() =>
                  setStyleEditor((prev) =>
                    prev ? { ...prev, colors: { ...prev.seed } } : prev,
                  )
                }
              >
                {t.canvasResetSource}
              </button>
              {styleEditor.mode === "edit" ? (
                <button onClick={() => deleteStyleFromEditor()}>{t.canvasDelete}</button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
      {cloudConfirm ? (
        <div className="km-helpwrap">
          <button
            className="km-helpscrim"
            aria-label={t.cancel}
            onClick={() => {
              cloudConfirm.resolve(false);
              setCloudConfirm(null);
            }}
          />
          <div className="km-help km-confirm" role="alertdialog" aria-modal="true" aria-label={t.cloudChangedTitle}>
            <b>{t.cloudChangedTitle}</b>
            <p>{t.cloudChangedBody.replace("{name}", cloudConfirm.fileName)}</p>
            <p>{t.cloudChangedReassure}</p>
            <div className="km-confirmrow">
              <button type="button" onClick={() => { cloudConfirm.resolve(false); setCloudConfirm(null); openGuideWith(ui === "vi" ? "lưu bản đồ lên mây khi file đã đổi" : "save map to cloud when the file changed"); }}>
                {t.askAssistant}
              </button>
              <button
                autoFocus
                onClick={() => {
                  cloudConfirm.resolve(false);
                  setCloudConfirm(null);
                }}
              >
                {t.cancel}
              </button>
              <button
                className="km-danger"
                onClick={() => {
                  cloudConfirm.resolve(true);
                  setCloudConfirm(null);
                }}
              >
                {t.overwriteCloud}
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {importConfirm ? (
        <div className="km-helpwrap">
          <button className="km-helpscrim" aria-label={t.cancel} onClick={() => setImportConfirm(null)} />
          <div className="km-help km-confirm" role="alertdialog" aria-modal="true" aria-label={t.impReplace}>
            <p>{t.impConfirm.replace("{title}", importConfirm.title).replace("{n}", String(importConfirm.next.nodes.length)).replace("{current}", active.name)}</p>
            <div className="km-confirmrow">
              <button autoFocus onClick={() => setImportConfirm(null)}>{t.cancel}</button>
              <button onClick={applyImportAddNew}>{t.impAddNew}</button>
              <button className="km-danger" onClick={applyImportReplace}>{t.impReplace}</button>
            </div>
          </div>
        </div>
      ) : null}
      {!guideOpen && !focusMode ? (
        <button
          type="button"
          className="km-guidefab"
          aria-label={t.guideAssistant}
          title={t.guideAssistant}
          onClick={() => setGuideOpen(true)}
        >
          <Sprout />
        </button>
      ) : null}
      {guideOpen && !focusMode ? (
        <GuidePanel
          t={t}
          ui={ui}
          flow={flow}
          busy={flowBusy}
          resetNotice={guideInit.reset}
          reviewLines={guideReviewLines}
          currentRootName={getTopic(map, 1)?.text[curLang] ?? ""}
          onClose={() => setGuideOpen(false)}
          onStart={() => { markWelcome("acted"); runFlow({ type: "START" }); }}
          onPickGoal={(goal: GoalId) => runFlow({ type: "PICK_GOAL", goal })}
          onNextCenter={(name) => runFlow({ type: "NEXT", name })}
          onNextBranches={(branches) => runFlow({ type: "NEXT", branches })}
          onBack={() => runFlow({ type: "BACK" })}
          onCancel={() => runFlow({ type: "CANCEL" })}
          onConfirm={() => runFlow({ type: "CONFIRM" })}
          onRetry={() => runFlow({ type: "RETRY" })}
          locked={locked}
          seedQuery={guideSeed}
          driveState={driveFlow}
          driveBusy={driveBusy}
          onDriveEvent={(event) => void runDriveEvent(event)}
          onShowHintsAgain={resetHints}
        />
      ) : null}
      {pomodoroPanelOpen && !focusMode && panelFeatureId && enabledFeatures.has(panelFeatureId) && panelByFeature[panelFeatureId]
        ? (() => {
            const PanelComponent = panelByFeature[panelFeatureId];
            return <PanelComponent t={t} onClose={() => setPomodoroPanelOpen(false)} tasks={map.nodes.filter((n) => n.done !== null).map((n) => ({ id: n.id, due: n.due ?? null, done: n.done, text: textOf(n) }))} onJump={(id) => { setPomodoroPanelOpen(false); goToTopic(id); }} />;
          })()
        : null}
      {pomodoroChip && enabledFeatures.has(POMODORO_MANIFEST.id) ? (
        focusMode ? (
          <span className="km-pomodorochip km-pomodorochip-focus" role="status" aria-label={pomodoroChip.label[ui]} data-focus-timer-chip="true">
            <span>{pomodoroChip.label[ui]}</span>
            <button type="button" onClick={() => setFocusMode(false)}>{t.exitFocus}</button>
          </span>
        ) : (
        <button
          type="button"
          className="km-pomodorochip"
          aria-label={pomodoroChip.label[ui]}
          onClick={() => { setPanelFeatureId(POMODORO_MANIFEST.id); setPomodoroPanelOpen(true); }}
        >
          {pomodoroChip.label[ui]}
        </button>
        )
      ) : null}
      {moveToast && !focusMode ? (
        <div className="km-toast" role="status" data-move-toast="true">
          <span>{t.movedUndo}</span>
          <button type="button" style={{ minHeight: 48 }} onClick={() => { undo(); setMoveToast(false); }}>{t.undone}</button>
        </div>
      ) : null}
      {pomodoroToast ? (
        <div className="km-toast" role="status">
          {pomodoroToast}
        </div>
      ) : null}
      {trashToast && !focusMode ? (
        <div className="km-toast" role="status" data-trash-toast="true">
          {t.trashedToast.replace("{name}", trashToast.name)}
          <button type="button" style={{ minHeight: 48 }} onClick={() => restoreMap(trashToast.id)}>{t.undone}</button>
        </div>
      ) : null}
      {frOpen ? (
        <div className="km-helpwrap">
          <button
            className="km-helpscrim"
            aria-label={t.closePanel}
            onClick={closeFindReplace}
          />
          <div className="km-help km-frpanel" role="dialog" aria-modal="true" aria-label={t.frCommand}>
            <FindReplacePanel
              initialFocus={frFocusField}
              t={t}
              lang={curLang}
              session={session}
              onClose={closeFindReplace}
              onReplaceAll={findReplaceAll}
              onJumpToTopic={goToSearchResult}
              onUndo={undo}
            />
          </div>
        </div>
      ) : null}
      {viewerImageSrc ? <ImageViewer src={viewerImageSrc} alt={t.viewImageFull} closeLabel={t.closeImageViewer} onClose={() => setViewerImageSrc(null)} /> : null}
      {paletteOpen ? (
        <div className="km-helpwrap">
          <button
            className="km-helpscrim"
            aria-label={t.findCommand}
            onClick={() => setPaletteOpen(false)}
          />
          <div className="km-help km-palettewrap" role="dialog" aria-modal="true" aria-label={t.findCommand}>
            <CommandPalette
              t={t}
              commands={paletteCommands}
              topics={session.map.nodes.flatMap((n) => {
                const label = textOf(n);
                if (!label) return [];
                // Same ancestor walk as the Dàn ý search path (OutlineView pathOf): root-first labels.
                const path: string[] = [];
                const seen = new Set<number>([n.id]);
                for (let cur = getTopic(session.map, n.parent); cur && !seen.has(cur.id); cur = getTopic(session.map, cur.parent)) {
                  seen.add(cur.id);
                  const ancestorLabel = textOf(cur);
                  if (ancestorLabel) path.unshift(ancestorLabel);
                }
                // EU v6 luồng 18 điểm 1: search every language's text + Định nghĩa,
                // like the Dàn ý (searchOutlineDetailed), not only the current label.
                const langs = [...new Set([...session.map.langs, ...Object.keys(n.text), ...Object.keys(n.def)])];
                const searchParts: string[] = [];
                const searchVariants: { field: "text" | "def"; lang: string | null; text: string }[] = [];
                const seenVariant = new Set<string>();
                for (const lang of langs) {
                  for (const field of ["text", "def"] as const) {
                    const value = field === "text" ? n.text[lang] : n.def[lang];
                    if (!value) continue;
                    searchParts.push(value);
                    if (field === "def" || lang !== curLang) {
                      const key = `${field}\0${lang}\0${value}`;
                      if (!seenVariant.has(key)) { seenVariant.add(key); searchVariants.push({ field, lang, text: value }); }
                    }
                  }
                }
                return [{ id: n.id, label, ...(path.length ? { path } : {}), searchText: searchParts.join("\n"), ...(searchVariants.length ? { searchVariants } : {}) }];
              })}
              onSelectTopic={goToSearchResult}
              onClose={() => setPaletteOpen(false)}
            />
          </div>
        </div>
      ) : null}
      {clipNotice ? <div className="km-lockchip" role="status"><span>{clipNotice}</span></div> : null}
      {locked && !focusMode ? (
        <div className="km-lockchip" aria-hidden="true">
          <HeaderIcon id="lock" size={14} />
          <span>{t.narrowLocked}</span>
        </div>
      ) : null}
      {savedChip && easyRead ? (
        <div className="km-savedchip" role="status">
          {t.saved}
        </div>
      ) : null}
      {pdfError && !focusMode ? (
        <div className="km-smartchip" role="status">
          <span>{pdfError}</span>
        </div>
      ) : null}
      {showSampleChip ? (
        <div className="km-samplechip" role="status">
          <span className="km-samplechip-text">{t.sampleMapLabel}</span>
          <button type="button" className="km-samplechip-btn" disabled={locked} onClick={() => { markWelcome("acted"); addChildAndEdit(sel); }}>
            {t.addFirstTopic}
          </button>
        </div>
      ) : null}
      {showWelcome ? (
        <div className="km-welcome" role="status">
          <span className="km-welcome-text">{t.welcomeLine}</span>
          <span className="km-welcome-autosave">{t.welcomeAutosave}</span>
          <button type="button" className="km-welcome-btn" onClick={() => { markWelcome("acted"); setGuideOpen(true); }}>
            {t.welcomeFirstMap}
          </button>
          {TEMPLATE_INDEX.length > 0 ? (
            <button type="button" className="km-welcome-btn km-welcome-secondary" onClick={() => setLibOpen(true)}>
              {t.welcomeFromTemplate}
            </button>
          ) : null}
          <button type="button" className="km-welcome-btn km-welcome-secondary" onClick={() => markWelcome("dismissed")}>
            {t.welcomeGotIt}
          </button>
          <button type="button" className="km-welcome-close" aria-label={t.dismissHint} onClick={() => markWelcome("dismissed")}>
            {"×"}
          </button>
        </div>
      ) : null}
      {activeHint && candidate?.sig === activeHint.sig && !focusMode ? (
        <div className="km-smartchip" role="status">
          <span>
            {activeHint.id === "edit"
              ? t.hintEdit
              : activeHint.id === "crosslink"
                ? t.hintLink
                : activeHint.id === "child"
                  ? t.hintChild
                  : activeHint.id === "auto"
                    ? t.hintAutoMode
                    : activeHint.id === "topdown"
                      ? t.hintTopdownMode
                      : activeHint.id === "balanced"
                        ? t.hintBalancedMode
                      : activeHint.id === "radial"
                        ? t.hintRadialMode
                      : activeHint.id === "free"
                      ? t.hintFreeMode
                      : activeHint.id === "level"
                        ? t.hintLevel
                        : activeHint.id === "lock"
                          ? t.lockHint
                          : activeHint.id === "longpress"
                            ? t.hintLongPress
                            : activeHint.id === "doubletap"
                              ? t.hintDoubleTap
                              : activeHint.id === "grip"
                                ? t.hintGrip
                                : t.hintOutline}
          </span>
          <button aria-label={t.dismissHint} onClick={() => dismissHint(activeHint.id)}>
            {"×"}
          </button>
        </div>
      ) : null}

      {focusMode ? (
        <span className="km-exfocusrow">
          <button className="km-exfocus" onClick={() => setFocusMode(false)}>
            {t.exitFocus}
          </button>
          <button className="km-exfocus" data-km-present-enter onClick={() => enterPresentation()}>
            {t.present}
          </button>
        </span>
      ) : null}
      <Dock
        t={t}
        mini={focusMode}
        easy={easyRead}
        narrow480={narrow480}
        undoDisabled={!session.undoStack.length}
        redoDisabled={!session.redoStack.length}
        maxLevel={maxLevel}
        onUndo={undo}
        onRedo={redo}
        onLevel={trackLevelChange}
        onZoomMenuOpenChange={setDockZoomOpen}
        onZoomOut={() => zoomKeepingCenter(stepManualZoom(zoomRef.current, -1))}
        onZoomIn={() => zoomKeepingCenter(stepManualZoom(zoomRef.current, 1))}
        onFit={fitZoom}
        onRoot={centreRoot}
        rootDisabledReason={rootAtCenter ? t.rootCentered : undefined}
        collapsed={dockCollapsed}
        onCollapsedChange={setDockCollapsed}
        wide900={!narrow}
        zoomLevel={zoomLevel}
      />
      {historyOpen && HistoryPanelComp ? (
        <HistoryPanelComp t={t} session={session} mapName={active.name} persistFailed={histPersistFailed} onJump={(i) => { setSession((s) => jumpToSession(s, i)); }}
          onTrim={(ns) => setSession(ns)}
          onClear={() => { try { window.localStorage.removeItem(`kwanmind.history.v1:${active.id}`); } catch {} setSession((s) => ({ ...s, undoStack: [], redoStack: [], stepAt: [], redoAt: [], currentAt: undefined })); setHistPersistFailed(false); setHistoryOpen(false); }}
          onClose={() => setHistoryOpen(false)} />
      ) : null}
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
