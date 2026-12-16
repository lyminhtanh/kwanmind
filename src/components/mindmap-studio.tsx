"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { shouldCheckForUpdate, shouldReloadOnUpdate, shouldSendRefresh } from "@/lib/pwa-update";
import { applyRestructureBranches, WEBMCP_RESTRUCTURE_SCHEMA } from "@/lib/webmcp-restructure";
import { applyStudyConfig, applySyncBilingualTopics, WEBMCP_STUDY_SCHEMA, WEBMCP_SYNC_SCHEMA } from "@/lib/webmcp-study";
import { parseStoredPomodoro } from "@/features/pomodoro/storage";
import { applyUpsertTopics, buildMindmapContext, detectModelContext, readWebmcpEnabled, writeWebmcpEnabled, WEBMCP_TOOL_SCHEMAS } from "@/lib/webmcp";
import dynamic from "next/dynamic";
import type { MapState, Topic } from "@/lib/types";
import { activeEntry, addLang, addTopic, addSibling, moveTopic, outlineIndentParentId, outlineOutdentParentId, applyOutlineDrop, outlineMoveByStep, splitTopicAt, mergeOutlineWithPrevious, setDoneForTopics, removeTopics, addCrossLink, addLibraryEntry, isCollapsedOnlyChange, removeLibraryEntry, renameLibraryEntry, setCollapsed, setDone, setDue, setRecurrence, setLevel, setText, setTopicIcon, setTopicShape, setTopicColor, setTopicColorForBranch, setTopicUrl, nodeRole, withActiveState, effectiveShape, presetUniformRadius, normalizePresetStampedShapes } from "@/lib/mindmap";
import {autoLayout} from "@/lib/auto-layout";
import {topDownLayout} from "@/lib/topdown-layout";
import {balancedLayout} from "@/lib/balanced-layout";
import {parseMindmapDetailed, parseMindmapTextDetailed} from "@/lib/parse";
import {type LibraryState} from "@/lib/library";
import {cloneState, rootsOf} from "@/lib/tree";
import {blankState, libraryFromMap, mapTitle, sampleLibrary, sampleState} from "@/lib/sample";
import { loadShareList } from "@/lib/share-list";
import {childrenOf, hiddenDescendantCount, getTopic, treeNavTarget, visibleNavTarget, topicSubtreeText} from "@/lib/tree";
import {setTopicImage, addAttachment, removeAttachment} from "@/lib/node-media";
import {normalizeTopicColor, topicColorDimmedIds, type TopicColor} from "@/lib/topic-color";
import { boundsOfSized, FIT_INSETS, FIT_MIN_ZOOM, fitView, MANUAL_MIN_ZOOM, clampManualZoom, stepManualZoom } from "@/lib/fit";
import { radialLayout } from "@/lib/radial-layout";
import { chromePlan, normalizeLayoutMode, topicSize, type LayoutMode } from "@/lib/layout-mode";
import { flattenOutline } from "@/lib/outline-flatten";
import { effectiveMaxLevel, isCleanMode } from "@/lib/max-level";
import { serializeMindmap } from "@/lib/serialize";
import { buildPresentationSteps, presentationVirtualState, presentationStartIndex, presentationResumeIndex, presentationNextBranchIndex, presentationStepCounter, resolvePresentationBranchRoot, shouldAutoPresentSharedMap } from "@/lib/presentation";
import { branchHulls, progressOf, visibleTopics } from "@/lib/visibility";
import { connectorGeometry, connectorPath, connectorLineColor, diamondPoints, labelTiltFor, subOnFillColor, starPoints, isLabelOnLine, shelfSegment, treeDepths, visibleDescendantCounts, DEFAULT_BRANCH_STYLE, resolveDepthPaint, cssRadii } from "@/lib/branch-geometry";
import { setLibraryEntryLayout, trashLibraryEntry, restoreLibraryEntry, purgeExpiredTrash, purgeAllTrash, restoreExpiringTrash, liveEntries, setActiveLibraryEntry, MAX_LIBRARY_FOLDERS, createLibraryFolder, moveLibraryEntry, removeLibraryFolder, renameLibraryFolder, TRASH_RETENTION_MS } from "@/lib/library";
import { foldForSearch, searchOutline } from "@/lib/outline-search";
import { localTodayISO } from "@/lib/due";
import {
  CONSENT_KEY, clearBuffer, parseConsent, serializeConsent, setConsentTier, type ConsentRecord,
} from "@/lib/telemetry";
import {
  addChildSession,
  addSiblingSession,
  commitMap,
  pasteTopicSession,
  deleteSelectedSession,
  finishEditSession,
  isImeComposing,
  normalizeEditDraft,
  replaceAllSession,
  type SessionState,
} from "@/lib/studio";
import { branchFocusRoles } from "@/lib/branch-focus";
import { minimapMaxForViewport, minimapModel, minimapPointToMap, shouldShowMinimap } from "@/lib/minimap";
import { computeEdgeCards, edgePanStep, rectIntersects, type EdgeCard, type EdgeRect } from "@/lib/edge-cards";
import { hasMediaRefs, parseTopicClipboard, serializeTopicBranch } from "@/lib/topic-clipboard";
import { basePathUrl } from "@/lib/base-path";
import { presetChromeMismatch, resolveChromeTheme, type ThemeMode } from "@/lib/theme";
import { WELCOME_KEY, serializeWelcomeState, welcomeIsSeen, type WelcomeSeen } from "@/lib/welcome";
import { ONBOARDING_KEY, initialOnboarding, loadOnboarding, saveOnboarding, type OnboardingEvent, type OnboardingState } from "@/lib/guide/onboarding";
import { TEMPLATE_INDEX } from "@/lib/templates/templates";
import {
  loadUserTemplatesFromStorage,
  type UserTemplate,
} from "@/lib/templates/user-templates";
import { buildMapSvg, type ExportPalette } from "@/lib/export-image";
import { Dock } from "./studio/Dock";
import { useViewState } from "./studio/useViewState";
import { startNodeDrag, type DragState } from "./node-drag";
import { useViewport } from "./studio/useViewport";
import { HeaderIcon } from "./studio/HeaderIcon";
import { NodeActionsMenu } from "./studio/NodeActionsMenu";
import { EmptyCanvasMenu } from "./studio/EmptyCanvasMenu";
import type { GoalId } from "@/lib/guide/first-map";

const GuidePanel = dynamic(
  () => import("./studio/GuidePanel").then((m) => m.GuidePanel),
  { ssr: false },
);
const OnboardingCard = dynamic(
  () => import("./studio/OnboardingCard").then((m) => m.OnboardingCard),
  { ssr: false },
);
import {
  type CloudHandleLike,
  type DriveCloudLinkRecord,
} from "@/lib/cloud-link";
import { deriveCloudStatus } from "@/lib/cloud-status";
import { BUILTIN_STYLESHEETS, builtinStylesheetById, presetPreview } from "@/lib/builtin-stylesheets";
import { detectSyncMode, readSyncModeOverride, resolveSyncMode, writeSyncModeOverride, type SyncMode } from "@/lib/sync-mode";
import { buildOpml, parseOpml, OpmlError, OPML_MAX_BYTES } from "@/lib/opml";
import { assignBranchColors } from "@/lib/style-sheet";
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
import { downloadDriveFileText, ensureKwanmindDriveFolder, uploadDriveFile } from "@/lib/drive/drive";
import { INITIAL_DRIVE, runDrive, type DriveEvent, type DriveServices, type DriveState } from "@/lib/guide/flow/drive-flow";
import { DRIVE_STORAGE_KEY, loadDrive, saveDrive } from "@/lib/guide/flow/drive-storage";
import { commandsForEnabledFeatures, getFeatureManifest, type FeatureManifest } from "@/lib/features/registry";
import type { FeaturePorts } from "@/lib/features/ports";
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
import { RecentChangesDialog } from "./studio/RecentChangesDialog";
import { ExportDialog } from "./studio/ExportDialog";
import { ThemePickerModal } from "./studio/ThemePickerModal";
import { RECENT_CHANGES_SEEN_KEY, parseRecentChangesSeen, recentChangesSeenStamp, serializeRecentChangesSeen, shouldShowRecentChanges } from "@/lib/recent-changes";
import { OutlineView } from "./studio/OutlineView";
import { STR, type StudioStrings, type UiLang } from "./studio/strings";
import { useUiPrefs } from "./studio/useUiPrefs";
import { useLibrarySession } from "./studio/useLibrarySession";
import { useHints } from "./studio/useHints";
import { Sprout } from "./studio/Sprout";
import { NodeEditField } from "./studio/NodeEditField";
import { HintBanner } from "./studio/HintBanner";
import {
  EASY_KEY,
  RAIL_KEY,
  RAIL_WIDTH_KEY,
  STORAGE_KEY,
  STORAGE_KEY_V1,
  TEXT_SCALE_KEY,
  TEXT_SCALES,
  UI_LANG_KEY,
  get100Snapshot,
  getFalseSnapshot,
  getNullSnapshot,
  getTodaySnapshot,
  getViSnapshot,
  pickerWindow,
  readStoredEasy,
  readStoredLibrary,
  readStoredRail,
  readStoredRailWidth,
  readStoredTextScale,
  readStoredTheme,
  readStoredUiLang,
  subscribeStored,
} from "./studio/storage";
import { useCanvasStyles } from "./studio/useCanvasStyles";
import { cloudFileSupport, ensureWritePermission, folderSyncSupport, writeToHandle } from "./studio/cloudFile";
import { useTemplates } from "./studio/useTemplates";
import { useFeaturePanels, FEATURES_ENABLED_KEY } from "./studio/useFeaturePanels";
import { useGuideFlow } from "./studio/useGuideFlow";
import { usePresentation, type PresentationSession } from "./studio/usePresentation";
import { useLasso } from "./studio/useLasso";
import { useMenus } from "./studio/useMenus";
import { useSharedMap } from "./studio/useSharedMap";
import { useTopicClipboard } from "@/components/studio/useTopicClipboard";
import { useDeleteMap } from "@/components/studio/useDeleteMap";
import { useCreateShareLink } from "@/components/studio/useCreateShareLink";
import { useCloudLink, useCloudPanelNewerCheck } from "./studio/useCloudLink";

const POMODORO_MANIFEST = getFeatureManifest("pomodoro") as FeatureManifest;
const TTS_MANIFEST = getFeatureManifest("tts") as FeatureManifest;
const DUE_MANIFEST = getFeatureManifest("due-reminders") as FeatureManifest;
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

// ADR 0083: header cloud status must not branch on window during render —
// server snapshot is false, hydration swaps in the real support verdict.
function readCloudHeaderSupported(): boolean {
  return cloudFileSupport() || folderSyncSupport() || (isGoogleDriveConfigured() && isDriveOriginSupported());
}



export function MindmapStudio() {
  const storedLib = useSyncExternalStore(subscribeStored, readStoredLibrary, getNullSnapshot);
  const [libEdited, setLibEdited] = useState<LibraryState | null>(null);
  const sampleToday = useSyncExternalStore(subscribeStored, getTodaySnapshot, getNullSnapshot);
  const sampleLib = useMemo(() => sampleLibrary("sample", 0, sampleToday), [sampleToday]);
  const lib = libEdited ?? storedLib ?? sampleLib;
  const active = activeEntry(lib);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const zoomRef = useRef(1);
  const pendingScrollRef = useRef<{ wx: number; wy: number; anchorX: number; anchorY: number } | null>(null);
  // The flex-centred canvas (.km-center) sits behind an auto margin when
  // the scaled canvas is smaller than the stage; every world<->screen
  // scroll conversion must include that margin.
  // Screen-space margin of the canvas inside the stage scroll content:
  // measured from rects so flex/root margins are included exactly (the
  // offsetWidth-based estimate missed the .km-center root margin and
  // off-centred Fit — audit A-desktop #7).
  const marginFor = (stageW: number, stageH: number) => {
    const c = canvasRef.current;
    const st = stageRef.current;
    if (!c) return { x: 0, y: 0 };
    if (st) {
      const cr = c.getBoundingClientRect();
      const sr = st.getBoundingClientRect();
      return { x: Math.max(0, cr.left - sr.left + st.scrollLeft), y: Math.max(0, cr.top - sr.top + st.scrollTop) };
    }
    return {
      x: Math.max(0, (stageW - c.offsetWidth) / 2),
      y: Math.max(0, (stageH - c.offsetHeight) / 2),
    };
  };
  const { session, setSession, undo, redo, commit, finishEdit, guardFinishing, pick, syncLocked, toggleLink, clearLink, pointerSelect, lassoSelect, pickExpanded, expandAncestorsOf, beginEditTopic, beginEditSelected, pickByKeyboard, pasteTopicsTo, pasteSiblingOf, changeEditDraft, cancelEdit, splitEdit, commitEditIndent, commitEditOutdent, commitEditAddSibling, commitEditAddChild, pastePayloadAt, applyDropSession, restoreSelection, findReplaceAll, textOf, addChildAndEdit, addSiblingAndEdit, deleteSelected, beginDefinitionEditSession, endDefinitionEditSession, changeDefinitionDraft, historyOpen, setHistoryOpen, jumpHistory, trimHistory, clearHistory, HistoryPanelComp, histPersistFailed, setHistPersistFailed, libSearchText, setLibSearchText, libSearchQuery, setLibSearchQuery, libColorFilter, setLibColorFilter, libSort, setLibSort } = useLibrarySession(active, {
    locked: active.locked === true,
    noteLockAttempt: () => noteLockAttempt(),
    feedback: (msg, err) => ioFeedback(msg, err),
    strings: () => ({ histPersistFailed: t.histPersistFailed, histCapNearToast: t.histCapNearToast, mediaNotCopied: t.mediaNotCopied }),
    getCurLang: () => curLang,
    getNewTopicShape: () => newTopicShapeRef.current,
    clearCloudLastErrorKind: () => setCloudLastErrorKind((k) => (k === "relogin" ? k : null)),
    getTopicClip: () => topicClip,
    setClipNotice: (msg) => setClipNotice(msg),
    probeSystemClip: () => { void probeSystemClip(); },
  });
  const { map, sel, multi, editing, editDraft: editText, editSelectAll, linkFrom } = session;
  const requestDeleteSelected = () => {
    if (locked) return;
    const ids = multi.filter((id) => id !== 1);
    if (!ids.length) return;
    const idSet = new Set(ids);
    let below = 0;
    for (const tp of map.nodes) if (!idSet.has(tp.id) && tp.parent !== 0) {
      let cur: number | undefined = tp.parent;
      while (cur !== undefined && cur !== 0) { if (idSet.has(cur)) { below++; break; } cur = map.nodes.find((x) => x.id === cur)?.parent; }
    }
    let msg: string;
    if (ids.length > 1) msg = t.deleteTopicsConfirm.replace("{n}", String(ids.length));
    else if (below > 0) { const nm = textOf(getTopic(map, ids[0])); msg = t.deleteTopicTreeConfirm.replace("{name}", nm).replace("{n}", String(below)); }
    else msg = t.deleteTopicConfirm.replace("{name}", textOf(getTopic(map, ids[0])));
    if (!window.confirm(msg)) return;
    deleteSelected();
  };
  const {
    ui, setUi, setUiOverride, easyRead, setEasyRead, textScale, setTextScale, savedChip,
    railOpen, setRailOpen, setRailOverride, railWidth, effRailWidth, setRailWidth, railMin, railMax, vw,
    theme, setTheme, systemDark,
  } = useUiPrefs(session.map);
  const [curSel, setCurSel] = useState<string | null>(null);
  const curLang = curSel && map.langs.includes(curSel) ? curSel : map.langs[0];
  const setCurLang = (lang: string) => setCurSel(lang);
  const mode: LayoutMode = normalizeLayoutMode(active.layout);
  const [hullPrefs, setHullPrefs] = useState<Record<string, boolean>>(() => readHullPrefs());
  const [telemetryConsent, setTelemetryConsent] = useState<ConsentRecord>(() => {
    try { return parseConsent(window.localStorage.getItem(CONSENT_KEY)); } catch { return parseConsent(null); }
  });
  const setTelemetryErrors = (on: boolean) => {
    const next = setConsentTier(telemetryConsent, "errors", on, new Date().toISOString());
    setTelemetryConsent(next);
    try { window.localStorage.setItem(CONSENT_KEY, serializeConsent(next)); } catch { /* device storage may refuse */ }
    if (!on) clearBuffer(); // withdrawal clears the local buffer (ADR 0099)
  };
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
  const newTopicShapeRef = useRef<import("@/lib/types").TopicShape | null>(null);
  const {
    view, setView, maxLevel: storedMaxLevel, setMaxLevel: setStoredMaxLevel, zoomLevel, setZoomLevel, stageView, setStageView,
    onlyUnfinished, setOnlyUnfinished, outlineSort, setOutlineSort, topicColorFilter, setTopicColorFilter,
    outlineQuery, setOutlineQuery, committedQuery, setCommittedQuery, saveView,
  } = useViewState({ activeId: lib.activeId, stageRef, zoomRef, pendingScrollRef, marginFor });
  const {
    presetId, activePreset, activeSheet, activeRuntime, choosePreset,
    migrationNotice, dismissMigrationNotice,
  } = useCanvasStyles({ ui, view });
  // ADR 0145 Clean mode (Easy Read off): view pinned to Bản đồ + Đầy đủ.
  const cleanMode = isCleanMode(easyRead);
  const maxLevel = effectiveMaxLevel(storedMaxLevel, { clean: cleanMode });
  const setMaxLevel = (v: number) => { if (!cleanMode) setStoredMaxLevel(v); };
  useEffect(() => { if (cleanMode && view === "outline") setView("map"); }, [cleanMode, view, setView]);

  useEffect(() => {
    // ADR 0110: new topics are created with shape null (follow preset).
    newTopicShapeRef.current = null;
  }, [activePreset]);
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
  const [ioInitialTab, setIoInitialTab] = useState<"file" | "cloud" | "share">("file");
  const [libOpen, setLibOpen] = useState(false);
  const [easyOffHint, setEasyOffHint] = useState(false);
  const prevEasyRef = useRef<boolean | null>(null);
  useEffect(() => {
    const prev = prevEasyRef.current;
    prevEasyRef.current = easyRead;
    if (prev === true && !easyRead) {
      let seen = false;
      try { seen = window.localStorage.getItem("kwanmind.easyOffHintSeen") === "1"; } catch { seen = true; }
      if (!seen) window.setTimeout(() => setEasyOffHint(true), 0);
    }
  }, [easyRead]);
  const dismissEasyOffHint = () => { setEasyOffHint(false); try { window.localStorage.setItem("kwanmind.easyOffHintSeen", "1"); } catch { /* pref only */ } };
  // EU v5 flow6: rename the open Bản đồ straight from the topbar name,
  // through the same renameMap path the Thư viện uses.
  const [topRenameDraft, setTopRenameDraft] = useState<string | null>(null);
  const [headerSaveState, setHeaderSaveState] = useState<"saved" | "saving" | "unsaved">("saved");
  const [headerSavedAt, setHeaderSavedAt] = useState<number | null>(null);
  const topRenameCancelledRef = useRef(false);
  const [topRenameMapId, setTopRenameMapId] = useState(active.id);
  if (topRenameMapId !== active.id) {
    setTopRenameMapId(active.id);
    setTopRenameDraft(null);
  }
  const [focusMode, setFocusMode] = useState(false);
  const [layoutOpen, setLayoutOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [frOpen, setFrOpen] = useState(false);
  const [frFocusField, setFrFocusField] = useState<"find" | "replace">("find");
  const frReturnRef = useRef<HTMLElement | null>(null);
  const [defFocused, setDefFocused] = useState(false);
  // First-open welcome line (ADR 0049): device-local seen state, separate from hint counts.
  const [pendingMoveConfirm, setPendingMoveConfirm] = useState<null | {topicName:string;targetName:string;kind:"canvas";drop:{ids:number[];targetId:number|null;dx:number;dy:number;free:boolean;reorderBeforeId:number|null}} | {topicName:string;targetName:string;kind:"outline";id:number;targetId:number}>(null);
  // ADR 0138 §4 (React #418): the deferred tick below re-applies the stored
  // snapshot after mount so SSR/first-paint text matches the server snapshot.
  // The initializers stay synchronous on purpose: mount effects that read
  // welcome/onboarding must see stored values on first render — deferring the
  // state itself was observed to reset the library session (undo history lost
  // after reload, ADR 0138 §4 bisect).
  const [welcomeSeen, setWelcomeSeen] = useState<boolean>(() => { try { return welcomeIsSeen(window.localStorage.getItem(WELCOME_KEY)); } catch { return false; } });
  // Cleanfix-B (audit B-mobile §5/§7): on coarse (touch) pointers the topic
  // editor is a centred modal dialog (portal, outside the zoom/pan-transformed
  // canvas), never the node-anchored field that clipped at the viewport edge.
  const [coarsePointer, setCoarsePointer] = useState<boolean>(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(pointer: coarse)");
    const sync = () => setCoarsePointer(mq.matches);
    sync();
    mq.addEventListener?.("change", sync);
    return () => mq.removeEventListener?.("change", sync);
  }, []);
  // Starting an edit closes the Welcome card so it can never stack over the editor.
  /* eslint-disable react-hooks/set-state-in-effect -- one-shot syncs at edit start (welcome close + coarse pointer), not cascades */
  useEffect(() => { if (editing !== null && !welcomeSeen) setWelcomeSeen(true); }, [editing]);
  // Re-sync coarse at edit start (pointer type can settle after mount on some engines).
  useEffect(() => { if (editing !== null) setCoarsePointer(window.matchMedia("(pointer: coarse)").matches); }, [editing]);
  /* eslint-enable react-hooks/set-state-in-effect */
  // Modal sizing follows the visual viewport (virtual keyboard shrinks it):
  // publish its height as a CSS var the modal scrim consumes.
  useEffect(() => {
    if (editing === null || !coarsePointer) return;
    const root = document.documentElement;
    const upd = () => { const h = window.visualViewport?.height; if (h) root.style.setProperty("--km-vvh", `${Math.round(h)}px`); };
    upd();
    window.visualViewport?.addEventListener("resize", upd);
    return () => { window.visualViewport?.removeEventListener("resize", upd); root.style.removeProperty("--km-vvh"); };
  }, [editing, coarsePointer]);
  // New-user onboarding (PO-O1..O10, ADR 0111): absorbs the ADR 0049 welcome
  // seen-state on first load (PO-O10) — a seen welcome never re-shows the flow.
  const [obState, setObState] = useState<OnboardingState>(() => loadOnboarding().state);
  const [obCollapsed, setObCollapsed] = useState(() => loadOnboarding().state.collapsed === true);
  const [obHydrated, setObHydrated] = useState(false);
  const obStartRef = useRef<((loaded: OnboardingState) => void) | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot mount hydration from device storage (ADR 0138 §4)
  useEffect(() => {
    // Deferred one tick past the mount commit: updates issued synchronously
    // in the mount effect were observed to be lost with the mount batch
    // (START effect never re-ran, stored collapsed state never applied).
    const t = window.setTimeout(() => {
    try { setWelcomeSeen(welcomeIsSeen(window.localStorage.getItem(WELCOME_KEY))); } catch { /* keep false */ }
    const loaded = loadOnboarding();
    if (!loaded.existed) {
      try {
        const rawWelcome = window.localStorage.getItem(WELCOME_KEY);
        const seen = rawWelcome ? (() => { try { const j = JSON.parse(rawWelcome); return j && (j.seen === "dismissed" || j.seen === "acted") ? j.seen : null; } catch { return null; } })() : null;
        if (seen) {
          const absorbed: OnboardingState = {
            ...initialOnboarding(loaded.state.lang),
            step: "done",
            completed: seen === "acted" ? ["firstMap"] : [],
            skipped: seen === "acted" ? [] : ["theme", "stylesheet", "sample", "firstMap"],
            sampleViewed: seen === "acted", sampleDismissed: seen === "dismissed",
            firstMapStarted: seen === "acted",
          };
          saveOnboarding(absorbed);
          setObState(absorbed);
          setObCollapsed(absorbed.collapsed === true);
          setObHydrated(true);
          return;
        }
      } catch { /* fall through to fresh state */ }
    }
    setObState(loaded.state);
    setObCollapsed(loaded.state.collapsed === true);
    setObHydrated(true);
    // Fire START directly here: eligibility at mount is already decided, and
    // re-running the gated START effect alone proved unreliable when the
    // mount-commit hydration updates batch together (ADR 0138 §4). The
    // gated effect below stays as a backstop (obBusyRef prevents doubles).
    obStartRef.current?.(loaded.state);
    }, 0);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-once hydration from device storage
  }, []);
  const [obReplayConfirmOpen, setObReplayConfirmOpen] = useState(false);
  const locked = active.locked === true || (typeof window !== "undefined" && window.location.hash.startsWith("#map="));
  // ADR 0110 §2: on the FIRST preset change after this fix, topics stamped
  // with the old preset's defaultShape become null (one commit/Undo step,
  // only when something changes). Flag is per-device; locked maps skip it.
  const choosePresetWithNormalization = (id: string) => {
    if (id !== presetId && !locked && typeof window !== "undefined") {
      try {
        if (!window.localStorage.getItem("kwanmind.presetShape0110Normalized")) {
          const normalized = normalizePresetStampedShapes(map, activePreset.defaultShape);
          if (normalized !== map) commit(normalized);
          window.localStorage.setItem("kwanmind.presetShape0110Normalized", "1");
        }
      } catch { /* preference storage unavailable: preset still changes */ }
    }
    choosePreset(id);
  };
  const [lockedSync, setLockedSync] = useState(locked);
  if (lockedSync !== locked) {
    setLockedSync(locked);
    syncLocked(locked);
  }
  const pomodoroMapRef = useRef(map);
  const pomodoroSelRef = useRef(sel);
  const pomodoroLangRef = useRef(curLang);
  const pomodoroUiRef = useRef(ui);
  const pomodoroLockedRef = useRef(locked);
  const { narrow, narrow480, firstNarrowRef, kbInset, vvHeight, vvBottom } = useViewport();
  const {
    cloudRecords, setCloudRecords,
    cloudDiscover, setCloudDiscover,
    cloudDiscoverScanning, setCloudDiscoverScanning,
    cloudConfirm, setCloudConfirm,
    cloudSaving, setCloudSaving, cloudSavingRef,
    cloudLastErrorKind, setCloudLastErrorKind,
    cloudNewerCheck, setCloudNewerCheck,
    applyCloudRecord, removeCloudRecord, forgetCloudRecords,
    withCloudSaving, persistDriveMap, openFromCloud, saveToCloud,
    scanCloudDiscover, importCloudDiscover,
    syncFolder, scheduleFolderSync, chooseSyncFolderAndLink,
  } = useCloudLink();
  const [syncModeOverride, setSyncModeOverride] = useState<SyncMode | null>(() => readSyncModeOverride());
  const [detectedSyncMode] = useState<SyncMode>(() => typeof window === "undefined" ? "folder" : detectSyncMode(window.location.hostname, { driveConfigured: isGoogleDriveConfigured() }));
  const effectiveSyncMode = resolveSyncMode(detectedSyncMode, syncModeOverride);
  const oauthAvailable = isGoogleDriveConfigured() && isDriveOriginSupported();
  const setSyncMode = (mode: SyncMode | null) => { setSyncModeOverride(mode); writeSyncModeOverride(mode); };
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
  const [importConfirm, setImportConfirm] = useState<{ next: MapState; msg: string; warnings: string; title: string } | null>(null);
  const [driveRelogin, setDriveRelogin] = useState(() => driveReloginNeeded());
  // ADR 0090 Dec.5: panel-open Drive check result lives in useCloudLink
  // (keyed by entry/file/trace so switching maps or re-saving never applies a stale verdict).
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
  const {
    enabledFeatures, setEnabledFeatures,
    loadedFeatures, setLoadedFeatures,
    featureRegisteredCommands, setFeatureRegisteredCommands,
    pomodoroPanelOpen, setPomodoroPanelOpen,
    panelByFeature, setPanelByFeature,
    panelFeatureId, setPanelFeatureId,
    pomodoroChip, setPomodoroChip,
    featureLoadError, setFeatureLoadError,
    featureHandlesRef,
    featureAutoLoadRef,
  } = useFeaturePanels();
  const [ttsSpeaking, setTtsSpeaking] = useState(false);
  const [ttsPaused, setTtsPaused] = useState(false);
  const [ttsPauseSupported, setTtsPauseSupported] = useState(() => typeof window !== "undefined" && "speechSynthesis" in window && typeof window.speechSynthesis.pause === "function");
  const [ttsRate, setTtsRate] = useState<number>(() => { try { const r = (JSON.parse(localStorage.getItem("kwanmind.tts.v1") ?? "{}") as { rate?: number }).rate; return r === 0.75 || r === 1.25 || r === 1.5 ? r : 1; } catch { return 1; } });
  const [pomodoroToast, setPomodoroToast] = useState<string | null>(null);
  const [trashToast, setTrashToast] = useState<{ id: string; name: string } | null>(null);
  const [moveToast, setMoveToast] = useState(false);
  const [webmcpEnabled, setWebmcpEnabled] = useState<boolean>(() => readWebmcpEnabled());
  const [webmcpToast, setWebmcpToast] = useState<number | null>(null);
  const webmcpToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const setWebmcpOn = (on: boolean) => { setWebmcpEnabled(on); writeWebmcpEnabled(on); };
  const moveToastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const trashToastTimerRef = useRef<number | null>(null);
  const pomodoroToastTimerRef = useRef<number | null>(null);
  // Branch focus (PO-BF, ADR 0040): session-only view state, never stored.
  const [focusedBranchId, setFocusedBranchId] = useState<number | null>(null);
  const [bfEntryId, setBfEntryId] = useState(active.id);
  if (bfEntryId !== active.id) { setBfEntryId(active.id); setFocusedBranchId(null); }
  const {
    presentation, setPresentation,
    presentIndex, setPresentIndex,
    presentNotesOn, setPresentNotesOn,
    presentChromeVisible, setPresentChromeVisible,
    presentAnimMs, setPresentAnimMs,
    presentationRef, presentResumeRef, presentAnimTokenRef, presentTouchRef, presentRestoreScrollRef,
    pokePresentChrome, goPresentStep, goPresentNextBranch, exitPresentation, handlePresentKey,
  } = usePresentation({
    activeId: active.id,
    zoomLevel,
    view,
    stageRef,
    frameStep: (index) => framePresentationStep(index),
    restoreDeps: { zoomRef, setZoomLevel, setSession, setView, setFocusMode, setRailOverride, setUiOverride, setCurSel },
  });
  // restore scroll sau khi exitPresentation chạy ở effect trong usePresentation (presentRestoreScrollRef chung).
  const [stopState, setStopState] = useState<{ narrow: boolean; stop: "expanded" | "collapsed" }>({
    narrow: false,
    stop: "expanded",
  });
  const sheetStop = stopState.narrow === narrow ? stopState.stop : "expanded";
  const setSheetStop = (stop: "expanded" | "collapsed") => setStopState({ narrow, stop });
  const [dragSheetH, setDragSheetH] = useState<number | null>(null);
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
  const [railExplicitView, setRailExplicitView] = useState<string | null>(null);
  const openRail = () => {
    setStopState({ narrow, stop: "expanded" });
    setRailOpen(true);
    setRailExplicitView(view);
  };
  const closeRail = () => {
    setRailOpen(false);
    setRailExplicitView(null);
    setDragSheetH(null);
  };
  // Audit Outline #6: panel must not auto-overlay the mobile outline when
  // merely carried over from Map; an explicit open made while in Outline
  // (More -> Ngăn chi tiết / node More -> Open side panel) must show there,
  // so the toggle keys off what is shown, not the underlying flag.
  const railShown = railOpen && !(view === "outline" && narrow480 && railExplicitView !== view);
  const toggleRail = () => (railShown ? closeRail() : openRail());
  const gripMovedRef = useRef(false);
  const [ioText, setIoText] = useState("");
  const [shareOver, setShareOver] = useState<{ length: number; overBy: number; max: number } | null>(null);
  const [shareListVersion, setShareListVersion] = useState(0);
  // Sender canvas chip (audit C verify): a read-only link was created on this
  // device for a map with this title. Title-keyed only (share-list has no map
  // id); device-local, never written into map data.
  const hasCreatedShareLink = useMemo(
    () => typeof window !== "undefined" && loadShareList().some((e) => e.title === active.name),
    [shareListVersion, active.name],
  );
  const [ioMsg, setIoMsg] = useState("");
  const [ioErr, setIoErr] = useState(false);
  const cloudHeaderSupported = useSyncExternalStore(subscribeStored, readCloudHeaderSupported, getFalseSnapshot);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const themeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);

  // Audit B-mobile #5: on mobile the dock starts OPEN (the learning user
  // should not have to discover "Show toolbar"); the collapse button still
  // folds it to the pill, and crossing the breakpoint re-opens it.
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const prevNarrowRef = useRef(narrow);
  useEffect(() => {
    if (prevNarrowRef.current === narrow) return;
    prevNarrowRef.current = narrow;
    setDockCollapsed(false);
  }, [narrow]);
  const [dockH, setDockH] = useState(72);
  const dockHRef = useRef(72);
  const [stageScrollTick, setStageScrollTick] = useState(0);
  const [panning, setPanning] = useState(false); // ADR 0104 slice 2: floatbar dims while panning/pinching
  // Floatbar auto-hide (2026-12-12 screenshot): the bar shows only for the
  // topic the user just acted on (node pointer-down / keyboard focus / jump).
  // Tapping empty canvas or opening any other overlay clears the arm; the
  // selection itself is untouched.
  const [fbArmedId, setFbArmedId] = useState<number | null>(null);
  const [rootMargin, setRootMargin] = useState({ l: 0, t: 0, b: 0 });
  const dragRef = useRef<DragState | null>(null);
  const dragAbortRef = useRef<(() => void) | null>(null);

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
  const { lassoRef, lassoRect, cancelLasso, beginLasso, moveLasso, finishLasso } = useLasso();
  const [dockZoomOpen, setDockZoomOpen] = useState(false);
  // Dock/palette zoom keeps the stage centre fixed in world coordinates
  // (shift: zoom around centre, not the top-left scroll origin).
  const zoomKeepingCenter = (next: number) => {
    const stage = stageRef.current;
    const z1 = Math.min(2, Math.max(+next.toFixed(2))); // step floor lives in stepManualZoom; never snap overview zoom up to 0.3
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
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clearing the centreRoot margin on zoom change
    setRootMargin({ l: 0, t: 0, b: 0 });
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
  const lockDownRef = useRef<{ x: number; y: number } | null>(null);
  // ADR 0113: "Thay đổi gần đây" — auto-show once per version/build stamp,
  // reopenable from Settings (the ⋯ → Hiển thị page). Closing saves last-seen.
  const recentChangesVersion = process.env.NEXT_PUBLIC_APP_VERSION ?? "1.4.1";
  const recentChangesBuild = process.env.NEXT_PUBLIC_BUILD_ID ?? "";
  const recentChangesStampNow = recentChangesSeenStamp(recentChangesVersion, recentChangesBuild);
  // A-shared-view audit: a #map= recipient must not get Recent changes/onboarding
  // over the read-only banner; both resume after the copy is saved (or on a plain visit).
  const [shareLinkOpen, setShareLinkOpen] = useState<boolean>(() => typeof window !== "undefined" && window.location.hash.startsWith("#map="));
  const [exportOpen, setExportOpen] = useState(false);
  const [themeModalOpen, setThemeModalOpen] = useState(false);
  // Verify-A residual: a #map= recipient keeps the deferred-dialog deferral for
  // the WHOLE visit — after "Save a copy" the shareSaved toast must not be
  // covered, so Recent changes/onboarding stay closed until a plain visit
  // (no #map=), reusing the existing seen-stamp mechanism untouched.
  const [sharedRecipientVisit] = useState<boolean>(() => typeof window !== "undefined" && window.location.hash.startsWith("#map="));
  const [shareSavedNotice, setShareSavedNotice] = useState(false);
  useEffect(() => { if (!shareSavedNotice) return; const id = setTimeout(() => setShareSavedNotice(false), 6000); return () => clearTimeout(id); }, [shareSavedNotice]);
  // Recent changes auto-shows once per version only after onboarding
  // settles (see effect below); it also opens manually from Settings.
  // The seen-stamp write on close is kept for manual-close bookkeeping.
  const [recentChangesOpen, setRecentChangesOpen] = useState<boolean>(false);
  const closeRecentChanges = useCallback(() => {
    setRecentChangesOpen(false);
    try {
      window.localStorage.setItem(RECENT_CHANGES_SEEN_KEY, serializeRecentChangesSeen(recentChangesStampNow));
    } catch {
      /* private mode: dialog simply reappears next load */
    }
  }, [recentChangesStampNow]);
  // Audit A-1/B-1 (onboarding-2026-12-13): Recent changes must never cover a
  // first-run onboarding card. Defer the once-per-version auto-show until
  // onboarding is done/dismissed (step === "done", incl. Skip-all/absorbed
  // welcome) or the user already has a non-sample map (never onboarded).
  // Shared-link recipients keep the whole-visit deferral (above).
  const onboardingSettled = obState.step === "done" || lib.entries.some((e) => e.id !== "sample" && !e.trashedAt);
  // ADR 0147 (audit A-desktop #1): a first load that mounts welcome/onboarding
  // shows AT MOST that one overlay — the once-per-version Recent-changes
  // auto-show is deferred to the next plain load instead of chaining on
  // right after the user dismisses the first-run card.
  const hadFirstLoadOverlayRef = useRef<boolean | null>(null);
  if (hadFirstLoadOverlayRef.current === null) hadFirstLoadOverlayRef.current = !welcomeSeen || obState.step !== "done";
  const rcAutoTriedRef = useRef(false);
  useEffect(() => {
    // Audit C #1/#9: never auto-cover an open Ngăn chi tiết sheet — defer
    // until it closes (the tried flag stays unset while it is shown).
    if (rcAutoTriedRef.current || sharedRecipientVisit || hadFirstLoadOverlayRef.current || !onboardingSettled || railShown || !welcomeSeen || libOpen || paletteOpen || frOpen || themeModalOpen || exportOpen || presentation) return;
    rcAutoTriedRef.current = true;
    let stored: string | null = null;
    try { stored = parseRecentChangesSeen(window.localStorage.getItem(RECENT_CHANGES_SEEN_KEY)); } catch { stored = null; }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-shot deferred Recent changes after onboarding settles
    if (shouldShowRecentChanges(stored, recentChangesStampNow, true)) setRecentChangesOpen(true);
  }, [onboardingSettled, sharedRecipientVisit, recentChangesStampNow, railShown, welcomeSeen, libOpen, paletteOpen, frOpen, themeModalOpen, exportOpen, presentation]);
  const t = STR[ui];
  const {
    activeHint, dismissHint, endCrosslinkEpisode,
    resetHints, learnHint,
    candidate, modeHintPending, armModeHint, armLevelHint, armLockHintPending, clearLockHintPending, bumpLockSeq, bumpGripSeq,
    noteLockAttempt, resetLockAttempt, lockAttemptedRef,
  } = useHints({
    texts: {
      hintEdit: t.hintEdit, hintLink: t.hintLink, lockHint: t.lockHint, hintChild: t.hintChild,
      hintAutoMode: t.hintAutoMode, hintTopdownMode: t.hintTopdownMode, hintBalancedMode: t.hintBalancedMode,
      hintRadialMode: t.hintRadialMode, hintFreeMode: t.hintFreeMode, hintOutline: t.hintOutline,
      hintLevel: t.hintLevel, hintLongPress: t.hintLongPress, hintDoubleTap: t.hintDoubleTap, hintGrip: t.hintGrip,
    },
    editing, linkFrom, view, mode,
    locked: active.locked === true,
    focusMode,
    showWelcome: !welcomeSeen && view === "map" && !focusMode && !presentation,
    hasRootChildren: childrenOf(map, 1).length > 0,
    activeId: active.id,
    sel,
    onLearnHint: (id) => { if (id === "edit" || id === "child") markWelcome("acted"); },
    onResetHints: () => {
      // "Show hints again" also brings back the first-open welcome line (ADR 0049).
      try { window.localStorage.removeItem(WELCOME_KEY); } catch { /* preference only */ }
      setWelcomeSeen(false);
    },
    onBalancedFit: () => { const stage = stageRef.current; if (stage) applyFitToStage(stage); },
  });
  const {
    sharedMap, sharedCreatedAt, sharedError, sharedExpired,
    shareExpiryDays, setShareExpiryDays, saveSharedCopy,
  } = useSharedMap({
    lib, map, activeUpdatedAt: active.updatedAt,
    setLibEdited, setIoOpen, setIoText, setIoErr, setIoMsg,
    shareSaved: t.shareSaved,
    onCopySaved: () => {
      setShareLinkOpen(false); setShareSavedNotice(true);
      // Verify-A residual: do NOT pop Recent changes over the saved toast in
      // this visit; the unseen stamp re-offers it on the next plain visit.
    },
  });
  // B-mobile audit: a share recipient must not land in editable Outline of their own sample map.
  useEffect(() => { if (sharedMap) setView("map"); }, [sharedMap]);
  const chromeResolution = resolveChromeTheme(theme, activePreset.tone, systemDark);
  // ADR 0106: in preset-driven mode the System label names the real chrome
  // side (from the preset), not the OS side.
  const themeAutoLabel =
    chromeResolution.drivenBy === "preset"
      ? chromeResolution.effective === "dark" ? t.themeAutoPresetDark : t.themeAutoPresetLight
      : systemDark ? t.themeAutoDark : t.themeAutoLight;
  const stylesheetMismatch = presetChromeMismatch(theme, activePreset.tone);
  const themeLabel =
    theme === "auto" ? themeAutoLabel : theme === "light" ? t.themeLight : t.themeDark;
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
  const shapeDefaultLabel = `${t.shapeDefault} (${ui === "vi" ? activePreset.nameVi : activePreset.nameEn})`;
  const markWelcome = (kind: WelcomeSeen) => {
    setWelcomeSeen(true);
    try { window.localStorage.setItem(WELCOME_KEY, serializeWelcomeState(kind, new Date().toISOString())); } catch { /* device preference only */ }
  };
  const toggleCrosslink = () => {
    if (linkFrom !== null) endCrosslinkEpisode(false);
    toggleLink();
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
  const activeHintRefLock = activeHint?.id === "lock";
  const toggleLock = () => {
    const flushed = withActiveState(lib, map, active.updatedAt);
    setLibEdited({
      ...flushed,
      entries: flushed.entries.map((e) => (e.id === active.id ? { ...e, locked: !(e.locked === true) } : e)),
    });
    if (locked) {
      if (activeHintRefLock) learnHint("lock");
      clearLockHintPending();
      resetLockAttempt();
    } else {
      bumpLockSeq();
    }
  };
  const trackLevelChange = (v: number) => {
    if (v !== maxLevel) {
      if (activeHint?.id === "level") learnHint("level");
      setMaxLevel(v);
      armLevelHint();
    }
  };
  const chooseMode = (m: LayoutMode) => {
    if (m !== mode) {
      const flushed = withActiveState(lib, map, active.updatedAt);
      setLibEdited(setLibraryEntryLayout(flushed, active.id, m));
      armModeHint(m);
    }
  };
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
          editingId: editing,
          primaryLang: presentation.lang,
          secondLang: presentation.snapshotState.langs.find((c) => c !== presentation.lang) ?? null,
          showSecondFor: showSecondLine,
          leafPad: activePreset.branchStyle?.leafPad8,
          orbDiameter: activePreset.branchStyle?.orbDiameter,
          orbMaxChars: activePreset.branchStyle?.orbMaxChars,
          subtitleWrap2: activePreset.branchStyle?.subtitleWrap2,
          zoom: zoomLevel,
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
          editingId: editing,
          primaryLang: curLang,
          secondLang: secondLangCode,
          showSecondFor: showSecondLine,
          leafPad: activePreset.branchStyle?.leafPad8,
          orbDiameter: activePreset.branchStyle?.orbDiameter,
          orbMaxChars: activePreset.branchStyle?.orbMaxChars,
          subtitleWrap2: activePreset.branchStyle?.subtitleWrap2,
          zoom: zoomLevel,
        })
      : map);
  const effectiveMode: LayoutMode = presentation ? presentation.mode : mode;
  const sizeOf = (n: Topic) =>
    topicSize(getTopic(displayMap, n.id) ?? n, mode, {
      primaryLang: curLang,
      secondLang: secondLangCode,
      parentIsRoot: getTopic(displayMap, n.parent)?.parent === 0,
      showSecond: showSecondLine(n),
      editing: editing === n.id,
      leafPad: activePreset.branchStyle?.leafPad8,
          orbDiameter: activePreset.branchStyle?.orbDiameter,
          orbMaxChars: activePreset.branchStyle?.orbMaxChars,
          subtitleWrap2: activePreset.branchStyle?.subtitleWrap2,
          zoom: zoomLevel,
      isLeaf: childrenOf(displayMap, n.id).length === 0,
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
    // eslint-disable-next-line react-hooks/set-state-in-effect -- header save indicator mirrors the persist effect below
    setHeaderSaveState("saving");
    try {
      const toSave =
        session.map === active.state ? lib : withActiveState(lib, session.map, Date.now());
      localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
      localStorage.removeItem(STORAGE_KEY_V1);
      setHeaderSaveState("saved");
      setHeaderSavedAt(Date.now());
    } catch {
      setHeaderSaveState("unsaved");
      // Storage full or blocked: the maps live on in memory.
    }
  }, [session, lib, libEdited, active.state]);

  // Offline shell, production builds only (dev keeps HMR uncached).
  // ADR 0120: an installed PWA resumed from recents/home screen runs no
  // navigation, so the in-memory JS would serve the old build forever.
  // Check for a new SW when the page becomes visible/focused (throttled
  // 1/min), skip-wait it, and reload once the new controller takes over --
  // but only when nothing unsaved can be lost (not editing, save finished);
  // otherwise the reload is deferred until that becomes true.
  const pwaPendingReloadRef = useRef(false);
  const pwaReloadedRef = useRef(false);
  const pwaHandledRef = useRef(false);
  const pwaEditingRef = useRef(editing);
  const pwaSaveStateRef = useRef(headerSaveState);
  useEffect(() => {
    pwaEditingRef.current = editing;
    pwaSaveStateRef.current = headerSaveState;
  }, [editing, headerSaveState]);
  const tryPwaReload = useCallback(() => {
    const reloadedAt = Number(sessionStorage.getItem("kwanmind-pwa-reloaded-at") ?? 0);
    if (!shouldReloadOnUpdate({
      editing: pwaEditingRef.current !== null,
      saveState: pwaSaveStateRef.current,
      // Loop guard across the reload itself, time-bounded so a later deploy
      // in the same tab session can still reload.
      alreadyReloaded: pwaReloadedRef.current || Date.now() - reloadedAt < 60_000,
      alreadyHandled: false,
    })) return;
    pwaReloadedRef.current = true;
    pwaPendingReloadRef.current = false;
    try { sessionStorage.setItem("kwanmind-pwa-reloaded-at", String(Date.now())); } catch { /* private mode */ }
    window.location.reload();
  }, []);
  // A deferred reload fires as soon as editing ends and the save finishes.
  useEffect(() => {
    if (pwaPendingReloadRef.current) tryPwaReload();
  }, [editing, headerSaveState, tryPwaReload]);
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    let lastCheck = 0;
    let disposed = false;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const sendRefresh = () => {
      if (shouldSendRefresh(navigator.onLine)) {
        navigator.serviceWorker.controller?.postMessage({ type: "KWANMIND_REFRESH" });
      }
    };
    const checkForUpdate = (registration: ServiceWorkerRegistration) => {
      const now = Date.now();
      if (!shouldCheckForUpdate(now, lastCheck)) return;
      lastCheck = now;
      registration.update().catch(() => undefined);
      sendRefresh();
    };
    navigator.serviceWorker.register(basePathUrl("/sw.js")).then((registration) => {
      if (disposed) return;
      const onUpdateFound = () => {
        const installing = registration.installing;
        installing?.addEventListener("statechange", () => {
          // New SW installed while an old controller serves this page:
          // activate it now; controllerchange below does the reload.
          if (installing.state === "installed" && navigator.serviceWorker.controller) {
            installing.postMessage({ type: "SKIP_WAITING" });
          }
        });
      };
      registration.addEventListener("updatefound", onUpdateFound);
      const hadControllerAtLoad = !!navigator.serviceWorker.controller;
      const onControllerChange = () => {
        // First-ever install: the new SW claims an uncontrolled page. That
        // is not an update -- reloading here would restart the first load.
        if (!hadControllerAtLoad) return;
        if (pwaHandledRef.current) return;
        pwaHandledRef.current = true;
        pwaPendingReloadRef.current = true;
        tryPwaReload();
      };
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
      const onVisible = () => { if (document.visibilityState === "visible") checkForUpdate(registration); };
      const onFocus = () => checkForUpdate(registration);
      document.addEventListener("visibilitychange", onVisible);
      window.addEventListener("focus", onFocus);
      // First check now; refresh the cached shell in the background shortly
      // after load (online only, per shouldSendRefresh).
      checkForUpdate(registration);
      refreshTimer = setTimeout(sendRefresh, 10_000);
      return () => {
        registration.removeEventListener("updatefound", onUpdateFound);
        navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
        document.removeEventListener("visibilitychange", onVisible);
        window.removeEventListener("focus", onFocus);
      };
    }).catch(() => undefined).then((cleanup) => {
      if (disposed && typeof cleanup === "function") cleanup();
    });
    // registration.update() also finds a waiting SW on the next check;
    // additionally skip-wait any already-waiting worker right away.
    navigator.serviceWorker.getRegistration().then((registration) => {
      if (!disposed) registration?.waiting?.postMessage({ type: "SKIP_WAITING" });
    }).catch(() => undefined);
    return () => {
      disposed = true;
      if (refreshTimer) clearTimeout(refreshTimer);
    };
  }, [tryPwaReload]);

  const {
    guideInit, flow, guideOpen, setGuideOpen, guideSeed, openGuideWith,
    flowBusy, guideBtnRef, runFlow, guideReviewLines,
  } = useGuideFlow({
    map,
    curLang,
    locked,
    lockedReviewHint: t.lockedReviewHint,
    reviewRename: t.reviewRename,
    reviewAdd: t.reviewAdd,
    reviewNothing: t.reviewNothing,
    commit,
  });
  const obBusyRef = useRef(false);
  const obStateRef = useRef(obState);
  const runObEvent = useCallback(async (ev: OnboardingEvent) => {
    if (obBusyRef.current) return;
    obBusyRef.current = true;
    try {
      const mod = await import("@/lib/guide/onboarding-machine");
      const next = await mod.runOnboarding(obStateRef.current, ev, {
        applyTheme: (choice) => { setTheme(choice === "system" ? "auto" : choice === "contrast" ? "dark" : choice); },
        applyStylesheet: (id) => { choosePresetWithNormalization(id); },
        openSample: () => undefined,
        startFirstMap: () => { markWelcome("acted"); setGuideOpen(true); },
        openTemplateLibrary: () => { libOpenerRef.current = "burger"; setLibOpen(true); setGuideOpen(false); },
      });
      obStateRef.current = next;
      setObState(next);
      saveOnboarding(next);
    } catch { /* machine load failure leaves state untouched */ }
    finally { obBusyRef.current = false; }
  }, [setTheme, choosePresetWithNormalization, setGuideOpen]);
  const setObCollapsedPersisted = useCallback((v: boolean) => {
    setObCollapsed(v);
    const next = { ...obStateRef.current, collapsed: v };
    obStateRef.current = next; setObState(next); saveOnboarding(next);
  }, []);
  useEffect(() => { obStateRef.current = obState; }, [obState]);

  const pomodoroCommitRef = useRef(commit);
  useEffect(() => {
    pomodoroMapRef.current = map;
    pomodoroSelRef.current = sel;
    pomodoroLangRef.current = curLang;
    pomodoroUiRef.current = ui;
    pomodoroLockedRef.current = locked;
    pomodoroCommitRef.current = commit;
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

  // Topic clipboard (ADR 0052): system clipboard plain JSON + in-tab memory fallback.
  const [topicClipText, setTopicClipText] = useState<string | null>(null);
  const topicClip = topicClipText ? parseTopicClipboard(topicClipText) : null;
  const [clipNotice, setClipNotice] = useState<string | null>(null);
  const [shareFit, setShareFit] = useState<{ scale: number; minX: number; minY: number; w: number; h: number } | null>(null);
  const [sysClipOk, setSysClipOk] = useState(false);
  const probeSystemClip = useCallback(async () => { try { const txt = await navigator.clipboard?.readText(); setSysClipOk(!!(txt && parseTopicClipboard(txt))); } catch { /* permission denied: rely on in-tab memory, no error */ } }, []);
  const { morePage, setMorePage, displayOpen, moreOpen, displayRowRef, backBtnRef, closeMore, backToMore, tbMenuSel, setTbMenuSel, tbMenuOpen, ctxMenu, setCtxMenu, ctxMenuOpen, closeCtxMenu, openCtxMenu, emptyCtxMenu, setEmptyCtxMenu, emptyCtxOpen, closeEmptyCtxMenu, openEmptyCtxMenu, emptyLongPressRef, cancelEmptyLongPress, nodeLongPressRef, ctxRef, iconPopSel, setIconPopSel, iconPopOpen, shapePopSel, setShapePopSel, shapePopOpen } = useMenus({ sel, multi, editing, presentation, learnHint, probeSystemClip, pick, setSession, canvasRef, zoomRef, panRef });
  const lastNodeTapRef = useRef<{ id: number; t: number; x: number; y: number } | null>(null);
  // Touch/QA A7: a long-press that already opened the node menu leaves its
  // drag-start here, so a continued slide closes the menu and restarts the
  // node drag instead of dying on the aborted first drag.
  const lpDragRef = useRef<{ pointerId: number; nodeId: number; x: number; y: number } | null>(null);
  const canPasteAny = !!topicClip || sysClipOk;
  useEffect(() => { const onFocus = () => void probeSystemClip(); window.addEventListener("focus", onFocus); document.addEventListener("visibilitychange", onFocus); return () => { window.removeEventListener("focus", onFocus); document.removeEventListener("visibilitychange", onFocus); }; }, [probeSystemClip]);
  useEffect(() => { if (!clipNotice) return; const id = setTimeout(() => setClipNotice(null), 4000); return () => clearTimeout(id); }, [clipNotice]);
  const copyTopics = (ids: number[]) => {
    const text = serializeTopicBranch(map, ids.length ? ids : multi);
    if (!text) return;
    setTopicClipText(text);
    try { void navigator.clipboard?.writeText(text).catch(() => {}); } catch { /* in-tab copy still works */ }
  };
  const { handleTopicClipKey } = useTopicClipboard({ map, multi, sel, locked, topicClip, setTopicClipText, setClipNotice, mediaNotCopied: t.mediaNotCopied, pastePayloadAt, probeSystemClip });

  // --- Library (Thư viện): switch, create, rename, delete maps ---

  const newMapId = () =>
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
    globalThis.crypto?.randomUUID?.() ?? `map-${Date.now()}`;

  const switchToMap = (id: string) => {
    closeRail(); // ADR 0146: picking a Bản đồ in Thư viện/search opens the map only, never the detail sheet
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
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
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
    try { window.localStorage.removeItem(`kwanmind.history.v1:${id}`); } catch { /* ignore */ }
    forgetCloudRecords([id]);
    if (trashToast?.id === id) setTrashToast(null);
  };

  const purgeAllTrashForever = () => {
    const flushed = withActiveState(lib, map, active.updatedAt);
    const { lib: next, purgedIds } = purgeAllTrash(flushed);
    if (!purgedIds.length) return;
    setLibEdited(next);
    for (const pid of purgedIds) {
      try { window.localStorage.removeItem(`kwanmind.history.v1:${pid}`); } catch { /* ignore */ }
    }
    forgetCloudRecords(purgedIds);
    if (trashToast && purgedIds.includes(trashToast.id)) setTrashToast(null);
  };

  const { deleteMap } = useDeleteMap({
    lib, map, activeId: active.id, activeUpdatedAt: active.updatedAt,
    locale: ui === "vi" ? "vi-VN" : "en-US",
    deleteMapConfirm: t.deleteMapConfirm,
    makeBlank: (now) => ({ id: newMapId(), name: ui === "vi" ? "Bản đồ mới" : "New map", updatedAt: now, state: blankState(curLang), folderId: null }),
    setLibEdited, setTrashToast, trashToastTimerRef,
  });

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
      const need = rect.bottom - bottomLimit;
      stage.scrollTop += need;
      const after = nodeEl.getBoundingClientRect();
      if (after.bottom > bottomLimit) {
        stage.style.paddingBottom = `${Math.ceil(after.bottom - bottomLimit + 24)}px`;
        stage.scrollTop += after.bottom - bottomLimit;
      }
    } else if (rect.top < stageRect.top + 8) {
      stage.scrollTop -= stageRect.top + 8 - rect.top;
    }
    // ADR 0146: at high zoom centre the editing node in the stage so the
    // counter-scaled editor box lies fully on-screen (clamped by scroll bounds).
    // Gated >100%: at <=100% the keyboard-visibility scroll above owns position (PO-MB4).
    if (zoomLevel > 1) {
      const c = nodeEl.getBoundingClientRect();
      const dyC = (stageRect.y + stageRect.height / 2) - (c.y + c.height / 2);
      const dxC = (stageRect.x + stageRect.width / 2) - (c.x + c.width / 2);
      if (Math.abs(dyC) > 4) stage.scrollTop -= dyC;
      const c2 = nodeEl.getBoundingClientRect();
      const dxC2 = (stageRect.x + stageRect.width / 2) - (c2.x + c2.width / 2);
      if (Math.abs(dxC2) > 4) stage.scrollLeft -= dxC2;
    }
    // editText included: the auto-growing textarea can push the node's
    // bottom back under the keyboard as the person types.
  }, [editing, kbInset, vvBottom, editText, zoomLevel]);
  useEffect(() => {
    if (editing !== null) return;
    const stage = stageRef.current;
    if (stage) stage.style.paddingBottom = "";
  }, [editing]);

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
      if (((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === "c" || e.key.toLowerCase() === "v") && view === "map" && !presentation) && handleTopicClipKey(e)) return;
      if (e.key === "Escape" && recentChangesOpen) {
        closeRecentChanges();
        return;
      }
      if (e.key === "Escape" && lassoRef.current?.active) {
        cancelLasso();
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
        beginEditSelected();
      } else if (
        view === "map" &&
        !paletteOpen && !frOpen && !libOpen && !displayOpen &&
        !moreOpen && !tbMenuOpen && !iconPopOpen &&         !guideOpen && !cloudConfirm && !ctxMenu && !emptyCtxMenu && !railOpen &&
        (e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "ArrowDown") &&
        !e.metaKey && !e.ctrlKey && !e.altKey
      ) {
        // QA A5/A8: arrows work whenever focus is not in a text field (the
        // guard above already returned for inputs/editing) — not only when
        // focus sits inside the stage. Up/Down move in visible reading
        // order; Right on a collapsed node expands it, Left on an expanded
        // branch collapses it, otherwise Right/Left step child/parent.
        // DOM focus follows the selection so the next key stays inStage.
        e.preventDefault();
        const navKey = e.key as "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown";
        const selNode = getTopic(map, sel);
        const focusNodeEl = (id: number) => requestAnimationFrame(() => {
          document.querySelector<HTMLElement>(`[data-node-id="${id}"]`)?.focus({ preventScroll: true });
        });
        if (navKey === "ArrowRight" && selNode?.collapsed && childrenOf(map, sel).length > 0) {
          commit(setCollapsed(map, sel, false));
          focusNodeEl(sel);
        } else if (navKey === "ArrowLeft" && selNode && !selNode.collapsed && childrenOf(map, sel).length > 0) {
          commit(setCollapsed(map, sel, true));
          focusNodeEl(sel);
        } else {
          const targetId = visibleNavTarget(displayMap, sel, navKey, maxLevel);
          setFbArmedId(targetId);
          pick(targetId);
          focusNodeEl(targetId);
        }
      } else if (e.key === "Tab" && view === "map" && !railOpen && !paletteOpen && !frOpen && !libOpen && !displayOpen && !moreOpen && !tbMenuOpen && !iconPopOpen && !guideOpen && !cloudConfirm && !ctxMenu && !emptyCtxMenu) {
        // QA A8: Tab = add child (existing convention, also shown in the
        // command palette). preventDefault keeps Tab out of any hidden
        // new-topic field; Tab inside a real text field never reaches here.
        e.preventDefault();
        addChildAndEdit(sel);
      } else if (e.key === "Enter" && sel !== 1) {
        e.preventDefault();
        addSiblingAndEdit(sel);
      } else if ((e.key === "Delete" || e.key === "Backspace") && inStage) {
        e.preventDefault();
        requestDeleteSelected();
      } else if (e.key.toLowerCase() === "l" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        toggleCrosslink();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
    // Handlers close over the current map/selection by design.
  }, [editing, sel, view, curLang, libOpen, displayOpen, focusMode, moreOpen, railOpen, iconPopOpen, paletteOpen, frOpen, tbMenuOpen, ctxMenu, emptyCtxMenu, cloudConfirm, guideOpen, locked, presentation, presentIndex, ioOpen, focusedBranchId, layoutOpen, recentChangesOpen, closeRecentChanges]);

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
  // ADR 0150: pure chrome plan (mode x form factor); full plan joins crumbs below.
  const chrome = chromePlan({ easyRead, viewportWidth: typeof window !== "undefined" ? window.innerWidth : 1024 });
  const minimapShow = view === "map" && !railOpen && shouldShowMinimap({
    treeBounds, stageW: stageView.w, stageH: stageView.h,
    viewportWidth: typeof window !== "undefined" ? window.innerWidth : 1024,
    zoom: zoomLevel, presenting: !!presentation, editing: editing !== null,
    forceVisible: chrome.header.minimapForceVisible,
  });
  const minimap = (() => {
    if (!minimapShow || !treeBounds) return null;
    const z = zoomLevel;
    const mgn = { x: Math.max(0, (stageView.w - canvasW * z) / 2), y: Math.max(0, (stageView.h - canvasH * z) / 2) };
    const viewportMap = {
      x: (stageView.x - mgn.x) / z, y: (stageView.y - mgn.y) / z,
      width: stageView.w / z, height: stageView.h / z,
    };
    const mmMax0 = minimapMaxForViewport(typeof window !== "undefined" ? window.innerWidth : 1024);
    // Grill2: minimap shrinks on short stages so its exclusion rect stays small.
    const mmMax = { maxW: mmMax0.maxW, maxH: Math.min(mmMax0.maxH, Math.max(48, Math.round(stageView.h * 0.35))) };
    const model = minimapModel(
      visible.map((n, i) => ({ id: n.id, ...sizedVisible[i], color: normalizeTopicColor(n.color), role: branchRoles.get(n.id) ?? "in" })),
      treeBounds, viewportMap, mmMax.maxW, mmMax.maxH,
    );
    // ADR 0139/E3: account for card chrome (padding+border = 10px) and the
    // hint line (max-width 180px, hidden <=560px) so the rendered right edge
    // lands 16px inside the visible stage even when the hint drives the width.
    const cardW = Math.max(model.width, !minimapHintSeen && mmMax.maxW > 96 ? 180 : 0) + 26;
    // ADR 0141: keep a 16px right gap to the stage/viewport edge (was flush 0px).
    // Grill2: the card lives inside .km-canvas (scaled-px space, offset by
    // the flex-centre margin mgn), so subtract mgn from the viewport anchor
    // — otherwise the card drifts right/down by the margin and can slide
    // off-corner or over nodes. `rect` is the screen-space exclusion zone.
    const visLeft = Math.max(stageView.x, stageView.x + stageView.w - cardW - 16);
    const visTop = stageView.y + 8;
    const hintH = !minimapHintSeen && mmMax.maxW > 96 ? 44 : 12;
    return {
      model, w: cardW,
      left: visLeft - mgn.x, top: visTop - mgn.y, mgn,
      rect: { x: visLeft - stageView.x, y: 8, width: cardW, height: model.height + hintH },
    };
  })();
  // ADR 0104 slice 6 (§8): edge cards for the SELECTED topic only, gated on an
  // explicit pick (fbArmedId — no pick yet, no cards, §8.1/Q7). Pan keeps zoom
  // and selection; one step = half the stage axis (edgePanStep).
  const edgeViewportMap: EdgeRect | null = stageView.w > 0 && stageView.h > 0 ? (() => {
    const z = zoomLevel;
    const mgn = { x: Math.max(0, (stageView.w - canvasW * z) / 2), y: Math.max(0, (stageView.h - canvasH * z) / 2) };
    return { x: (stageView.x - mgn.x) / z, y: (stageView.y - mgn.y) / z, width: stageView.w / z, height: stageView.h / z };
  })() : null;
  const rectById = new Map<number, EdgeRect>(visible.map((n, i) => [n.id, sizedVisible[i]]));
  const selRectNow = rectById.get(sel);
  const selInViewport = !edgeViewportMap || !selRectNow || rectIntersects(selRectNow, edgeViewportMap);
  const edgeCards: EdgeCard[] = (() => {
    if (view !== "map" || presentation || focusMode || editing !== null || !edgeViewportMap || fbArmedId !== sel) return [];
    const targets: { id: number; rect: EdgeRect | undefined; kind: "parent" | "child" | "other" }[] = [];
    const selNow = getTopic(map, sel);
    if (selNow && selNow.parent !== 0) targets.push({ id: selNow.parent, rect: rectById.get(selNow.parent), kind: "parent" });
    if (selNow && selNow.id !== 1 && selNow.parent !== 1) targets.push({ id: 1, rect: rectById.get(1), kind: "parent" });
    for (const c of selNow ? childrenOf(map, selNow.id) : []) targets.push({ id: c.id, rect: rectById.get(c.id), kind: "child" });
    return computeEdgeCards(targets, edgeViewportMap);
  })();
  const panEdgeCard = (card: EdgeCard) => {
    const stage = stageRef.current;
    if (!stage) return;
    const step = edgePanStep(stage.clientWidth, stage.clientHeight, card.edge);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    stage.scrollBy({
      left: card.edge === "right" ? step : card.edge === "left" ? -step : 0,
      top: card.edge === "bottom" ? step : card.edge === "top" ? -step : 0,
      behavior: reduced ? "auto" : "smooth",
    });
  };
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
    // Audit A-desktop #2: the persistent Bản mẫu chip sits above the dock at
    // the bottom-left (globals.css: bottom space-xl*7), so a fit that only
    // clears the dock still slides the lowest Nhánh under that chip on first
    // load. While the Bản mẫu is open, reserve the chip's band (measured from
    // the DOM, so it tracks the token-driven CSS) in the bottom inset; the
    // matching canvasBottomPad room above keeps the fit scroll unclamped.
    // Measure the dock live: dockHRef still holds its 72px default until the
    // ResizeObserver fires, and a first-load fit against that stale value
    // under-reserves the bottom inset (the removed sample chip's band used
    // to mask this by dominating the inset).
    const liveDockH = stage.ownerDocument.querySelector(".km-dockw")?.getBoundingClientRect().height;
    // +32: when the scaled canvas is shorter than the stage, flex centring
    // adds a marginFor() y-shift the clamped scroll cannot cancel; reserving
    // one top-inset of extra bottom room keeps the fitted tree inside the
    // safe area instead of spilling ~half that shift under the dock.
    const bottomInset = (liveDockH && liveDockH > 0 ? liveDockH : dockHRef.current) + 16 + 32;
    const fit = fitView(treeBounds, { width: stage.clientWidth, height: stage.clientHeight }, { left: FIT_INSETS.left, top: FIT_INSETS.top, right: FIT_INSETS.right, bottom: bottomInset });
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
    const liveDockH2 = stage.ownerDocument.querySelector(".km-dockw")?.getBoundingClientRect().height;
    const fit = fitView(bounds, { width: stage.clientWidth, height: stage.clientHeight }, { left: FIT_INSETS.left, top: FIT_INSETS.top, right: FIT_INSETS.right, bottom: (liveDockH2 && liveDockH2 > 0 ? liveDockH2 : dockHRef.current) + 16 });
    const zoom = Math.min(1, Math.max(fit.zoom));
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

  // ADR 0076: toggling the Thư viện sidebar on wide screens changes the stage
  // width (push layout), so a view still sitting at the last Fit zoom re-fits
  // with the 24px FIT_INSETS. A manually zoomed/panned view is left alone, and
  // plain viewport resizes keep the PO-CV4 centre-preserve behaviour above.
  // Audit A#4 (minimal scope): opening/closing Thư viện must not change zoom.
  // The ADR 0076 auto-refit on libOpen toggle is removed; the wide sidebar still
  // pushes the canvas via CSS. Full modeless conversion remains out of scope.

  // Audit C-detail #1 (Cao): opening the Ngăn chi tiết docks a right column
  // (grid) and shrinks the stage, but the camera kept the full-stage fit, so
  // the Chủ đề gốc slid off-screen left. On wide screens, re-fit the whole
  // visible tree into the remaining area whenever the panel opens; the rAF
  // lets the grid commit first so stage.clientWidth is the remaining width.
  const prevRailOpenRef = useRef(railOpen);
  useEffect(() => {
    const was = prevRailOpenRef.current;
    prevRailOpenRef.current = railOpen;
    if (was === railOpen || !railOpen || typeof window === "undefined" || !window.matchMedia("(min-width: 901px)").matches) return;
    if (view !== "map" || presentation) return;
    const raf = window.requestAnimationFrame(() => {
      const stage = stageRef.current;
      if (stage) applyFitToStage(stage);
    });
    return () => window.cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [railOpen]);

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
    // ADR 0141: reserve the present bar's occupied bottom strip (its top edge
    // to the viewport bottom) so framed step nodes never sit under the bar.
    const barEl = typeof document !== "undefined" ? document.querySelector(".km-present-bar") : null;
    const barStrip = barEl ? Math.max(0, stage.getBoundingClientRect().bottom - barEl.getBoundingClientRect().top) + 28 : 0;
    const insets = {
      left: FIT_INSETS.left + 48,
      top: FIT_INSETS.top + 48,
      right: FIT_INSETS.right + 48,
      bottom: FIT_INSETS.bottom + 48 + barStrip,
    };
    const fit = fitView(bounds, { width: stage.clientWidth, height: stage.clientHeight }, insets);
    const zoom = Math.min(2, Math.max(fit.zoom)); // ADR 0071: fit floor, not manual 0.3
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
    const zoom = Math.min(2, Math.max(fit.zoom));
    const m = marginFor(stage.clientWidth, stage.clientHeight);
    animatePresentationTo(zoom, m.x + (bounds.x + bounds.width / 2) * zoom - fit.centerX, m.y + (bounds.y + bounds.height / 2) * zoom - fit.centerY);
  };

  // ADR 0071: activating branch focus also moves the camera to frame the branch.
  useEffect(() => {
    if (focusedBranchId !== null && !presentation) frameBranch(focusedBranchId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusedBranchId]);

  const enterPresentation = (scope?: { rootId: number | null; kind: PresentationSession["scopeKind"] }, sourceState?: MapState) => {
    if (presentationRef.current) return;
    const scopeRootId = scope?.rootId ?? null;
    const scopeKind = scope?.kind ?? "whole";
    const stage = stageRef.current;
    // ADR 0122: a shared map presents from the decoded payload itself, never
    // from the recipient's own active map.
    const src = sourceState ?? map;
    const collapsedAtEntry = src.nodes.filter((n) => n.collapsed).map((n) => n.id);
    const sess: PresentationSession = {
      snapshotState: cloneState(src),
      maxLevel,
      collapsedAtEntry,
      lang: sourceState ? (src.langs[0] ?? curLang) : curLang,
      steps: buildPresentationSteps(src, maxLevel, new Set(collapsedAtEntry), scopeRootId),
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

  // ADR 0122: a valid #map= recipient lands in Present mode (once per page
  // load); exiting returns to the read-only shared view + save-copy banner.
  const sharedPresentEnteredRef = useRef(false);
  useEffect(() => {
    if (!shouldAutoPresentSharedMap({ sharedMap, entered: sharedPresentEnteredRef.current, sharedError, sharedExpired })) return;
    sharedPresentEnteredRef.current = true;
    enterPresentation(undefined, sharedMap ?? undefined);
    // enterPresentation is rebuilt every render; the guards make this once-only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sharedMap, sharedError, sharedExpired]);

  // Verify-A residual: leaving Present on a shared map must land on a fitted
  // canvas, not the pre-Present clipped scroll (48% cut). Scroll the shared
  // canvas so the root node sits in view (existing fit-scroll pattern).
  const wasPresentingRef = useRef(false);
  // Shared canvas fit: scale the whole shared tree into the canvas viewport
  // on desktop AND mobile widths, on landing after leaving Present and on
  // resize — never just scroll to the root, which left it clipped.
  useEffect(() => {
    const was = wasPresentingRef.current;
    wasPresentingRef.current = !!presentation;
    if (presentation || !sharedMap) return;
    if (was) setView("map");
    const fit = () => {
      const canvas = document.querySelector<HTMLElement>(".km-share-canvas");
      if (!canvas || !sharedMap.nodes.length || canvas.clientWidth === 0) return;
      const minX = Math.min(...sharedMap.nodes.map((n) => n.x));
      const minY = Math.min(...sharedMap.nodes.map((n) => n.y));
      const w = Math.max(...sharedMap.nodes.map((n) => n.x + 220)) - minX;
      const h = Math.max(...sharedMap.nodes.map((n) => n.y + 80)) - minY;
      const scale = Math.min(1, (canvas.clientWidth - 32) / w, (canvas.clientHeight - 32) / h);
      setShareFit({ scale: Math.max(scale, 0.05), minX, minY, w, h });
      canvas.scrollLeft = 0; canvas.scrollTop = 0;
    };
    const raf = requestAnimationFrame(() => requestAnimationFrame(fit));
    window.addEventListener("resize", fit);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", fit); };
  }, [presentation, sharedMap]);

  const fitDoneRef = useRef(false);
  // Default view is always Bản đồ (map) at every screen size; Dàn ý opens
  // only when the person picks it. A narrow first load of a large tree
  // auto-Fits (below) instead of switching views.
  const stageCallbackRef = (el: HTMLDivElement | null) => {
    stageRef.current = el;
    if (el && !fitDoneRef.current) {
      fitDoneRef.current = true;
      if (firstNarrowRef.current) {
        // Audit B-mobile #3: at <=640px a tree wider than the viewport would
        // be clipped by the root anchor; auto-Fit once on first open instead.
        if (el.clientWidth <= 640 && treeBounds && treeBounds.width > el.clientWidth) {
          applyFitToStage(el);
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

  // (removed: outline-first pending effect — the app never auto-opens Dàn ý)

  const fitZoom = () => {
    const stage = stageRef.current;
    if (stage) applyFitToStage(stage);
  };
  // ADR 0050: WebMCP tools read live state via refs (never a frozen closure).
  // ADR 0050 §6 lát D (v2): configure_study_session writes only the real
  // per-package storage keys, then routes feature toggles through the same
  // enabled-features state the ⋯ menu uses (its effect persists + loads).
  const applyStudyConfigLive = (input: unknown) => {
    let featuresEnabled: Record<string, boolean> = {};
    let pomodoro = parseStoredPomodoro(null);
    let dueRemindersEnabled = false;
    try {
      const p = JSON.parse(window.localStorage.getItem(FEATURES_ENABLED_KEY) ?? "{}") as Record<string, unknown>;
      featuresEnabled = Object.fromEntries(Object.entries(p).filter(([, v]) => v === true).map(([k]) => [k, true]));
    } catch { /* corrupt → defaults, same as useFeaturePanels */ }
    try { pomodoro = parseStoredPomodoro(JSON.parse(window.localStorage.getItem("kwanmind.pomodoro.v1") ?? "null")); } catch { /* defaults */ }
    try { dueRemindersEnabled = (JSON.parse(window.localStorage.getItem("kwanmind.duereminders.v1") ?? "null") as { enabled?: unknown } | null)?.enabled === true; } catch { /* default off */ }
    const r = applyStudyConfig({ featuresEnabled, pomodoro, dueRemindersEnabled }, input, { pomodoroLoaded: loadedFeatures.has("pomodoro") });
    if (!r.ok) return r;
    try { window.localStorage.setItem("kwanmind.pomodoro.v1", JSON.stringify(r.snapshot.pomodoro)); } catch { /* preference only */ }
    try { window.localStorage.setItem("kwanmind.duereminders.v1", JSON.stringify({ enabled: r.snapshot.dueRemindersEnabled })); } catch { /* preference only */ }
    setEnabledFeatures(new Set(Object.keys(r.snapshot.featuresEnabled)));
    return r;
  };
  const webmcpLiveRef = useRef({ map, sel, view, maxLevel, curLang, locked, presentation: null as unknown, focusedBranchId, enterPresentation, exitPresentation, fitZoom, pick, setView, trackLevelChange, commit, undo, applyStudyConfigLive });
  useEffect(() => { webmcpLiveRef.current = { map, sel, view, maxLevel, curLang, locked, presentation, focusedBranchId, enterPresentation, exitPresentation, fitZoom, pick, setView, trackLevelChange, commit, undo, applyStudyConfigLive }; });
  useEffect(() => {
    if (!webmcpEnabled) return;
    const api = detectModelContext();
    if (!api) return;
    const ctl = new AbortController();
    const live = () => webmcpLiveRef.current;
    const reg = (tool: Parameters<typeof api.registerTool>[0]) => { try { void Promise.resolve(api.registerTool(tool, { signal: ctl.signal })).catch(() => undefined); } catch { /* Permissions-Policy/absent — silent (ADR 0050 §3) */ } };
    reg({ name: "get_mindmap_context", description: "Read the open Bản đồ tree (ids are numbers, root id 1). In Present view returns the presentation snapshot. Read-only; changes nothing.", inputSchema: WEBMCP_TOOL_SCHEMAS.get_mindmap_context, execute: (input?: unknown) => {
      const L = live(); const ctx = buildMindmapContext(L.map, (input ?? {}) as never);
      if (!ctx.ok) return { ok: false, error: ctx.error };
      return { ok: true, tree: ctx.tree, truncated: ctx.truncated, totalTopics: ctx.totalTopics, selectedTopicId: L.sel, view: L.presentation ? "present" : L.view, shownDepth: L.maxLevel, lang: L.curLang, focusedBranchId: L.focusedBranchId };
    }});
    reg({ name: "focus_and_view_map", description: "View-only: change viewMode/maxLevel/selection/fit. Never commits, never undoes. present enters the existing presentation.", inputSchema: WEBMCP_TOOL_SCHEMAS.focus_and_view_map, execute: (input?: unknown) => {
      const L = live(); const a = (input ?? {}) as { viewMode?: string; shownDepth?: number; focusTopicId?: number; fitToScreen?: boolean };
      if (a.shownDepth !== undefined && (!Number.isInteger(a.shownDepth) || a.shownDepth < 1 || a.shownDepth > 3)) return { ok: false, error: "shownDepth must be 1-3" };
      if (a.focusTopicId !== undefined && !getTopic(L.map, a.focusTopicId)) return { ok: false, error: `focusTopicId ${a.focusTopicId} does not exist` };
      if (a.viewMode !== undefined && !["map", "outline", "present"].includes(a.viewMode)) return { ok: false, error: "viewMode must be map|outline|present" };
      if (a.shownDepth !== undefined) L.trackLevelChange(a.shownDepth);
      if (a.focusTopicId !== undefined) L.pick(a.focusTopicId);
      if (a.viewMode === "present") { if (!L.presentation) L.enterPresentation(); }
      else if (a.viewMode) { if (L.presentation) L.exitPresentation(); L.setView(a.viewMode as never); }
      if (a.fitToScreen && (a.viewMode ?? L.view) === "map" && !L.presentation) L.fitZoom();
      return { ok: true, view: a.viewMode === "present" || L.presentation ? "present" : (a.viewMode ?? L.view), shownDepth: a.shownDepth ?? L.maxLevel, selectedTopicId: a.focusTopicId ?? L.sel };
    }});
    reg({ name: "upsert_topics", description: "Add/edit topics in ONE commit = one Undo. items<=20. dueDate only on a Việc (checkbox topic); text/definition are LangMaps.", inputSchema: WEBMCP_TOOL_SCHEMAS.upsert_topics, execute: (input?: unknown) => {
      const L = live();
      if (L.presentation) return { ok: false, error: "đang trình chiếu — hãy thoát trước khi sửa (presenting — exit before editing)" };
      if (L.locked) return { ok: false, error: "Bản đồ đang khóa (map is locked)" };
      const r = applyUpsertTopics(L.map, input);
      if (!r.ok) return { ok: false, errors: r.errors, error: r.errors[0]?.error };
      L.commit(r.state);
      if (webmcpToastTimer.current) clearTimeout(webmcpToastTimer.current);
      setWebmcpToast(r.affectedTopicIds.length);
      webmcpToastTimer.current = setTimeout(() => setWebmcpToast(null), 8000);
      return { ok: true, affectedTopicIds: r.affectedTopicIds, totalTopics: r.state.nodes.length };
    }});
    // ADR 0050 §4/§6 lát C (v2): restructure is destructive (merge deletes nodes),
    // so it NEVER runs straight — the person confirms the summary first (the
    // app's existing confirm mechanism, window.confirm, same as delete/share).
    // Pure logic validates/builds the next state; only after confirm is there
    // exactly one commit() = one Undo.
    reg({ name: "restructure_branches", description: "Restructure the open Bản đồ: move a topic under a new parent, merge topics into a surviving target (sources removed, their children move to the target), or split a topic by moving groups of its direct children into new sibling topics. DESTRUCTIVE: the person must confirm a summary card before anything is committed; declining commits nothing. One accepted call = one commit = one Undo. operations<=20. Root (id 1) can never be moved/merged/split. Fake ids are rejected per operation with nothing applied.", inputSchema: WEBMCP_RESTRUCTURE_SCHEMA, execute: (input?: unknown) => {
      const L = live();
      if (L.presentation) return { ok: false, error: "đang trình chiếu — hãy thoát trước khi sửa (presenting — exit before editing)" };
      if (L.locked) return { ok: false, error: "Bản đồ đang khóa (map is locked)" };
      const r = applyRestructureBranches(L.map, input);
      if (!r.ok) return { ok: false, errors: r.errors, error: r.errors[0]?.error };
      const confirmed = window.confirm(`${t.webmcpRestructureConfirm}\n\n${r.summary}`);
      if (!confirmed) return { ok: false, cancelled: true, error: "cancelled by the user in the confirm dialog — nothing was changed" };
      L.commit(r.state);
      if (webmcpToastTimer.current) clearTimeout(webmcpToastTimer.current);
      setWebmcpToast(r.affectedTopicIds.length);
      webmcpToastTimer.current = setTimeout(() => setWebmcpToast(null), 8000);
      return { ok: true, affectedTopicIds: r.affectedTopicIds, removedTopicIds: r.removedTopicIds, createdTopicIds: r.createdTopicIds, totalTopics: r.state.nodes.length };
    }});
    // ADR 0050 §6 lát D (v2): sync applies caller-supplied translations to
    // existing topics in ONE commit = one Undo (never translates, never creates).
    reg({ name: "sync_bilingual_topics", description: "Apply translations YOU supply (text/definition LangMaps, or titleVi/titleEn/definitionVi/definitionEn) to EXISTING topics only. Never translates by itself and never creates topics. One call = one commit = one Undo; any invalid item rejects the whole call. items<=20, text<=140 chars/language, definition<=2000.", inputSchema: WEBMCP_SYNC_SCHEMA, execute: (input?: unknown) => {
      const L = live();
      if (L.presentation) return { ok: false, error: "đang trình chiếu — hãy thoát trước khi sửa (presenting — exit before editing)" };
      if (L.locked) return { ok: false, error: "Bản đồ đang khóa (map is locked)" };
      const r = applySyncBilingualTopics(L.map, input);
      if (!r.ok) return { ok: false, errors: r.errors, error: r.errors[0]?.error };
      L.commit(r.state);
      if (webmcpToastTimer.current) clearTimeout(webmcpToastTimer.current);
      setWebmcpToast(r.affectedTopicIds.length);
      webmcpToastTimer.current = setTimeout(() => setWebmcpToast(null), 8000);
      return { ok: true, affectedTopicIds: r.affectedTopicIds, totalTopics: r.state.nodes.length };
    }});
    // ADR 0050 §6 lát D (v2): configure only real study settings — pomodoro
    // workMin 10-50/breakMin 1-15/sound/vibrate, package toggles, due reminders.
    // Writes the same storage keys the UI uses; no commit, no Undo (not map content).
    reg({ name: "configure_study_session", description: "Configure study settings that really exist: pomodoroEnabled/ttsEnabled/dueRemindersEnabled package toggles and pomodoro settings {workMin 10-50, breakMin 1-15, sound, vibrate}. Out-of-range values are rejected, never clamped; pomodoro settings are rejected while the pomodoro package is loaded/open. Does not change map content.", inputSchema: WEBMCP_STUDY_SCHEMA, execute: (input?: unknown) => {
      const r = live().applyStudyConfigLive(input);
      if (!r.ok) return { ok: false, error: r.error };
      return { ok: true, changed: r.changed, pomodoroSettings: r.snapshot.pomodoro.settings, featuresEnabled: Object.keys(r.snapshot.featuresEnabled), dueRemindersEnabled: r.snapshot.dueRemindersEnabled };
    }});
    return () => ctl.abort();
  }, [webmcpEnabled, t.webmcpRestructureConfirm]);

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
      setRootMargin({ l: Math.max(0, needL), t: Math.max(0, needT), b: 0 });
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
      if (h > 0) {
        const prev = dockHRef.current;
        dockHRef.current = h;
        setDockH((p) => (Math.abs(p - h) > 0.5 ? h : p));
        // A first-load fit measured before this observer fired used a stale
        // dock height; re-fit once the real height lands, while the view is
        // still sitting exactly at the fit zoom (user zoom/pan untouched).
        if (Math.abs(h - prev) > 0.5 && lastFitZoomRef.current !== null && Math.abs(zoomRef.current - lastFitZoomRef.current) < 1e-9 && stageRef.current) {
          applyFitToStage(stageRef.current);
        }
      }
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
    setFbArmedId(node.id); // floatbar auto-hide: acting on this node arms its bar
    if ((e.target as HTMLElement).closest("input, textarea, button")) return;
    if (editing === node.id) return;
    if (e.pointerType !== "mouse" && focusedBranchId === null) {
      if (nodeLongPressRef.current) clearTimeout(nodeLongPressRef.current.timer);
      const lp = { id: e.pointerId, nodeId: node.id, x: e.clientX, y: e.clientY, el: e.currentTarget as HTMLElement, timer: undefined as unknown as ReturnType<typeof setTimeout> };
      lp.el.classList.add("km-lp-pending");
      lp.timer = setTimeout(() => {
        lpDragRef.current = { pointerId: e.pointerId, nodeId: node.id, x: lp.x, y: lp.y };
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
        pointerSelect(node.id, "toggle");
      } else if (e.shiftKey) {
        pointerSelect(node.id, "branch");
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
      clearLink();
      return;
    }

    // Branch focus (PO-BF): clicking a dimmed outside node moves focus to
    // that branch instead of selecting/editing it.
    if (focusedBranchId !== null && branchFocusRoles(map, focusedBranchId).get(node.id) === "out") {
      setFocusedBranchId(node.id);
      pick(node.id);
      return;
    }
    // Touch double-tap edits: second tap on same node within 800ms opens
    // the editor synchronously (before the normal pick path); first tap only
    // selects/drag-arms. No distance check: the handler firing on that
    // node element is itself the position proof.
    if (e.pointerType !== "mouse" && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      const nowD = e.timeStamp;
      const prevD = lastNodeTapRef.current;
      if (prevD && prevD.id === node.id && nowD - prevD.t < 800) {
        lastNodeTapRef.current = null;
        if (nodeLongPressRef.current) { clearTimeout(nodeLongPressRef.current.timer); nodeLongPressRef.current.el.classList.remove("km-lp-pending"); nodeLongPressRef.current = null; }
        // Open SYNCHRONOUSLY on the second tap's pointerdown (tapfix
        // 2026-12-16): the old 80ms defer let the synthesized click/blur
        // land on the fresh editor and close it. Suppress that click via
        // suppressUntilRef and let NodeEditField's mount-blur guard absorb
        // any early blur.
        // eslint-disable-next-line react-hooks/purity -- event timestamp, not render
        suppressUntilRef.current = performance.now() + 800;
        beginEditTopic(node.id);
        return;
      }
      lastNodeTapRef.current = { id: node.id, t: nowD, x: e.clientX, y: e.clientY };
    }
    // Overview zoom (tapfix 2026-12-16, amends ADR 0071 slice): single tap
    // is pick/select ONLY — no jump-to-branch, no zoom change (the old
    // setFocusedBranchId recentred+zoomed and the node swelled huge).
    // Branch focus stays via the floatbar focus button / search jump.
    // Falls through to the normal pick/drag-arm path below.
    let dragIds: number[];
    if (e.ctrlKey || e.metaKey) {
      dragIds = pointerSelect(node.id, "toggle");
    } else if (e.shiftKey) {
      dragIds = pointerSelect(node.id, "branch");
    } else if (multi.includes(node.id) && multi.length > 1) {
      dragIds = multi;
    } else {
      pick(node.id);
      dragIds = [node.id];
    }

    startNodeDrag({
      start: { ids: dragIds, startX: e.clientX, startY: e.clientY, dx: 0, dy: 0, moved: false },
      zoomLevel,
      mode,
      map,
      displayMap,
      maxLevel,
      dragRef,
      dragAbortRef,
      setDrag,
      setSession,
      learnHint,
      requestReparentConfirm: (req) => {
        const topic = getTopic(map, req.ids[0]); const target = getTopic(map, req.targetId);
        if (!topic || !target) return false;
        setPendingMoveConfirm({ topicName: textOf(topic), targetName: textOf(target), kind: "canvas", drop: req });
        return true;
      },
      showMoveToast: () => {
        if (moveToastTimer.current) clearTimeout(moveToastTimer.current);
        setMoveToast(true);
        moveToastTimer.current = setTimeout(() => setMoveToast(false), 8000);
      },
    });
  };

  const anyPopoverOpen = libOpen || displayOpen || moreOpen || tbMenuOpen || ctxMenuOpen || emptyCtxOpen || iconPopOpen || dockZoomOpen;
  // Overlays that are NOT the floatbar's own pops (⋯/icon/shape live inside
  // the floatbar): opening any of these hides the floatbar and disarms it,
  // so closing the overlay does not resurrect it (2026-12-12 screenshot).
  const otherOverlayOpen =
    moreOpen || libOpen || paletteOpen || railOpen || ioOpen || guideOpen ||
    layoutOpen || frOpen || themeMenuOpen || dockZoomOpen || historyOpen;
  // Adjust-during-render (cf. lockedSync above): opening another overlay
  // disarms the floatbar permanently, not just while it is open.
  if (otherOverlayOpen && fbArmedId !== null) setFbArmedId(null);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (e: WheelEvent) => {
      // Scrolling inside the open menu must not close it; wheel elsewhere does.
      const inPop = (e.target as HTMLElement)?.closest?.(".km-pop");
      if (ctxMenuOpen && !inPop) setCtxMenu(null);
      if (emptyCtxOpen && !inPop) setEmptyCtxMenu(null);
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
    // Outside tap must not collapse the onboarding card: an accidental touch
    // on the canvas loses the learner's place. The card's own labelled
    // "Đóng" button is the only collapse path; the card is non-modal, so
    // canvas outside its rect stays tappable while it is open.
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
    // Outside tap/click closes the ctx/empty menus immediately and consumes
    // the gesture (first tap only closes; a node under the tap is not selected).
    // Taps on the menu frame itself must not close it before an item is chosen.
    if (ctxMenuOpen && !(e.target as HTMLElement).closest("[data-ctxmenu]")) { setCtxMenu(null); return; }
    if (emptyCtxOpen && !(e.target as HTMLElement).closest("[data-emptyctxmenu]")) { setEmptyCtxMenu(null); return; }
    // Floatbar ⋯/icon/shape pops share the same close-on-outside contract, but
    // their scrim sits under the canvas stacking context, so close them here.
    if ((tbMenuOpen || iconPopOpen || shapePopOpen) && !(e.target as HTMLElement).closest(".km-popwrap")) { setTbMenuSel(null); setIconPopSel(null); setShapePopSel(null); return; }
    // Floatbar auto-hide: a press inside the floatbar itself is not
    // "outside" (its buttons must stay clickable); a press anywhere else
    // on the stage that is not on a node disarms the bar at once. Node
    // presses arm via onNodePointerDown (child handler runs first).
    if ((e.target as HTMLElement).closest(".km-floatbar")) return;
    if (!(e.target as HTMLElement).closest(".km-node")) { setFbArmedId(null); lastNodeTapRef.current = null; }
    stagePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (stagePointersRef.current.size === 2 && !pinchRef.current) {
      if (editing === null && !anyPopoverOpen) {
        cancelLasso();
        dragAbortRef.current?.();
        cancelEmptyLongPress();
        panRef.current = null;
        setPanning(true);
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
      beginLasso({ pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY, canvasLeft: cr.left, canvasTop: cr.top, zoomLevel, additive: e.shiftKey || e.ctrlKey || e.metaKey });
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
    // QA A7: the long-press already opened the menu (finger held ~900ms,
    // then slid). A continued slide past the threshold means "drag this
    // node", not "open the menu": close it and restart the node drag from
    // the original touch point; dropping on a new parent then asks to
    // confirm (#515) exactly like a mouse drag.
    const lpDrag = lpDragRef.current;
    if (lpDrag && lpDrag.pointerId === e.pointerId && ctxMenu?.id === lpDrag.nodeId && Math.hypot(e.clientX - lpDrag.x, e.clientY - lpDrag.y) > 10) {
      lpDragRef.current = null;
      setCtxMenu(null);
      const restartIds = multi.includes(lpDrag.nodeId) && multi.length > 1 ? multi : [lpDrag.nodeId];
      pick(lpDrag.nodeId);
      startNodeDrag({
        start: { ids: restartIds, startX: lpDrag.x, startY: lpDrag.y, dx: 0, dy: 0, moved: false },
        zoomLevel, mode, map, displayMap, maxLevel, dragRef, dragAbortRef, setDrag, setSession, learnHint,
        requestReparentConfirm: (req) => {
          const topic = getTopic(map, req.ids[0]); const target = getTopic(map, req.targetId);
          if (!topic || !target) return false;
          setPendingMoveConfirm({ topicName: textOf(topic), targetName: textOf(target), kind: "canvas", drop: req });
          return true;
        },
        showMoveToast: () => {
          if (moveToastTimer.current) clearTimeout(moveToastTimer.current);
          setMoveToast(true);
          moveToastTimer.current = setTimeout(() => setMoveToast(false), 8000);
        },
      });
    }
    if (locked && lockDownRef.current && Math.hypot(e.clientX - lockDownRef.current.x, e.clientY - lockDownRef.current.y) > 6) {
      noteLockAttempt();
      lockDownRef.current = null;
    }
    if (stagePointersRef.current.has(e.pointerId)) {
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
    if (lassoRef.current && lassoRef.current.id === e.pointerId && canvasRef.current) {
      const cr = canvasRef.current.getBoundingClientRect();
      moveLasso({ pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY, canvasLeft: cr.left, canvasTop: cr.top, zoomLevel, hasCanvas: true });
    }
    const pan = panRef.current;
    if (pan && pan.id === e.pointerId && stage) {
      if (Math.hypot(e.clientX - pan.startX, e.clientY - pan.startY) > 6) { pan.moved = true; setPanning(true); }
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
    if (lpDragRef.current?.pointerId === e.pointerId) lpDragRef.current = null;
    stagePointersRef.current.delete(e.pointerId);
    const pinch = pinchRef.current;
    if (pinch && pinch.ids.includes(e.pointerId)) {
      pinchRef.current = null;
      setPanning(false);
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
    if (finishLasso(e.pointerId, () => visible.map((n) => {
          const el = canvasRef.current?.querySelector<HTMLElement>(`[data-node-id="${n.id}"]`);
          if (el) return { id: n.id, x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight };
          const pp = posOf(n);
          const sz = sizeOf(n);
          return { id: n.id, x: pp.x, y: pp.y, w: sz.width, h: sz.height };
        }), (rect, boxes, additive) => { lassoSelect(rect, boxes, additive);
        // eslint-disable-next-line react-hooks/purity
        suppressUntilRef.current = performance.now() + 600; })) {
      return;
    }
    const pan = panRef.current;
    if (pan && pan.id === e.pointerId) {
      panRef.current = null;
      setPanning(false);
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
    closeRail(); // ADR 0146: a search pick opens/jumps the map only — never the detail sheet (explicit node actions only)
    setFbArmedId(id); // floatbar auto-hide: a jump to a topic arms its bar
    learnHint("outline");
    clearOutlineSearch();
    pickExpanded(id);
    setView("map");
    window.setTimeout(() => {
      const el = document.querySelector(`[data-node-id="${id}"]`);
      const stage = document.querySelector(".km-stage") as HTMLElement | null;
      if (!el || !stage) return;
      // A jump must not steal focus from an open editor OR from inside the
      // Find/Replace panel: its Next/Prev buttons call this jump, and the
      // delayed nudges below (400ms + 300ms×4) kept re-focusing the node
      // after the user moved from "Tìm" to "Thay bằng" (CI: toBeFocused red
      // on main). The panel fields are <input>, not textarea.edit, so the
      // editor check alone never protected them.
      const focusIsBusy = () =>
        !!document.querySelector("textarea.edit") ||
        !!(document.activeElement as HTMLElement | null)?.closest?.(".km-frpanel");
      el.scrollIntoView?.({ block: "center", inline: "center", behavior: "smooth" });
      if (!focusIsBusy()) (el as HTMLElement).focus?.({ preventScroll: true }); // Jump đích: node nhận focus, nhưng không cướp focus khỏi editor/panel đang dùng (nudge chạy lại sau 300-400ms có thể phá phiên sửa vừa tạo từ palette/Enter)
      // scrollIntoView clamps at the scroll bounds: with the shortened
      // canvas (sample pad removed) a bottom node stops ~190px below
      // centre at max scroll. Add temporary bottom room (cleared on zoom,
      // the centreRoot margin family) and re-centre into it; a node above
      // centre gets the symmetric top push.
      const nudge = (attempt: number) => {
        const er = el.getBoundingClientRect();
        const sr = stage.getBoundingClientRect();
        const dy = sr.y + sr.height / 2 - (er.y + er.height / 2);
        const dx = sr.x + sr.width / 2 - (er.x + er.width / 2);
        if (dy > 4) {
          setRootMargin((r) => ({ ...r, t: r.t + dy }));
        } else if (dy < -4) {
          setRootMargin((r) => ({ ...r, b: r.b - dy }));
          el.scrollIntoView?.({ block: "center", inline: "center", behavior: "smooth" });
          if (!focusIsBusy()) (el as HTMLElement).focus?.({ preventScroll: true }); // Jump đích: node nhận focus, nhưng không cướp focus khỏi editor/panel đang dùng (nudge chạy lại sau 300-400ms có thể phá phiên sửa vừa tạo từ palette/Enter)
        }
        if (dx > 4) {
          setRootMargin((r) => ({ ...r, l: r.l + dx }));
        }
        if (attempt < 4) window.setTimeout(() => nudge(attempt + 1), 300);
      };
      window.setTimeout(() => nudge(0), 400);
    }, 60);
  };
  const jumpFirstSearchResult = () => {
    const q = foldForSearch(committedQuery.trim());
    if (!q) return;
    const first = searchOutline(displayMap, maxLevel, q, onlyUnfinished, textOf)[0];
    if (first) goToSearchResult(first.id);
  };
  const goToTopic = (id: number) => {
    // ADR 0146: no-sheet rule applies to search/library/main-outline picks;
    // in-panel jumps (rail crumbs/outline) call this WITHOUT closing so the
    // panel stays on the jumped topic (explicit in-panel action).
    if (view === "outline") learnHint("outline");
    setFbArmedId(id); // floatbar auto-hide: a jump to a topic arms its bar
    // ADR 0084: a jump target hidden under a collapsed branch opens its ancestors first.
    expandAncestorsOf(id);
    pick(id);
    if (view === "map") {
      window.setTimeout(() => {
        const el = document.querySelector(`[data-node-id="${id}"]`);
        const stage = document.querySelector(".km-stage") as HTMLElement | null;
        if (!el || !stage) return;
        el.scrollIntoView?.({ block: "center", inline: "center", behavior: "smooth" });
        if (!document.querySelector("textarea.edit")) (el as HTMLElement).focus?.({ preventScroll: true }); // Jump đích: node nhận focus, nhưng không cướp focus khỏi editor đang mở (nudge chạy lại sau 300-400ms có thể phá phiên sửa vừa tạo từ palette/Enter)
        // scrollIntoView clamps at the scroll bounds: a node above centre
        // after scrolling (short canvas, flex-centred) stays off-centre.
        // Push the canvas down by the remaining shortfall (the temporary
        // margin centreRoot uses; cleared on zoom) so the node can centre.
        const nudge = (attempt: number) => {
          const er = el.getBoundingClientRect();
          const sr = stage.getBoundingClientRect();
          const dy = sr.y + sr.height / 2 - (er.y + er.height / 2);
          const dx = sr.x + sr.width / 2 - (er.x + er.width / 2);
          if (dy > 4) {
            setRootMargin((r) => ({ ...r, t: r.t + dy }));
          } else if (dy < -4) {
            // Node clamped below centre at max scroll: add temporary
            // bottom room (cleared on zoom) then re-centre into it.
            setRootMargin((r) => ({ ...r, b: r.b - dy }));
            el.scrollIntoView?.({ block: "center", inline: "center", behavior: "smooth" });
            if (!document.querySelector("textarea.edit")) (el as HTMLElement).focus?.({ preventScroll: true }); // Jump đích: node nhận focus, nhưng không cướp focus khỏi editor đang mở (nudge chạy lại sau 300-400ms có thể phá phiên sửa vừa tạo từ palette/Enter)
          }
          if (dx > 4) {
            setRootMargin((r) => ({ ...r, l: r.l + dx }));
          }
          if (attempt < 4) window.setTimeout(() => nudge(attempt + 1), 300);
        };
        window.setTimeout(() => nudge(0), 400);
      }, 60); // ADR 0071: outline select in map view centres the node
    }
    if (view !== "map") {
      clearOutlineSearch();
      setView("map");
      window.setTimeout(() => {
        const el = document.querySelector(`[data-node-id="${id}"]`);
        const stage = document.querySelector(".km-stage") as HTMLElement | null;
        if (!el || !stage) return;
        el.scrollIntoView?.({ block: "center", inline: "center", behavior: "smooth" });
        if (!document.querySelector("textarea.edit")) (el as HTMLElement).focus?.({ preventScroll: true }); // Jump đích: node nhận focus, nhưng không cướp focus khỏi editor đang mở (nudge chạy lại sau 300-400ms có thể phá phiên sửa vừa tạo từ palette/Enter)
        // Same clamped-centre nudge as the map branch above.
        const nudge = (attempt: number) => {
          const er = el.getBoundingClientRect();
          const sr = stage.getBoundingClientRect();
          const dy = sr.y + sr.height / 2 - (er.y + er.height / 2);
          const dx = sr.x + sr.width / 2 - (er.x + er.width / 2);
          if (dy > 4) {
            setRootMargin((r) => ({ ...r, t: r.t + dy }));
          } else if (dy < -4) {
            // Node clamped below centre at max scroll: add temporary
            // bottom room (cleared on zoom) then re-centre into it.
            setRootMargin((r) => ({ ...r, b: r.b - dy }));
            el.scrollIntoView?.({ block: "center", inline: "center", behavior: "smooth" });
            if (!document.querySelector("textarea.edit")) (el as HTMLElement).focus?.({ preventScroll: true }); // Jump đích: node nhận focus, nhưng không cướp focus khỏi editor đang mở (nudge chạy lại sau 300-400ms có thể phá phiên sửa vừa tạo từ palette/Enter)
          }
          if (dx > 4) {
            setRootMargin((r) => ({ ...r, l: r.l + dx }));
          }
          if (attempt < 4) window.setTimeout(() => nudge(attempt + 1), 300);
        };
        window.setTimeout(() => nudge(0), 400);
      }, 60);
    }
  };

  const getExportPalette = (): ExportPalette => {
    // ADR 0102: the active built-in preset is the single canvas palette;
    // branch paint travels with it, preview = PNG = PDF.
    return {
      ...activePreset.colors,
      rootSolid: activePreset.rootSolid,
      sheet: { mode: activePreset.mode, branchColors: activePreset.branchColors, specExact: activePreset.branchStyle?.specExact },
    };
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
        presetId: activePreset.id,
        defaultShape: activePreset.defaultShape,
        branchStyle: activePreset.branchStyle ?? DEFAULT_BRANCH_STYLE,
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
  const exportOutlinePdf = async (o: { includeDef: boolean; includeColor: boolean }) => {
    try {
      const { buildOutlinePdf } = await import("@/lib/export-pdf");
      const base = slugMapName(active.name);
      const bytes = await buildOutlinePdf(displayMap, {
        lang: curLang, maxLevel, title: base,
        includeDef: o.includeDef, includeColor: o.includeColor,
        defLabel: t.defLabelShort,
        hiddenLabel: t.hiddenByDetail,
        colorLabelOf: (c) => topicColorLabels[c] ?? c,
      });
      const url = URL.createObjectURL(new Blob([bytes.slice()], { type: "application/pdf" }));
      const a = document.createElement("a"); a.href = url; a.download = `${base}-dan-y.pdf`; a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    } catch { setPdfError(t.pdfError); window.setTimeout(() => setPdfError(null), 6000); }
  };
  const serializeMap = (m: MapState) =>
    JSON.stringify(serializeMindmap(m, m.langs[0]).file, null, 2);
  const normalizeCloudText = (text: string) =>
    serializeMap(parseMindmapTextDetailed(text).state);
  const activeDriveRec = cloudRecords[active.id]?.backend === "drive" ? (cloudRecords[active.id] as DriveCloudLinkRecord) : null;
  useCloudPanelNewerCheck({ ioOpen, entryId: active.id, fileId: activeDriveRec?.fileId ?? "", trace: activeDriveRec?.content ?? "", normalizeCloudText, setDriveRelogin, setCloudNewerCheck });

  const ioFeedback = (msg: string, err: boolean) => {
    setIoErr(err);
    setIoMsg(msg);
  };
  const { createMapFromTemplate, saveCurrentAsUserTemplate, createMapFromUserTemplate } = useTemplates({
    lib, map, activeName: active.name, ui, t, userTemplates, setUserTemplates,
    setLibEdited, ioFeedback, markWelcome, newMapId, textOf,
  });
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
  const { createShareLink } = useCreateShareLink({
    map, shareExpiryDays,
    shareTooLargePrecheck: t.shareTooLargePrecheck, sharePrivacy: t.sharePrivacy,
    shareCopied: t.shareCopied, shareCopyFailed: t.shareCopyFailed, shareTooLarge: t.shareTooLarge,
    setShareOver, setIoText, setShareListVersion, ioFeedback,
  });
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
      const ok = await withCloudSaving(() => persistDriveMap({ content: serializeMap(session.map), entryId: active.id, activeName: active.name, cloudRecords, t, ioFeedback, driveFailureRef, setDriveRelogin, normalizeCloudText, slugMapName }));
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
    await withCloudSaving(() => persistDriveMap({ content: serializeMap(session.map), entryId: active.id, activeName: active.name, cloudRecords, t, ioFeedback, driveFailureRef, setDriveRelogin, normalizeCloudText, slugMapName }));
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
            armLockHintPending();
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
      presetId: activePreset.id,
      defaultShape: activePreset.defaultShape,
      branchStyle: activePreset.branchStyle ?? DEFAULT_BRANCH_STYLE,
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
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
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
    const fresh = sampleState(localTodayISO());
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
  const lines: { taperD?: string; d: string; id: number; width: number; shelf?: string; shelfWidth?: number; dash?: boolean; lineColor?: string; joints?: {x:number;y:number;r:number}[]; jointColor?: string; jointStroke?: string; ornament?: {kind:string;x:number;y:number;r:number;points?:string} }[] = [];
  const descCounts = visibleDescendantCounts(visible);
  const branchStyle = activePreset.branchStyle ?? DEFAULT_BRANCH_STYLE;
  const depths = treeDepths(visible);
  const onLineIds = new Set(
    visible
      .filter((n) => editing !== n.id && isLabelOnLine(branchStyle, n, depths.get(n.id) ?? 0, childrenOf(displayMap, n.id).length === 0))
      .map((n) => n.id),
  );
  for (const n of visible) {
    const parent = getTopic(displayMap, n.parent);
    if (!parent || !visibleIds.has(parent.id)) continue;
    const p = posOf(parent);
    const c = posOf(n);
    const pSize = sizeOf(parent);
    const cSize = sizeOf(n);
    const g = connectorGeometry({
      parent: { x: p.x, y: p.y, width: pSize.width, height: pSize.height },
      child: { x: c.x, y: c.y, width: cSize.width, height: cSize.height },
      mode: effectiveMode,
      childId: n.id,
      descendantCount: descCounts.get(n.id) ?? 0,
      style: branchStyle,
      presetId: activePreset.id,
      labelOnLine: onLineIds.has(n.id),
      isLeaf: childrenOf(displayMap, n.id).length === 0,
      childDepth: depths.get(n.id) ?? 0,
    });
    const shelf = g.shelf ? `M${shelfSegment({ x: c.x, y: c.y, width: cSize.width, height: cSize.height }, g.jitter).x1} ${shelfSegment({ x: c.x, y: c.y, width: cSize.width, height: cSize.height }, g.jitter).y1}L${g.shelf.x2} ${g.shelf.y2}` : undefined;
    lines.push({ taperD: g.taper?.d, d: connectorPath(g), id: n.id, width: g.width, shelf, shelfWidth: g.shelf?.thickness, dash: g.dash, lineColor: activeSheet && activeSheet.mode !== "slate" && sheetAssigns?.get(n.id) ? connectorLineColor(branchStyle, depths.get(n.id) ?? 0, sheetAssigns.get(n.id)!.line, activeSheet.colors.line) : undefined, joints: g.joints?.map((pt) => ({ x: pt.x, y: pt.y, r: g.jointR ?? Math.max(3.5, g.width * 1.7) })), jointColor: g.jointColor, jointStroke: g.jointStroke, ornament: g.ornament ? { kind: g.ornament.kind, x: g.ornament.at.x, y: g.ornament.at.y, r: g.ornament.r, ...(g.ornament.kind==="diamond" ? {points: diamondPoints(g.ornament.at, g.ornament.r).map(q=>`${Math.round(q.x*10)/10},${Math.round(q.y*10)/10}`).join(" ")} : g.ornament.kind==="star" ? {points: starPoints(g.ornament.at, g.ornament.r).map(q=>`${Math.round(q.x*10)/10},${Math.round(q.y*10)/10}`).join(" ")} : {}) } : undefined });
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
  const obEligible = !sharedRecipientVisit && view === "map" && !focusMode && !presentation && !lib.entries.some((e) => e.id !== "sample" && !e.trashedAt);
  const obActive = obEligible && obState.step !== "done" && obState.step !== "idle";
  useEffect(() => {
    obStartRef.current = (loaded: OnboardingState) => {
      if (obEligible && loaded.step === "idle") { obStateRef.current = loaded; void runObEvent({ type: "START" }); }
    };
  });
  useEffect(() => {
    if (obHydrated && obEligible && obState.step === "idle") void runObEvent({ type: "START" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [obHydrated, obEligible, obState]);
  const showWelcome = !sharedRecipientVisit && !welcomeSeen && !obActive && view === "map" && !focusMode && !presentation && !railShown && !recentChangesOpen;

  const selTopic = selected;
  const ctxTopic = ctxMenu ? getTopic(map, ctxMenu.id) : undefined;
  const selChildren = selTopic ? childrenOf(map, selTopic.id) : [];
  const showFloatbar =
    view === "map" && !presentation && !focusMode && editing === null && drag === null && !!selTopic && visibleIds.has(selTopic.id) && !ctxMenuOpen && !emptyCtxOpen &&
    fbArmedId === selTopic.id && !otherOverlayOpen && selInViewport;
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
  const [fbDockLift, setFbDockLift] = useState(0);
  const fbDockLiftRef = useRef(0);
  const fbRef = useRef<HTMLDivElement | null>(null);
  const [fbMeas, setFbMeas] = useState<{ key: string; w: number; h: number }>({ key: "", w: 0, h: 0 });
  const fbKey = `${selTopic?.id ?? ""}:${floatCount}:${ui}:${narrow480 ? 1 : 0}`;
  useEffect(() => {
    const el = fbRef.current;
    if (!showFloatbar || !el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) setFbMeas({ key: fbKey, w: r.width, h: r.height });
      // tapfix: lift the bar so its bottom clears the dock top by 8px.
      // Measured on the rendered rect (screen px = floatbar outer px);
      // add back the current lift to get the unlifted bottom (fixed point).
      const dock = document.querySelector(".km-dock") as HTMLElement | null;
      if (dock && r.height > 0) {
        const dr = dock.getBoundingClientRect();
        const lift = dr.height > 0 ? Math.min(800, Math.max(0, r.bottom + fbDockLiftRef.current - (dr.top - 10))) : 0;
        if (Math.abs(lift - fbDockLiftRef.current) >= 0.25) { fbDockLiftRef.current = lift; setFbDockLift(lift); }
      }
    };
    measure();
    // Re-measure after the measured-size re-render settles placement
    // (position-only changes do not fire the ResizeObserver).
    const raf = requestAnimationFrame(() => requestAnimationFrame(measure));
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    const dockEl = document.querySelector(".km-dock");
    if (dockEl) ro.observe(dockEl);
    window.addEventListener("resize", measure);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); window.removeEventListener("resize", measure); };
  }, [showFloatbar, floatCount, selTopic?.id, ui, narrow480, fbKey]);
  // Until the bar is measured for THIS selection it is placed from the
  // previous bar's size/estimates and can land on the selected topic,
  // swallowing the second click of a double-click edit (e2e mindmap.spec
  // editing cluster). Render it non-interactive + transparent until the
  // measurement for the current key arrives; placement then uses real size.
  // tapfix 2026-12-16: floatbar must stay above the fixed bottom dock.
  // Measure screen px from stage bottom up to the dock top (+8px margin);
  // 0 when no dock overlays the stage (e.g. hidden).
  const fbMeasured = fbMeas.key === fbKey && fbMeas.w > 0;
  const fbEstW = fbMeasured ? fbMeas.w : floatCount * (narrow480 ? 52 : 62) + Math.max(0, floatCount - 1) * 4 + 8;
  const fbEstH = fbMeasured ? fbMeas.h : fbButton + 26;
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
    const visBottomFb = visBottom;
    // Audit C2: anchor the bar directly beside the SELECTED topic, centred
    // on it just above (fallback just below), clamped into the visible stage.
    const selCenterX = (selLeft + selRight) / 2;
    fbLeft = selCenterX - fbEstW / 2;
    // ADR 0104 slice 2: anchor above the selected node (--floatbar-gap = --space-sm = 8px),
    // flip below when above would leave the visible stage, else use the roomier side.
    const gap = 8;
    const aboveTop = selTop - fbEstH - gap;
    const belowTop = selTop + selH + gap;
    if (!hasViewport) fbTop = aboveTop;
    else if (aboveTop >= visTop) fbTop = aboveTop;
    else if (belowTop + fbEstH <= visBottomFb) fbTop = belowTop;
    else fbTop = selTop - visTop >= visBottomFb - (selTop + selH) ? aboveTop : belowTop;
    if (hasViewport) {
      const loX = Math.max(0, visLeft);
      const hiX = visRight - fbEstW;
      fbLeft = hiX >= loX ? Math.min(Math.max(fbLeft, loX), hiX) : Math.max(0, fbLeft);
      const loY = Math.max(0, visTop);
      const hiY = visBottomFb - fbEstH;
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
      const below = selTop + selH + gap;
      fbTop = !hasViewport || below + fbEstH <= visBottomFb ? below : Math.max(0, selTop - fbEstH - gap);
    }
    // tapfix: the off-topic flip above must never push the bar back over
    // the dock — final clamp to the dock-clear bound wins.
    if (hasViewport) fbTop = Math.min(fbTop, Math.max(0, visBottomFb - fbEstH));
    fbTop = Math.max(0, fbTop - fbDockLift);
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
  // ADR 0050 §3: folder-mode auto-sync (debounced inside scheduleFolderSync).
  useEffect(() => {
    if (effectiveSyncMode !== "folder") return;
    if (cloudRecords[active.id]?.backend !== "folder") return;
    scheduleFolderSync({ entryId: active.id, activeName: active.name, cloudRecords, t, ioFeedback, driveFailureRef, setDriveRelogin, normalizeCloudText, slugMapName, serializeMap, sessionMap: session.map, syncMode: "folder" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fires on persisted-state-ish edits; hook debounces
  }, [effectiveSyncMode, active.id, session.map, cloudRecords]);

  const cloudPanelInfo = {
    supported: fsaSupported,
    fileName: activeCloudRec?.fileName ?? null,
    dirty: activeCloudRec ? activeSerialized !== activeCloudRec.content : false,
    backend: activeCloudRec?.backend ?? null,
    driveConfigured: isGoogleDriveConfigured(),
    newerOnCloud: cloudNewerOnCloud,
    syncMode: effectiveSyncMode,
    folderSupport: folderSyncSupport(),
    syncFolderName: syncFolder?.name ?? (activeCloudRec?.backend === "folder" ? activeCloudRec.dirHandle.name : null),
    oauthAvailable,
    folderSyncFailed: cloudLastErrorKind === "error" && activeCloudRec?.backend === "folder",
  };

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
          cmd("del", V.del, E.del, requestDeleteSelected, "Del", locked),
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
      cmd("outline", V.outline, E.outline, () => { if (!cleanMode) setView("outline"); }),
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
            ? "58dvh"
            : "30dvh";


  const chromeFull = chromePlan({ easyRead, viewportWidth: typeof window !== "undefined" ? window.innerWidth : 1024, view, presentation: !!presentation, sharedMap: !!sharedMap, mini: focusMode, hasCrumbs: crumbs.length > 0, stageWidth: stageView.w, narrow480, wide900: !narrow });
  // ADR 0104 slice 6: edge-card screen positions (stage coords), shifted off
  // the minimap / floatbar / mobile breadcrumb boxes when they would collide.
  const edgeCardPlaces: { card: EdgeCard; left: number; top: number }[] = (() => {
    if (!edgeCards.length || stageView.w <= 0) return [];
    const W = stageView.w, H = stageView.h;
    const visL = stageView.x - Math.max(0, (W - canvasW * zoomLevel) / 2);
    const visT = stageView.y - Math.max(0, (H - canvasH * zoomLevel) / 2);
    const forbidden: EdgeRect[] = [];
    if (minimap) forbidden.push({ x: minimap.rect.x, y: minimap.rect.y, width: minimap.rect.width, height: minimap.rect.height });
    if (showFloatbar) forbidden.push(narrow480
      ? { x: (W - fbEstW) / 2, y: H - 102 - fbEstH, width: fbEstW, height: fbEstH }
      : { x: fbLeft - visL, y: fbTop - visT, width: fbEstW, height: fbEstH });
    if (chromeFull.breadcrumb.exclusionRect) forbidden.push(chromeFull.breadcrumb.exclusionRect);
    const cw = 132, ch = 58;
    return edgeCards.map((card) => {
      const edge = card.edge;
      const x = edge === "left" ? 4 : edge === "right" ? W - 4 - cw : W / 2 - cw / 2;
      const y = edge === "top" ? chromeFull.breadcrumb.topEdgeOffset : edge === "bottom" ? Math.max(4, H - dockH - 62) : H / 2 - ch / 2;
      const horiz = edge === "top" || edge === "bottom";
      for (const along of [0, -72, 72, -144, 144, -216, 216]) {
        for (const perp of [0, -72, 72]) {
          const cx = Math.min(Math.max(horiz ? x + along : x + perp, 4), Math.max(4, W - 4 - cw));
          const cy = Math.min(Math.max(horiz ? y + perp : y + along, 4), Math.max(4, H - 4 - ch));
          if (!forbidden.some((f) => rectIntersects({ x: cx, y: cy, width: cw, height: ch }, f))) return { card, left: cx, top: cy };
        }
      }
      return { card, left: x, top: y };
    });
  })();
  return (
    <main
      className={`km-main${chromeFull.header.mainClass ? ` ${chromeFull.header.mainClass}` : ""}${focusMode ? " focus-mode" : ""}${presentation ? " presenting" : ""}${libOpen ? " lib-open" : ""}${(sharedMap && !presentation) || sharedError || sharedExpired ? " km-share-readonly" : ""}`}
      style={{
        background: activeRuntime.colors.bg,
      }}
    >
      {focusMode ? null : (
      <header className={chromeFull.header.headerClass ? `km-top ${chromeFull.header.headerClass}` : "km-top"} data-mode={chromeFull.header.dataMode}>
        <span className="km-topleft">
        <span className="km-popwrap km-libwrap">
          <button ref={burgerBtnRef} className={libOpen ? "on" : ""} aria-label={libOpen ? t.closeLibrary : t.openLibrary} title={libOpen ? t.closeLibrary : t.openLibrary} aria-expanded={libOpen} onClick={() => { libOpenerRef.current = "burger"; setLibOpen((v) => !v); closeMore(); }}>
            <HeaderIcon id="burger" />
            <span className="km-easy-label km-libwrap-full">{libOpen ? t.closeLibrary : t.openLibrary}</span><span className="km-easy-label km-libwrap-short" aria-hidden="true">{t.library}</span>
          </button>
          {libOpen ? (
            <>
              <button
                className="km-drawerscrim"
                aria-label={t.libTapOutsideClose}
                title={t.libTapOutsideClose}
                onClick={() => setLibOpen(false)}
              />
              <LibraryPanel
                t={t}
                ui={ui}
                lib={lib}
                onCreate={createMap}
                onCreateFromTemplate={(id) => createMapFromTemplate(id)}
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
                onOpenFromCloud={() => void openFromCloud({ entryId: active.id, activeUpdatedAt: active.updatedAt, lib, map, cloudRecords, t, ioFeedback, setLibEdited, setLibOpen, setIoOpen, switchToMap, serializeMap })}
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
                easy={easyRead}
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
            title={`${sharedMap ? mapTitle(sharedMap) : active.name} — ${t.blockedLockedReason.replace("{label}", t.rename)}`}
          ><span className="km-mapname-text">{sharedMap ? mapTitle(sharedMap) : active.name}</span></button>
        ) : (
          <button
            type="button"
            className="km-mapname km-mapname-btn"
            data-testid="topbar-mapname"
            aria-label={`${t.rename}: ${active.name}`}
            title={sharedMap ? mapTitle(sharedMap) : active.name}
            onClick={() => { topRenameCancelledRef.current = false; setTopRenameDraft(active.name); }}
          ><span className="km-mapname-text">{sharedMap ? mapTitle(sharedMap) : active.name}</span><span className="km-mapname-edit" aria-hidden="true">{"✎"}</span></button>
        )}
        {chromeFull.header.showShareCreatedChip && hasCreatedShareLink ? (<span className="km-header-save" role="status" data-testid="header-share-created"><span className="km-header-save-icon" aria-hidden="true">✓</span><span className="km-header-save-text">{t.shareCreatedChip}</span></span>) : null}
        {chromeFull.header.showShareViewingChip && shareLinkOpen ? (<span className="km-header-save" role="status" data-testid="header-share-viewing"><span className="km-header-save-text">{t.shareViewing}</span></span>) : chromeFull.header.showSaveChip ? (
        <span className="km-header-save" role="status" aria-label={headerSaveState === "saving" ? t.headerSaving : headerSaveState === "unsaved" ? t.headerUnsaved : t.headerSavedShort} title={headerSaveState === "saving" ? t.headerSaving : headerSaveState === "unsaved" ? t.headerUnsaved : t.headerSavedShort} data-testid="header-save-state" data-save-state={headerSaveState}>
          <span className="km-header-save-icon" aria-hidden="true">{headerSaveState === "saved" ? "✓" : headerSaveState === "saving" ? "…" : "!"}</span><span className="km-header-save-text">{headerSaveState === "saving" ? t.headerSaving : headerSaveState === "unsaved" ? t.headerUnsaved : t.headerSavedShort}</span>
          {headerSaveState === "saved" && headerSavedAt !== null ? <span className="km-header-save-time">{" "}{new Date(headerSavedAt).toLocaleTimeString(ui === "vi" ? "vi-VN" : "en-GB", { hour: "2-digit", minute: "2-digit" })}</span> : null}
        </span>) : null}
        </span>
        {chromeFull.header.showViewSeg ? (<div className="km-seg" role="group" aria-label={t.viewGroup}>
          <button className={view === "map" ? "on" : ""} aria-label={t.map} aria-pressed={view === "map"} onClick={() => { clearOutlineSearch(); setView("map"); }}>
            <span className="km-seglabel">{t.map}</span>
          </button>
          <button className={view === "outline" ? "on" : ""} aria-label={t.outline} aria-pressed={view === "outline"} onClick={() => setView("outline")}>
            <span className="km-seglabel">{t.outline}</span>
          </button>
        </div>) : null}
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
        {chromeFull.header.showCloudAndLock ? (<>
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
          className={`km-iconbtn km-lockbtn km-header-rare${locked ? " on" : ""}`}
          aria-label={locked ? t.unlockEditing : t.lockEditing}
          title={locked ? t.unlockEditing : t.lockEditing}
          aria-pressed={locked}
          onClick={toggleLock}
        >
          <HeaderIcon id={locked ? "lock" : "unlock"} />
          <span className="km-easy-label">{locked ? t.unlockEditing : t.lockEditing}</span>
        </button>
        </>) : null}
        {chromeFull.header.showCleanRailBtn ? (
          <button type="button" className={`km-iconbtn km-clean-themebtn${railShown ? " on" : ""}`} data-testid="clean-rail-header" aria-pressed={railShown} title={t.railToggle} aria-label={t.railToggle} onClick={toggleRail}>
            <HeaderIcon id="rail" />
            <span className="km-easy-label">{t.railToggle}</span>
          </button>
        ) : null}
        {chromeFull.header.showCleanThemeBtn ? (
          <button type="button" className="km-iconbtn km-clean-themebtn" data-testid="clean-theme-header" aria-haspopup="dialog" title={t.cleanThemeMenu} aria-label={t.cleanThemeMenu} onClick={() => setThemeModalOpen(true)}>
            <HeaderIcon id="display" />
            <span className="km-easy-label">{t.cleanThemeMenu}</span>
          </button>
        ) : null}
        <button
          ref={guideBtnRef}
          className={`km-iconbtn km-guidebtn km-header-rare${guideOpen ? " on" : ""}`}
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
            <span className="km-more-label">{t.moreActions}</span>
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
                      ] as [ThemeMode, string][]
                  ).map(([value, label]) => (
                    <button key={value} className={theme === value ? "on" : ""} aria-pressed={theme === value} title={label} onClick={() => setTheme(value)}>
                      {label}
                    </button>
                  ))}
                </div>
                <div className="km-lb">{t.canvasSheets} · {t.scopeThisDevice}</div>
                <div className="km-sheets" role="group" aria-label={t.canvasSheets}>
                  {BUILTIN_STYLESHEETS.map((sh) => {
                    const pv = presetPreview(sh);
                    const displayName = ui === "vi" ? `${sh.nameVi} / ${sh.nameEn}` : sh.nameEn;
                    return (
                    <div key={sh.id} className={presetId === sh.id ? "km-sheet on" : "km-sheet"}>
                      <button
                        className="km-sheet-pick"
                        aria-pressed={presetId === sh.id}
                        title={sh.nameEn === sh.nameVi ? sh.nameVi : `${sh.nameVi} / ${sh.nameEn}`}
                        onClick={() => choosePresetWithNormalization(sh.id)}
                      >
                        <span
                          className="km-sheet-prev"
                          data-testid={`preset-preview-${sh.id}`}
                          data-preset-bg={pv.bg}
                          data-preset-shape={pv.shape}
                          style={{ background: pv.bg }}
                        >
                          <span
                            className={`km-sheet-node km-sheet-rootnode km-sheet-node-${pv.shape}`}
                            aria-hidden="true"
                            style={{ background: pv.root.bg, color: pv.root.text, borderColor: pv.root.border }}
                          />
                          <span className="km-sheet-links" aria-hidden="true">
                            {pv.branches.map((bn, i) => (
                              <span key={i} className="km-sheet-link" style={{ borderColor: bn.border }} />
                            ))}
                          </span>
                          <span className="km-sheet-branches" aria-hidden="true">
                            {pv.branches.map((bn, i) => (
                              <span
                                key={i}
                                className={`km-sheet-node km-sheet-leafnode km-sheet-node-${pv.shape}`}
                                style={bn.labelOnLine ? { background: "transparent", color: sh.colors.nodeText, borderColor: "transparent", borderBottomColor: bn.border } : { background: bn.bg, color: bn.text, borderColor: bn.border }}
                              />
                            ))}
                          </span>
                        </span>
                        <span className="km-stage-name">{displayName}</span>
                      </button>
                    </div>
                    );
                  })}
                </div>
                {stylesheetMismatch ? (
                  <p className="km-hint" data-testid="stylesheet-chrome-hint">
                    {activePreset.tone === "dark" ? t.stylesheetChromeHintDark : t.stylesheetChromeHintLight}
                  </p>
                ) : null}
                {!obReplayConfirmOpen ? (
                <button
                  type="button"
                  className={`km-togrow`}
                  data-testid="onboarding-replay"
                  onClick={() => setObReplayConfirmOpen(true)}
                >
                  <span>{t.obReplay}</span>
                </button>
                ) : (
                <div data-testid="onboarding-replay-confirm">
                  <p className="km-ob-replay-note">{t.obReplayConfirm}</p>
                  <div className="km-ob-replay-actions">
                    <button
                      type="button"
                      className="km-ob-replay-btn"
                      data-testid="onboarding-replay-yes"
                      onClick={() => {
                        setObReplayConfirmOpen(false);
                        closeMore(); // ADR 0138 §2: replay restarts onboarding visibly, not under the ⋯ layer
                        try { window.localStorage.removeItem(ONBOARDING_KEY); } catch { /* preference only */ }
                        const fresh = initialOnboarding(ui);
                        obStateRef.current = fresh;
                        setObState(fresh);
                        setObCollapsed(false);
                        void runObEvent({ type: "START" });
                      }}
                    >{t.obReplayYes}</button>
                    <button type="button" className="km-ob-replay-btn" data-testid="onboarding-replay-no" onClick={() => setObReplayConfirmOpen(false)}>{t.obCancel}</button>
                  </div>
                </div>
                )}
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
                  className={`km-togrow${easyRead ? " on" : ""}`}
                  aria-pressed={easyRead}
                  data-testid="easy-read-display-toggle"
                  onClick={() => setEasyRead(!easyRead)}
                >
                  <span className="km-togrow-main"><span className="km-togrow-label">{t.easyRead}</span><span className="km-togrow-desc" data-testid="easy-read-desc">{t.easyReadDesc}</span></span>
                  <span className={`km-togglepill${easyRead ? " on" : ""}`}>{easyRead ? t.easyReadOn : t.easyReadOff}</span>
                </button>
                <div className="km-lb">{t.telemetryTitle} · {t.scopeThisDevice}</div>
                <button
                  className={`km-togrow${telemetryConsent.tiers.errors ? " on" : ""}`}
                  aria-pressed={telemetryConsent.tiers.errors === true}
                  data-testid="telemetry-errors-toggle"
                  onClick={() => setTelemetryErrors(telemetryConsent.tiers.errors !== true)}
                >
                  <span className="km-togrow-main"><span className="km-togrow-label">{t.telemetryErrors}</span><span className="km-togrow-desc" data-testid="telemetry-framing">{t.telemetryFraming}</span></span>
                  <span aria-hidden="true" className={`km-togglepill${telemetryConsent.tiers.errors ? " on" : ""}`}>{telemetryConsent.tiers.errors ? t.telemetryOn : t.telemetryOff}</span>
                </button>
                <div className="km-lb">{t.branchHull}</div>
                <button
                  className={`km-togrow${hullOn ? " on" : ""}`}
                  aria-pressed={hullOn}
                  data-testid="hull-toggle"
                  onClick={() => setHullOn(!hullOn)}
                >
                  <span className="km-togrow-main"><span className="km-togrow-label">{t.branchHull}</span></span>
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
                <span className="km-sep km-seph" aria-hidden="true" />
                <div className="km-lb">{t.recentChangesTitle} · {t.scopeThisDevice}</div>
                <button
                  className="km-togrow"
                  data-testid="recent-changes-open"
                  onClick={() => { setMorePage(null); setRecentChangesOpen(true); }}
                >
                  <span className="km-togrow-main"><span className="km-togrow-label">{t.recentChangesOpen}</span></span>
                  <span aria-hidden="true">{"›"}</span>
                </button>
                  </>
                ) : (
                <div className="km-menucol" role="menu">
                  {!easyRead && !sharedMap ? (<>
                    <button role="menuitem" data-testid="more-share-direct" onClick={() => { setIoInitialTab("share"); setIoOpen(true); closeMore(); }}>
                      <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="share" size={18} /></span>{t.shareMapDirect}
                    </button>
                    <button role="menuitem" data-testid="more-export" onClick={() => { closeMore(); setExportOpen(true); }}>
                      <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="folder" size={18} /></span>{t.exportMenu}
                    </button>
                    <button role="menuitem" className="km-togrow km-menu-easytoggle" data-testid="more-easy-read-off" aria-pressed={easyRead} onClick={() => { setEasyRead(!easyRead); closeMore(); }}>
                      <span className="km-togrow-main"><span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="text" size={18} /></span><span className="km-togrow-label">{t.easyRead}</span><span className="km-togrow-desc">{t.easyReadDesc}</span></span>
                      <span aria-hidden="true" className={`km-togglepill${easyRead ? " on" : ""}`}>{easyRead ? t.easyReadOn : t.easyReadOff}</span>
                    </button>
                    {/* Trình bày already lives in the header ≥721px — no duplicate
                        there (audit A-desktop #4); ≤480px the header hides it, so
                        the ⋯ row is its only entry and stays. */}
                    {narrow480 ? (
                      <button role="menuitem" data-testid="more-present" onClick={() => { closeMore(); enterPresentation(); }}>
                        <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="present" size={18} /></span>{t.present}
                      </button>
                    ) : null}
                    <button role="menuitem" data-testid="more-clean-theme" aria-haspopup="dialog" title={t.cleanThemeMenu} onClick={() => { closeMore(); setThemeModalOpen(true); }}>
                      <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="display" size={18} /></span>{t.cleanThemeMenu}
                    </button>
                    <button role="menuitem" data-testid="more-clean-lock" aria-pressed={locked} onClick={() => { closeMore(); toggleLock(); }}>
                      <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id={locked ? "unlock" : "lock"} size={18} /></span>{locked ? t.unlockEditing : t.lockEditing}
                    </button>
                    <button role="menuitem" className="km-offmodeitem" data-testid="more-clean-cloud" data-cloud-status={activeCloudStatus} onClick={() => { closeMore(); onCloudPress(); }}>
                      <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="cloud" size={18} cloudState={activeCloudStatus} /></span>{`${t.cloudWord} — ${cloudStatusLabel}`}
                    </button>
                  </>) : (<>
                  <div className="km-moregroup">{t.moreGroupView}</div>
                  <button ref={displayRowRef} role="menuitem" aria-haspopup="menu" onClick={() => { setMorePage("display"); requestAnimationFrame(() => backBtnRef.current?.focus()); }}>
                    <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="display" size={18} /></span><span>{t.display}</span> <span aria-hidden="true">{"›"}</span>
                  </button>
                  <button role="menuitem" className="km-menuitemrow" onClick={() => { closeMore(); openPalette(); }}>
                    <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="search" size={18} /></span><span>{t.findCommand}</span>
                    <span className="km-palettekey">{"⌘K"}</span>
                  </button>
                  <button role="menuitem" className="km-togrow km-menu-easytoggle" data-testid={easyRead ? "more-easy-read-on" : "more-easy-read-off"} aria-pressed={easyRead} onClick={() => { setEasyRead(!easyRead); closeMore(); }}>
                    <span className="km-togrow-main"><span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="text" size={18} /></span><span className="km-togrow-label">{t.easyRead}</span></span>
                    <span aria-hidden="true" className={`km-togglepill${easyRead ? " on" : ""}`}>{easyRead ? t.easyReadOn : t.easyReadOff}</span>
                  </button>
                  {narrow480 ? (
                    <button role="menuitem" onClick={() => { closeMore(); libOpenerRef.current = "more"; setLibOpen(true); }}>
                      <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="burger" size={18} /></span>{t.library}
                    </button>
                  ) : null}
                  {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- PO side-panel toggle state */}
                  {!sharedMap ? (<button role="menuitem" className="km-togrow" aria-pressed={railOpen} onClick={() => { closeMore(); toggleRail(); }}>
                    <span className="km-togrow-main"><span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="rail" size={18} /></span><span className="km-togrow-label">{t.railToggle}</span></span>
                    <span aria-hidden="true" className={`km-togglepill${railOpen ? " on" : ""}`}>{railOpen ? t.featureOn : t.featureOff}</span>
                  </button>) : null}
                  {!sharedMap ? (<button role="menuitem" onClick={() => { closeMore(); enterFocus(); }}>
                    <span className="km-menuitemrow"><span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="focus" size={18} /></span><span>{t.focusMode}</span><span className="km-layoutdesc">{t.focusTip}</span></span>
                  </button>) : null}
                  <span className="km-sep km-seph" aria-hidden="true" />
                  <div className="km-moregroup">{t.moreGroupMap}</div>
                  {narrow480 ? (
                    <button role="menuitem" onClick={() => { closeMore(); enterPresentation(); }}>
                      <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="present" size={18} /></span>{t.present}
                    </button>
                  ) : null}
                  {!sharedMap ? (<button role="menuitem" aria-disabled={expandAllDisabled || undefined} title={expandAllReason ?? undefined} aria-label={expandAllReason ? `${t.expandAll} — ${expandAllReason}` : undefined} onClick={() => { if (expandAllDisabled) return; closeMore(); expandAll(); }}>
                    <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="expand" size={18} /></span>{t.expandAll}{expandAllReason ? <span className="km-disabledreason">{" — "}{expandAllReason}</span> : null}
                  </button>) : null}
                  {!sharedMap ? (<button role="menuitem" aria-disabled={collapseAllDisabled || undefined} title={collapseAllReason ?? undefined} aria-label={collapseAllReason ? `${t.collapseAll} — ${collapseAllReason}` : undefined} onClick={() => { if (collapseAllDisabled) return; closeMore(); collapseAll(); }}>
                    <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="collapse" size={18} /></span>{t.collapseAll}{collapseAllReason ? <span className="km-disabledreason">{" — "}{collapseAllReason}</span> : null}
                  </button>) : null}
                  {easyRead ? (<button role="menuitem" data-testid="more-guide-assistant" onClick={() => { setGuideOpen(true); closeMore(); }}>
                    <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="guide" size={18} /></span>{t.help}
                  </button>) : null}
                  <span className="km-sep km-seph" aria-hidden="true" />
                  <div className="km-moregroup">{t.moreGroupStudy}</div>
                  {!sharedMap ? (<button role="menuitem" onClick={() => { closeMore(); openRail(); requestAnimationFrame(() => window.setTimeout(() => { const el = document.querySelector<HTMLElement>('[data-testid="study-focus-group"]'); el?.scrollIntoView({ block: "start" }); el?.focus({ preventScroll: true }); }, 60)); }}>
                    <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="book" size={18} /></span><span>{t.moreStudyHint}</span>
                  </button>) : null}
                  {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- PO read-aloud toggle state */}
                  <button role="menuitem" className="km-togrow" data-testid="more-read-aloud" aria-pressed={enabledFeatures.has(TTS_MANIFEST.id)} onClick={() => { closeMore(); void (async () => { if (!("speechSynthesis" in window)) { setPomodoroToast(t.ttsUnsupported); globalThis.setTimeout(() => setPomodoroToast(null), 6000); return; } if (!enabledFeatures.has(TTS_MANIFEST.id)) await toggleFeature(TTS_MANIFEST); else if (!loadedFeatures.has("tts")) await loadFeature(TTS_MANIFEST); featureHandlesRef.current.get("tts")?.runCommand("tts.toggle"); })(); }}>
                    <span className="km-togrow-main"><span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="speaker" size={18} /></span><span className="km-togrow-label">{t.readAloudMenu}</span></span>
                    <span aria-hidden="true" className={`km-togglepill${enabledFeatures.has(TTS_MANIFEST.id) ? " on" : ""}`}>{enabledFeatures.has(TTS_MANIFEST.id) ? t.featureOn : t.featureOff}</span>
                  </button>
                  {!sharedMap ? (<>
                  <span className="km-sep km-seph" aria-hidden="true" />
                  <div className="km-moregroup">{t.moreGroupFile}</div>
                  </>) : null}
                  {!sharedMap ? (<button role="menuitem" onClick={() => { closeMore(); void exportPng(); }}>
                    <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="image" size={18} /></span>{t.exportPng}
                  </button>) : null}
                  {!sharedMap ? (<button role="menuitem" onClick={() => { closeMore(); void exportPdf(); }}>
                    <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="fileDoc" size={18} /></span>{t.exportPdf}
                  </button>) : null}
                  {!sharedMap ? (<button role="menuitem" onClick={() => { setIoInitialTab("file"); setIoOpen((v) => !v); closeMore(); }}>
                    <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="folder" size={18} /></span>{t.fileMap}
                  </button>) : null}
                  {!sharedMap ? (<button role="menuitem" data-testid="more-share-direct" onClick={() => { setIoInitialTab("share"); setIoOpen(true); closeMore(); }}>
                    <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="share" size={18} /></span>{t.shareMapDirect}
                  </button>) : null}
                  {!sharedMap ? (<button role="menuitem" data-save-template-menu="true" onClick={() => { closeMore(); saveCurrentAsUserTemplate(); }}>
                    <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="template" size={18} /></span>{t.saveAsTemplate}
                  </button>) : null}
                  {narrow480 ? (
                    <button role="menuitem" aria-pressed={locked} onClick={() => { closeMore(); toggleLock(); }}>
                      <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id={locked ? "unlock" : "lock"} size={18} /></span>{locked ? t.unlockEditing : t.lockEditing}
                    </button>
                  ) : null}
                  {!easyRead ? (<>
                    <button role="menuitem" onClick={() => { setMorePage("display"); requestAnimationFrame(() => backBtnRef.current?.focus()); }}>
                      <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="display" size={18} /></span><span>{t.themeAuto}</span><span aria-hidden="true">{"›"}</span>
                    </button>
                    <button role="menuitem" aria-pressed={locked} onClick={() => { closeMore(); toggleLock(); }}>
                      <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id={locked ? "unlock" : "lock"} size={18} /></span>{locked ? t.unlockEditing : t.lockEditing}
                    </button>
                    <button role="menuitem" className="km-offmodeitem" data-cloud-status={activeCloudStatus} onClick={() => { closeMore(); onCloudPress(); }}>
                      <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="cloud" size={18} cloudState={activeCloudStatus} /></span>{`${t.cloudWord} — ${cloudStatusLabel}`}
                    </button>
                  </>) : null}
                  {easyRead ? (<>
                    <button role="menuitem" className="km-menu-wideonly" aria-haspopup="menu" onClick={() => { setMorePage("display"); requestAnimationFrame(() => backBtnRef.current?.focus()); }}>
                      <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="display" size={18} /></span><span>{t.themeAuto}</span><span aria-hidden="true">{"›"}</span>
                    </button>
                    <button role="menuitem" className="km-menu-wideonly" aria-pressed={locked} onClick={() => { closeMore(); toggleLock(); }}>
                      <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id={locked ? "unlock" : "lock"} size={18} /></span>{locked ? t.unlockEditing : t.lockEditing}
                    </button>
                    <button role="menuitem" className="km-menu-wideonly" data-cloud-status={activeCloudStatus} onClick={() => { closeMore(); onCloudPress(); }}>
                      <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="cloud" size={18} cloudState={activeCloudStatus} /></span>{`${t.cloudWord} — ${cloudStatusLabel}`}
                    </button>
                  </>) : null}
                  <button role="menuitem" className="km-menu-narrowonly" data-cloud-status={activeCloudStatus} onClick={() => { closeMore(); onCloudPress(); }}>
                    <span className="km-menuitemicon" aria-hidden="true"><HeaderIcon id="cloud" size={18} cloudState={activeCloudStatus} /></span>{cloudStatusLabel}
                  </button>
                </>)}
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
      {easyOffHint && !easyRead ? (
        <div className="km-easymorehint km-easyoffhint" data-testid="easy-off-hint" role="status"><span>{t.easyOffHint}</span><button type="button" onClick={dismissEasyOffHint} aria-label={t.obClose}>{t.obClose}</button></div>
      ) : null}

      <section className="km-section" aria-label="Kwanmind studio">
        {focusMode ? null : (<>
        {view === "outline" ? (
          <div className="km-bar km-actions km-ol-toolbar">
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
          <div role="region" aria-label={t.shareReadonlyTitle} className="km-share-banner">
            <strong>{t.shareReadonlyTitle}: {mapTitle(sharedMap)}</strong>
            <p className="km-hint">{t.shareReadonlyNote}</p>
            {sharedCreatedAt ? <p className="km-hint">{t.shareCreatedOn.replace("{date}", new Date(sharedCreatedAt).toLocaleDateString(ui === "vi" ? "vi-VN" : "en-US"))}</p> : null}
            <button type="button" className="km-share-save" onClick={saveSharedCopy}>{t.saveCopyToLibrary}</button>
            <p className="km-hint km-share-taphint" role="status">{t.shareTapHint}</p>
            <div className="km-share-canvas" onClick={() => setClipNotice(t.shareTapHint)}>
              <div className="km-share-world" style={{ width: shareFit?.w ?? Math.max(...sharedMap.nodes.map((n) => n.x + 220), 640), height: shareFit?.h ?? Math.max(...sharedMap.nodes.map((n) => n.y + 80), 360), transform: shareFit ? `translate(${-shareFit.minX * shareFit.scale + 16}px, ${-shareFit.minY * shareFit.scale + 16}px) scale(${shareFit.scale})` : undefined, transformOrigin: "0 0", position: "absolute", left: 0, top: 0 }}>
              <svg style={{ position: "absolute", inset: 0 }} width={Math.max(...sharedMap.nodes.map((n) => n.x + 220), 640)} height={Math.max(...sharedMap.nodes.map((n) => n.y + 60), 360)} aria-hidden="true">
                {sharedMap.nodes.filter((n) => n.parent !== 0).map((n) => { const p = sharedMap.nodes.find((x) => x.id === n.parent); return p ? <line key={`e${n.id}`} x1={p.x + 200} y1={p.y + 19} x2={n.x} y2={n.y + 19} stroke="var(--muted, #888)" /> : null; })}
                {sharedMap.links.map((l, i) => { const a = sharedMap.nodes.find((x) => x.id === l.from); const b = sharedMap.nodes.find((x) => x.id === l.to); return a && b ? <line key={`l${i}`} x1={a.x + 200} y1={a.y + 19} x2={b.x} y2={b.y + 19} stroke="var(--accent, #07594a)" strokeDasharray="5 4" /> : null; })}
              </svg>
              {sharedMap.nodes.map((n) => (
                <div key={n.id} className="km-share-node" role="button" tabIndex={0} aria-label={`${Object.values(n.text).filter(Boolean)[0] ?? ""} — ${t.shareTapHint}`} onClick={() => setClipNotice(t.shareTapHint)} onDoubleClick={() => setClipNotice(t.shareTapHint)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setClipNotice(t.shareTapHint); } }} style={{ left: n.x, top: n.y }}>
                  <div>{Object.values(n.text).filter(Boolean)[0] ?? ""}</div>
                  {Object.values(n.text).filter(Boolean).slice(1).map((v, i) => <div key={i} style={{ opacity: 0.7, fontSize: "0.85em" }}>{v}</div>)}
                </div>
              ))}
              </div>
            </div>
          </div>
        ) : sharedExpired ? (
          <div role="alert" className="km-share-banner">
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
            cloudDiscover={isGoogleDriveConfigured() ? { candidates: cloudDiscover.candidates, scanning: cloudDiscoverScanning, scanned: cloudDiscover.scanned, onScan: () => void scanCloudDiscover({ t, entryIds: lib.entries.map((e) => e.id), ioFeedback, setDriveRelogin }), onImport: (id) => void importCloudDiscover({ fileId: id, t, lib, map, activeUpdatedAt: active.updatedAt, setLibEdited, ioFeedback, setDriveRelogin, serializeMap }) } : undefined}
            onSaveCloud={() => void saveToCloud({ entryId: active.id, activeName: active.name, cloudRecords, t, ioFeedback, driveFailureRef, setDriveRelogin, normalizeCloudText, slugMapName, serializeMap, sessionMap: session.map, syncMode: effectiveSyncMode })}
            onChooseSyncFolder={() => void chooseSyncFolderAndLink({ entryId: active.id, activeName: active.name, cloudRecords, t, ioFeedback, driveFailureRef, setDriveRelogin, normalizeCloudText, slugMapName, serializeMap, sessionMap: session.map, syncMode: "folder" })}
            onSyncModeChange={(mode) => setSyncMode(mode)}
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
          className={`km-wrap${railShown ? " rail-open" : ""}`}
          style={{ ["--rail-w" as string]: `${effRailWidth}px` } as React.CSSProperties}
        >
          <div className="km-stagewrap" style={{ minWidth: 0, minHeight: 0, height: "100%" }}>
            {chromeFull.breadcrumb.show ? (
              <nav className="km-mobilecrumbs" data-testid="mobile-crumbbar" aria-label={crumbs.join(" › ")}>
                {crumbs.map((c, i) => {
                  const id = crumbIds[i];
                  const isLast = i === crumbs.length - 1;
                  return (
                    <span key={`${i}:${id ?? c}`} className="km-mcrumb-seg">
                      {i > 0 ? <span aria-hidden="true" className="km-mcrumb-sep">{" › "}</span> : null}
                      {!isLast && id !== undefined ? (
                        <button type="button" className="km-crumb-btn km-mcrumb-btn" data-testid="mobile-crumb" onClick={() => goToTopic(id)}>{c}</button>
                      ) : (
                        <span aria-current={isLast ? "true" : undefined} className="km-mcrumb-cur">{c}</span>
                      )}
                    </span>
                  );
                })}
              </nav>
            ) : null}
            {edgeCardPlaces.length ? (
              <div className="km-edgecards">
                {edgeCardPlaces.map(({ card: c, left, top }) => (
                  <button
                    key={c.edge}
                    type="button"
                    className="km-edgecard"
                    data-testid="edge-card"
                    data-edge={c.edge}
                    data-kind={c.kind}
                    style={{ left, top }}
                    aria-label={c.kind === "child" ? t.edgeToChild : c.targetId === 1 ? t.edgeToRoot : t.edgeToParent}
                    title={t.edgePanTip}
                    onClick={() => panEdgeCard(c)}
                    onPointerDown={(e) => e.stopPropagation()}
                  >
                    <span className="km-edgecard-arrow" aria-hidden="true">{{ left: "\u2190", right: "\u2192", top: "\u2191", bottom: "\u2193" }[c.edge]}</span>
                    <span>{c.kind === "child" ? t.edgeToChild : c.targetId === 1 ? t.edgeToRoot : t.edgeToParent}</span>
                  </button>
                ))}
              </div>
            ) : null}
            {view === "map" ? (
              <div
                ref={stageCallbackRef}
                className={`km-stage${presentation && !presentChromeShown ? " km-stage-present-hidecursor" : ""}${panning ? " km-panning" : ""}`}
                data-s={presetId}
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
                  // Modal controls (Hủy/Xong…) are portal children in the
                  // React tree — canvas click suppression for the opening
                  // tap must not swallow their clicks.
                  if ((e.target as HTMLElement).closest(".km-editmodal, .km-floatbar")) return;
                  if (performance.now() < suppressUntilRef.current) {
                    e.preventDefault();
                    e.stopPropagation();
                  }
                }}
              >
                <div className="km-center" style={{ marginLeft: rootMargin.l || undefined, marginTop: rootMargin.t || undefined, marginBottom: rootMargin.b || undefined }}>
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
                      // M8: inverse-zoom var so the node editor's action row can
                      // counter-scale to keep >=48px on-screen touch targets.
                      "--km-inv-zoom": String(zoomLevel > 0 ? Math.max(1, 1 / zoomLevel) : 1),
                    } as React.CSSProperties}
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
                      {lines.flatMap((l, i) => (
                        [
                        l.taperD ? (
                          <path key={`l${i}`} className="km-taper" d={l.taperD} style={l.lineColor ? { fill: l.lineColor } : undefined} />
                        ) : (
                        <path
                          key={`l${i}`}
                          className={l.dash ? "km-line dash" : "km-line"}
                          d={l.d}
                          strokeWidth={l.width}
                          style={l.lineColor ? { stroke: l.lineColor } : undefined}
                        />
                        ),
                        ...(l.shelf ? [<path key={`s${i}`} className="km-line km-shelf" d={l.shelf} strokeWidth={l.shelfWidth ?? l.width} strokeLinecap="round" opacity={1} style={l.lineColor ? { stroke: l.lineColor } : undefined} />] : []),
                        ...(l.joints ? l.joints.map((j, jj) => <circle key={`j${i}-${jj}`} className="km-joint" cx={j.x} cy={j.y} r={j.r} style={{ fill: l.jointColor ?? l.lineColor ?? undefined, ...(l.jointStroke ? { stroke: l.jointStroke, strokeWidth: 2 } : {}) }} />) : []),
                        ...(l.ornament ? [l.ornament.kind === "star" && l.ornament.points ? <polygon key={`o${i}`} className="km-star" points={l.ornament.points} style={{ fill: branchStyle.starColor ?? l.lineColor }} /> : l.ornament.kind === "diamond" && l.ornament.points ? <polygon key={`o${i}`} className="km-diamond" points={l.ornament.points} fill={branchStyle.diamondColor ?? l.lineColor} /> : <circle key={`o${i}`} className="km-bead" cx={l.ornament.x} cy={l.ornament.y} r={l.ornament.r} style={l.lineColor ? { fill: l.lineColor } : undefined} />] : []),
                        ]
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
                      const depthSpec = resolveDepthPaint(branchStyle, depths.get(n.id) ?? 0, childrenOf(map, n.id).length === 0);
                      const specAssign = sheetAssigns?.get(n.id);
                      const specStyle = depthSpec.kind && specAssign && !onLineIds.has(n.id) ? {
                        ...(depthSpec.kind === "tint" ? { background: specAssign.tint ?? specAssign.bg, color: activeSheet?.colors.nodeText, borderColor: specAssign.bg, ...(branchStyle.glowByDepth?.[depths.get(n.id) ?? 0] === "branch" ? { boxShadow: `0 0 12px ${specAssign.bg}4d` } : {}) } : {}),
                        ...(depthSpec.kind === "solid" ? { background: specAssign.bg, color: specAssign.text } : {}),
                        ...(depthSpec.kind === "nodeBg" ? { background: activeSheet?.colors.nodeBg, color: activeSheet?.colors.nodeText } : {}),
                        ...(depthSpec.borderWidth !== undefined ? { borderWidth: depthSpec.borderWidth } : {}),
                        ...(depthSpec.borderColor ? { borderColor: depthSpec.borderColor } : {}),
                        ...(depthSpec.radii ? { borderRadius: cssRadii(depthSpec.radii) } : {}),
                        ...(depthSpec.shadow ? { boxShadow: depthSpec.shadow } : {}),
                        ...(depthSpec.padding ? { padding: `${depthSpec.padding[0]}px ${depthSpec.padding[1]}px` } : {}),
                      } : {
                        ...(depthSpec.borderWidth !== undefined && !onLineIds.has(n.id) ? { borderWidth: depthSpec.borderWidth } : {}),
                        ...(depthSpec.borderColor && !onLineIds.has(n.id) ? { borderColor: depthSpec.borderColor } : {}),
                        ...(depthSpec.radii && !onLineIds.has(n.id) ? { borderRadius: cssRadii(depthSpec.radii) } : {}),
                        ...(depthSpec.shadow && !onLineIds.has(n.id) ? { boxShadow: depthSpec.shadow } : {}),
                        ...(depthSpec.padding && !onLineIds.has(n.id) ? { padding: `${depthSpec.padding[0]}px ${depthSpec.padding[1]}px` } : {}),
                      };
                      const selUnderline = branchStyle.selectionUnderline && activePreset.colors.selectionColor && !presentation && multi.includes(n.id) && onLineIds.has(n.id) ? { textDecorationLine: "underline" as const, textDecorationColor: activePreset.colors.selectionColor, textDecorationThickness: "3px", textDecorationSkipInk: "none" as const } : {};
                      const selRing = activePreset.colors.selectionColor && branchStyle.selectionUnderline && !presentation && multi.includes(n.id) && onLineIds.has(n.id) ? {} : activePreset.colors.selectionColor && !presentation && multi.includes(n.id) ? {
                        outline: `${activePreset.colors.selectionRing?.width ?? 2}px solid ${activePreset.colors.selectionColor}`,
                        ...(activePreset.colors.selectionRing?.glow ? { boxShadow: `0 0 8px ${activePreset.colors.selectionRing.glowColor ?? activePreset.colors.selectionColor}` } : {}),
                        ...(activePreset.colors.selectionRing?.doubleRing ? { boxShadow: `0 0 0 2px ${activePreset.colors.selectionColor}, 0 0 0 4px ${activePreset.colors.selectionRing.outerColor ?? activePreset.colors.nodeBg}` } : {}),
                      } : {};
                      // Grill2 minimap exclusion: a node whose screen rect would
                      // fall under the fixed minimap card is hidden (still in
                      // the model/minimap) until the user pans it clear.
                      const underMinimap = !!minimap && editing !== n.id && rectIntersects(
                        { x: minimap.mgn.x + p.x * zoomLevel - stageView.x, y: minimap.mgn.y + p.y * zoomLevel - stageView.y, width: sz.width * zoomLevel, height: sz.height * zoomLevel },
                        minimap.rect,
                      );
                      // ADR 0128: subtitle on solid fill = title@90% (red falls back to 100%).
                      const steamSub = branchStyle.subTitle90 && !onLineIds.has(n.id) ? subOnFillColor(n.parent === 0 && activePreset.rootSolid ? activePreset.rootSolid.text : (sheetAssigns?.get(n.id)?.text ?? activePreset.colors.nodeText), n.parent === 0 && activePreset.rootSolid ? activePreset.rootSolid.bg : (sheetAssigns?.get(n.id)?.bg ?? activePreset.colors.nodeBg)) : undefined;
                      return (
                        <div
                          key={n.id}
                          data-preset={activePreset.id}
                          data-node-id={n.id}
                          data-branch-role={branchRoles.get(n.id) ?? "in"}
                          data-topic-color={normalizeTopicColor(n.color)}
                          data-node-role={nodeRole(n, displayMap)}
                          data-minimap-occluded={underMinimap || undefined}
                          tabIndex={branchRoles.get(n.id) === "out" ? -1 : 0}
                          aria-hidden={branchRoles.get(n.id) === "out" || undefined}
                          role="button"
                          title={textOf(n)}
                          aria-label={n.color && n.color !== "neutral" ? `${textOf(n)} (${t.topicColor}: ${topicColorLabels[n.color]})` : textOf(n)}
                          className={[
                            "km-node",
                            mode !== "free" ? "auto" : "",
                            mode !== "free" && branchStyle.subtitleWrap2 ? "km-node--subwrap" : "",
                            n.parent === 0 ? "root" : "",
                            n.parent === 0 && branchStyle.orbRoot && branchStyle.orbDiameter && sz.width === branchStyle.orbDiameter && sz.height === branchStyle.orbDiameter ? "km-node--orb" : "",
                            effectiveShape(n, activePreset.defaultShape) === "rect" ? "km-node--rect" : effectiveShape(n, activePreset.defaultShape) === "pill" ? "km-node--pill" : "",
                            n.image ? "km-node--with-image" : "",
                            onLineIds.has(n.id) ? "km-node--on-line" : "",
                            branchRoles.get(n.id) === "out" ? "branch-out" : branchRoles.get(n.id) === "ancestor" ? "branch-ancestor" : "",
                            !presentation && multi.includes(n.id) ? "sel" : "",
                            topicColorFilter && topicColorDimmedIds(map, topicColorFilter).has(n.id) ? "color-dim" : "",
                            presentation && n.id === presentTopicId ? "present-target" : "",
                            presentation && presentTopicId !== null && !presentAtEnd && n.id !== presentTopicId ? "present-dim" : "",
                            editing === n.id ? "editing" : "",
                            drag && drag.moved && drag.ids.includes(n.id) ? "km-dragging" : "",
                            linkFrom !== null && n.id !== linkFrom ? "tg" : "",
                          ]
                            .filter(Boolean)
                            .join(" ")}
                          style={{
                            left: p.x, top: p.y, width: sz.width, minHeight: sz.height,
                            ...(underMinimap ? { visibility: "hidden" as const } : {}),
                            // ADR 0128: rotate whole node frame about centre (visual only;
                            // layout rect/hitbox unchanged). Editing keeps untilted.
                            ...(editing !== n.id && labelTiltFor(branchStyle, activePreset.id, n, depths.get(n.id) ?? 0) ? { transform: `rotate(${labelTiltFor(branchStyle, activePreset.id, n, depths.get(n.id) ?? 0)}deg)`, transformOrigin: "center center" } : {}),
                            ...(activeSheet && sheetAssigns?.get(n.id)
                              ? activeSheet.mode === "fill"
                                ? { background: sheetAssigns.get(n.id)!.bg, color: sheetAssigns.get(n.id)!.text, borderColor: branchStyle.fixedLine ? activePreset.colors.line : sheetAssigns.get(n.id)!.line }
                                : activeSheet.mode === "outline"
                                  ? { background: activeSheet.colors.nodeBg, color: activeSheet.colors.nodeText, borderColor: sheetAssigns.get(n.id)!.line, borderWidth: 2 }
                                  : activeSheet.mode === "singleOutline"
                                    ? { borderColor: activeSheet.colors.line, borderWidth: 2 }
                                    : {}
                              : {}),
                            ...(onLineIds.has(n.id) ? { background: "transparent", borderColor: "transparent", color: activePreset.colors.nodeText } : {}),
                            ...(n.parent === 0 && activePreset.rootSolid ? { background: activePreset.rootSolid.bg, color: activePreset.rootSolid.text, borderColor: activePreset.rootSolid.border ?? "transparent", borderWidth: activePreset.rootSolid.borderWidth ?? 0, borderRadius: cssRadii(resolveDepthPaint(branchStyle, 0, false).radii ?? [18, 18, 6, 6]), ...(activePreset.rootSolid.shadow ? { boxShadow: activePreset.rootSolid.shadow } : {}) } : {}),
                            ...specStyle,
                            // ADR 0146: preset default Hình dạng is uniform at every level; per-topic `s` wins via effectiveShape inside presetUniformRadius. On-line leaves keep their own (transparent) paint.
                            ...(onLineIds.has(n.id) ? {} : { borderRadius: `${presetUniformRadius(sz.width, sz.height, n, activePreset.defaultShape)}px` }),
                            ...selRing, ...selUnderline,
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
                            if (editing === n.id) return; // touch path already opened it
                            if (branchRoles.get(n.id) === "out") return;
                            if (locked) {
                              noteLockAttempt();
                              return;
                            }
                            if ((e.target as HTMLElement).closest("input, textarea, button")) return;
                            beginEditTopic(n.id);
                          }}
                          onKeyDown={(e) => {
                            if (presentation) return;
                            if (e.key === "Enter" && editing === null) {
                              e.preventDefault();
                              setFbArmedId(n.id);
                              pick(n.id);
                            } else if (e.key === "F2" && editing === null) {
                              e.preventDefault();
                              e.stopPropagation();
                              beginEditTopic(n.id);
                            }
                          }}
                        >
                          {n.parent === 0 && branchStyle.rootCaps ? ([0, 1].map((i) => (
                            <span key={`cap${i}`} aria-hidden="true" style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", top: i === 0 ? -branchStyle.rootCaps!.height / 2 : undefined, bottom: i === 1 ? -branchStyle.rootCaps!.height / 2 : undefined, width: branchStyle.rootCaps!.width, height: branchStyle.rootCaps!.height, borderRadius: branchStyle.rootCaps!.radius, background: branchStyle.rootCaps!.color, pointerEvents: "none" }} />
                          ))) : null}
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
                              coarsePointer ? (
                                <>
                                  <span>{textOf(n)}</span>
                                  {createPortal(
                                    <div className="km-editmodal-scrim" role="dialog" aria-modal="true" aria-label={t.editTopic} onPointerDown={(e) => e.stopPropagation()}>
                                      <div className="km-editmodal">
                                        <NodeEditField
                                          nodeId={n.id}
                                          ariaLabel={textOf(n)}
                                          editText={editText}
                                          labels={{ addChild: t.editAddChild, addSibling: t.editAddSibling, done: t.editDone, cancel: t.cancel }}
                                          onDraftChange={(value, el) => { changeEditDraft(value); resizeEdit(el); }}
                                          onFinish={finishEdit}
                                          onCancel={() => { guardFinishing(); cancelEdit(); }}
                                          onSplit={(pos) => { guardFinishing(); splitEdit(pos); }}
                                          onCommitSibling={() => { guardFinishing(); commitEditAddSibling(null); }}
                                          onCommitChild={() => { guardFinishing(); commitEditAddChild(null); }}
                                          onIndent={() => { guardFinishing(); commitEditIndent(); }}
                                          onOutdent={() => { guardFinishing(); commitEditOutdent(); }}
                                          onLearnEdit={() => { learnHint("edit"); }}
                                          zoom={1}
                                          registerRef={(el) => { editRef.current = el; if (el) resizeEdit(el); }}
                                        />
                                      </div>
                                    </div>,
                                    document.body,
                                  )}
                                </>
                              ) : (
                              <NodeEditField
                                nodeId={n.id}
                                ariaLabel={textOf(n)}
                                editText={editText}
                                labels={{ addChild: t.editAddChild, addSibling: t.editAddSibling, done: t.editDone, cancel: t.cancel }}
                                onDraftChange={(value, el) => { changeEditDraft(value); resizeEdit(el); }}
                                onFinish={finishEdit}
                                onCancel={() => { guardFinishing(); cancelEdit(); }}
                                onSplit={(pos) => { guardFinishing(); splitEdit(pos); }}
                                onCommitSibling={() => { guardFinishing(); commitEditAddSibling(null); }}
                                onCommitChild={() => { guardFinishing(); commitEditAddChild(null); }}
                                onIndent={() => { guardFinishing(); commitEditIndent(); }}
                                onOutdent={() => { guardFinishing(); commitEditOutdent(); }}
                                onLearnEdit={() => { learnHint("edit"); }}
                                zoom={zoomLevel}
                                registerRef={(el) => { editRef.current = el; if (el) resizeEdit(el); }}
                              />
                              )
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
                                      steamSub
                                        ? { color: steamSub }
                                        : activePreset.colors.subColor
                                        ? { color: activePreset.colors.subColor, ...(mode === "free" && n.id === 1 ? { whiteSpace: "normal" as const, overflow: "visible" as const, textOverflow: "clip" as const } : {}) }
                                        : mode === "free" && n.id === 1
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
                          {!presentation && childrenOf(map, n.id).length ? (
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
                    <div className="km-minimap" data-km-minimap="" style={{ left: minimap.left, top: minimap.top, width: minimap.w }} aria-hidden="true">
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
                      style={{ left: fbLeft, top: fbTop, opacity: fbMeasured ? undefined : 0, pointerEvents: fbMeasured ? undefined : "none" }}
                      onDoubleClick={(e) => e.stopPropagation()}
                    >
                      <button className="km-float-primary" aria-label={t.child} title={`${t.child} (Tab)`} disabled={locked} onClick={() => addChildAndEdit(sel)}>
                        <span aria-hidden="true">{"＋"}</span><span className="km-docklab">{t.floatChild}</span>
                      </button>
                      <button className="km-float-edit" aria-label={t.outlineEditTopic} title={t.outlineEditTopic} disabled={locked} onClick={() => beginEditTopic(sel)}>
                        <span aria-hidden="true">{"✎"}</span><span className="km-docklab">{t.floatEdit}</span>
                      </button>
                      <button className="km-float-detail" aria-label={t.openRail} title={t.openRail} onClick={() => openRail()}>
                        <span aria-hidden="true">{"☰"}</span><span className="km-docklab">{t.floatDetail}</span>
                      </button>
                      {selTopic.id !== 1 ? (
                        <>
                          <button
                            className={(focusedBranchId === sel ? "on " : "") + "km-float-focus"}
                            aria-pressed={focusedBranchId === sel}
                            aria-label={t.branchFocus}
                            title={`${t.branchFocus} (F)`}
                            onClick={() => toggleBranchFocus(sel)}
                          >
                            <span aria-hidden="true">{"◎"}</span><span className="km-docklab">{t.branchFocus}</span>
                          </button>
                          {!narrow480 ? (
                          <button aria-label={t.sibling} title={`${t.sibling} (Enter)`} disabled={locked} onClick={() => addSiblingAndEdit(sel)}>
                            <span aria-hidden="true">{"⊕"}</span><span className="km-docklab">{t.floatSibling}</span>
                          </button>
                          ) : null}
                          <button
                            className={(selTopic.done !== null ? "on " : "") + "km-float-done"}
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
                              <span aria-hidden="true">{"⋯"}</span><span className="km-docklab">{t.moreActions}</span>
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
                                    editTopic: () => beginEditTopic(sel),
                                    delete: () => requestDeleteSelected(),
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
                                    noneLabel={shapeDefaultLabel}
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
                        top: Math.max(8, ctxMenu.y),
                        zIndex: 80,
                      }}
                    >
                      <button className="km-popscrim" aria-label={t.moreActions} onClick={closeCtxMenu} />
                      <div className="km-pop km-tbpop km-ctxpop" style={{ position: "relative" }}>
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
                            editTopic: () => beginEditTopic(ctxMenu.id),
                            delete: () => requestDeleteSelected(),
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
                        top: Math.max(8, emptyCtxMenu.y),
                        zIndex: 80,
                      }}
                    >
                      <button className="km-popscrim" aria-label={t.moreActions} onClick={closeEmptyCtxMenu} />
                      <div className="km-pop km-tbpop km-ctxpop" style={{ position: "relative" }}>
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
                          .replace("{n}", String(presentationStepCounter(presentation.steps, presentIndex).current))
                          .replace("{total}", String(presentationStepCounter(presentation.steps, presentIndex).total))}
                      </span>
                      <span>
                        {presentation.scopeKind === "whole" || presentation.scopeRootId === null
                          ? (presentTopicId !== null
                              ? t.presentStepTopic.replace("{name}", getTopic(presentation.snapshotState, presentTopicId)?.text[presentation.lang] ?? getTopic(presentation.snapshotState, presentTopicId)?.text[presentation.snapshotState.langs[0]] ?? "")
                              : t.presentScopeWhole)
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
                      aria-valuemax={presentationStepCounter(presentation.steps, presentIndex).total}
                      aria-valuenow={presentationStepCounter(presentation.steps, presentIndex).current}
                      aria-label={t.present}
                    >
                      <span style={{ width: `${Math.round((presentationStepCounter(presentation.steps, presentIndex).current / presentationStepCounter(presentation.steps, presentIndex).total) * 100)}%` }} />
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
                        {presentAtLastBranch ? <span className="km-easy-label" role="status">{t.presentLastBranchReason}</span> : null}
                      </button>
                      <button
                        type="button"
                        aria-pressed={presentNotesOn}
                        title={presentNotesText ? t.presentNotes : `${t.presentNotes} — ${t.presentNoNote}`}
                        aria-label={presentNotesText ? t.presentNotes : `${t.presentNotes}. ${t.presentNoNote}`}
                        onClick={() => setPresentNotesOn((v) => !v)}
                      >
                        <span aria-hidden="true">{"☰"}</span>
                        <span className="km-easy-label">{`${t.presentNotes} · ${presentNotesOn ? t.featureOn : t.featureOff}`}</span>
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
                        className="km-present-exit"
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
                onJump={(id) => { closeRail(); goToTopic(id); }}
                onResultJump={goToSearchResult}
                hiddenByDetailLabel={t.hiddenByDetail}
                hiddenSearchLabel={t.hiddenSearchMatches}
                expandDetailLabel={t.expandDetailOne}
                onExpandDetail={() => trackLevelChange(Math.min(3, maxLevel + 1))}
                showAllLevelsLabel={t.showAllLevels}
                onShowAllLevels={() => trackLevelChange(3)}
                childCountLabel={t.outlineChildCount}
                collapseBranchLabel={t.outlineCollapseBranch}
                expandBranchLabel={t.outlineExpandBranch}
                collapseBranchShort={t.outlineCollapseShort}
                expandBranchShort={t.outlineExpandShort}
                showDefinitionsLabel={t.outlineShowDefinitions} showDefOnLabel={t.outlineStateOn} showDefOffLabel={t.outlineStateOff}
                definitionLabel={t.definition}
                srLabelTemplate={t.outlineSrLabel}
                taskDoneLabel={t.outlineTaskDone}
                taskUndoneLabel={t.outlineTaskUndone}
                hasDefinitionLabel={t.outlineHasDefinition}
                hasImageLabel={t.outlineHasImage}
                hasAttachmentLabel={t.outlineHasAttachment}
                definitionOf={(topic) => topic.def[curLang]?.trim() || topic.def[map.langs[0]]?.trim() || ""}
                onToggleBranch={sharedMap || locked ? undefined : (id, collapsed) => { const topic = getTopic(map, id); if (topic) commit(setCollapsed(map, id, collapsed)); }}
                editTopicLabel={t.outlineEditTopic}
                keysHint={t.outlineKeysHint}
                outlineHint={activeHint?.id === "outline" && candidate?.sig === activeHint.sig && !focusMode ? (
                  <div className="km-smartchip km-smartchip-outline" data-hint-id="outline" role="status">
                    <span>{t.hintOutline}</span>
                    <button type="button" aria-label={t.dismissHint} onClick={() => dismissHint("outline")}>{"×"}</button>
                  </div>
                ) : null}
                searchResultsLabel={t.outlineSearchResults}
                selectedTopicLabel={t.outlineSelectedTopic}
                selectedId={sel}
                locked={locked || !!sharedMap}
                readOnly={!!sharedMap}
                onSelect={pick}
                onRename={sharedMap ? undefined : (id, value) => { const v = value.trim(); const cur = getTopic(map, id); if (cur && v && v !== textOf(cur)) commit(setText(map, id, curLang, v)); }}
                onAddSibling={sharedMap ? undefined : (id, value) => { if (locked || id === 1) return -1; const v = value.trim(); const base = v ? setText(map, id, curLang, v) : map; const r = addSibling(base, id, curLang); if (r.id < 0) return -1; commit(r.state); return r.id; }}
                onSplit={sharedMap ? undefined : (id, value, pos) => { if (locked || id === 1) return -1; const r = splitTopicAt(map, id, curLang, value, pos); if (r.id < 0) return -1; commit(r.state); return r.id; }}
                onMergePrevious={sharedMap ? undefined : (id, value) => { if (locked || id === 1) return null; const r = mergeOutlineWithPrevious(map, id, curLang, value); if (!r) return null; commit(r.state); return { id: r.id, text: r.text, cursor: r.cursor }; }}
                onBatchRemove={sharedMap ? undefined : (ids) => { if (!locked) commit(removeTopics(map, ids)); }}
                onBatchSetDone={sharedMap ? undefined : (ids, done) => { if (!locked) commit(setDoneForTopics(map, ids, done)); }}
                multiSelectedLabel={t.outlineMultiSelected}
                multiDeleteLabel={t.outlineMultiDelete}
                multiDoneLabel={t.outlineMultiDone}
                keptPreviousLabel={t.outlineKeptPreviousText}
                onAddChild={sharedMap ? undefined : (id, value) => { if (locked) return -1; const v = value.trim(); const base = v ? setText(map, id, curLang, v) : map; const r = addTopic(base, id, curLang, undefined, null); if (r.id < 0) return -1; commit(r.state); return r.id; }}
                onIndent={sharedMap ? undefined : (id, value) => { if (locked) return false; const par = outlineIndentParentId(map, id); if (par === null) return false; const v = value.trim(); const base = v ? setText(map, id, curLang, v) : map; commit(moveTopic(base, id, par)); return true; }}
                onOutdent={sharedMap ? undefined : (id, value) => { if (locked) return false; const par = outlineOutdentParentId(map, id); if (par === null) return false; const v = value.trim(); const base = v ? setText(map, id, curLang, v) : map; commit(moveTopic(base, id, par)); return true; }}
                onMove={sharedMap ? undefined : (id, targetId) => { if (locked) return; const topic = getTopic(map, id); const target = getTopic(map, targetId); if (topic && target && topic.parent !== target.parent) { setPendingMoveConfirm({ topicName: textOf(topic), targetName: textOf(target), kind: "outline", id, targetId }); learnHint("grip"); return; } commit(applyOutlineDrop(map, id, targetId)); learnHint("grip"); }}
                onEditStart={() => learnHint("doubletap")}
                onGripEngage={() => bumpGripSeq()}
                lockedNote={t.blockedLockedNote}
                blockedLockedReason={t.blockedLockedReason}
                blockedFilteredReason={t.blockedFilteredReason}
                filteredHint={t.outlineFilteredHint}
                editHint={t.outlineEditHint}
                editTouchHint={t.outlineEditTouchHint}
                touchKeysHint={t.outlineTouchKeysHint}
                splitTopicLabel={t.splitTopicShort}
                filteredCountLabel={t.outlineFilteredCount}
                filteredDueOrderLabel={t.outlineFilteredDueOrder}
                editAddChildLabel={t.editAddChild}
                editAddSiblingLabel={t.editAddSibling}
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
                onMoveStep={sharedMap ? undefined : (id, dir) => { if (!locked) { const next = outlineMoveByStep(map, id, dir); if (next !== map) commit(next); } }}
                onUndoMove={sharedMap ? undefined : () => { if (!locked) undo(); }}
                iconLabels={iconLabels}
                externalLinkLabel={t.openExternalLink}
                colorFilter={topicColorFilter}
                onColorFilter={setTopicColorFilter}
                colorLabels={topicColorLabels}
                allColorLabel={t.topicColorAll}
                imageUrls={imageUrls}
                imageMissingLabel={t.outlineImageMissing}
                onExportOutlinePdf={sharedMap ? undefined : exportOutlinePdf}
                outlinePdfLabel={t.outlinePdfExport} outlineToolsLabel={t.outlineToolsLabel}
                outlinePdfIncludeDefLabel={t.outlinePdfIncludeDef}
                outlinePdfIncludeColorLabel={t.outlinePdfIncludeColor}
                dueLabels={{ today: t.dueToday, overdue1: t.dueOverdue1, overdue: t.dueOverdueDays, in1: t.dueIn1, inDays: t.dueInDays, done: t.dueDone, milestone: t.dueMilestone, recurDaily: t.rptDaily, recurWeekly: t.rptWeekly, recurMonthly: t.rptMonthly }}
              />
            )}

          </div>

          {railShown ? (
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
              { id: "webmcp", label: t.webmcpTitle, pressed: webmcpEnabled, onToggle: () => setWebmcpOn(!webmcpEnabled) },
              { id: "due", label: t.dueTitle, desc: t.dueOpenOnlyNote, pressed: enabledFeatures.has(DUE_MANIFEST.id), onToggle: () => { const on = !enabledFeatures.has(DUE_MANIFEST.id); try { window.localStorage.setItem(DUE_MANIFEST.storageNamespace, JSON.stringify({ enabled: on })); } catch {} void toggleFeature(DUE_MANIFEST); } },
            ]}
            studyLoadError={featureLoadError ? t.packageLoadError.replace("{name}", getFeatureManifest(featureLoadError.id)?.name[ui] ?? featureLoadError.id) : null}
            onStudyRetry={() => { const m = featureLoadError ? getFeatureManifest(featureLoadError.id) : null; if (m) void loadFeature(m).then((ok) => { if (ok && m.ports.includes("ui.openPanel")) { setPanelFeatureId(m.id); setPomodoroPanelOpen(true); } }); }}
            definitionOtherLang={selected && !(selected.def[curLang] ?? "").trim() ? (map.langs.find((l) => l !== curLang && (selected.def[l] ?? "").trim()) ?? null) : null}
            definitionOtherLangName={(() => { const other = selected && !(selected.def[curLang] ?? "").trim() ? map.langs.find((l) => l !== curLang && (selected.def[l] ?? "").trim()) : undefined; if (!other) return null; return ui === "vi" ? (other === "vi" ? "tiếng Việt" : other === "en" ? "tiếng Anh" : other) : (other === "vi" ? "Vietnamese" : other === "en" ? "English" : other); })()}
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
            langs={[...new Set([...map.langs, "vi", "en"])]}
            rows={asideRows}
            onLevelChange={(level) => {
              if (selected) commit(setLevel(map, selected.id, level));
            }}
            onDefinitionFocus={() => {
              setDefFocused(true);
              beginDefinitionEditSession();
              if (narrow) setSheetStop("expanded");
            }}
            onDefinitionBlur={() => {
              setDefFocused(false);
              endDefinitionEditSession();
            }}
            onDefinitionKeyDown={(e) => {
              if (e.key === "Escape") {
                e.preventDefault();
                e.stopPropagation();
                e.currentTarget.blur();
              }
            }}
            onDefinitionChange={(value) => {
              if (selected) changeDefinitionDraft(value);
            }}
            onLangChange={(lang) => { if (!locked && !map.langs.includes(lang)) commit(addLang(map, lang)); setCurLang(lang); }}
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
            shapeDefaultLabel={shapeDefaultLabel}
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
      {pendingMoveConfirm ? (
        <div className="km-helpwrap">
          <button className="km-helpscrim" aria-label={t.cancel} onClick={() => setPendingMoveConfirm(null)} />
          <div className="km-help km-confirm" role="alertdialog" aria-modal="true" aria-label={t.moveConfirmTitle} data-testid="move-confirm-dialog">
            <b>{t.moveConfirmTitle}</b>
            <p>{t.moveConfirmBody.replace("{topic}", pendingMoveConfirm.topicName).replace("{target}", pendingMoveConfirm.targetName)}</p>
            <div className="km-confirmrow">
              <button autoFocus onClick={() => setPendingMoveConfirm(null)}>{t.cancel}</button>
              <button onClick={() => { const pm = pendingMoveConfirm; setPendingMoveConfirm(null); if (pm.kind === "canvas") { applyDropSession(pm.drop); } else { commit(applyOutlineDrop(map, pm.id, pm.targetId)); } }}>{t.confirmBtn}</button>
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
          <span className="km-guidefab-lab">{t.guideShort}</span>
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
          driveState={effectiveSyncMode === "oauth" ? driveFlow : undefined}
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
      {migrationNotice ? (
        <div className="km-toast" role="status" data-testid="stylesheet-migrated">
          <span>{t.stylesheetMigratedTitle}: {t.stylesheetMigrated.replace("{old}", migrationNotice.oldName).replace("{preset}", ui === "vi" ? (builtinStylesheetById(migrationNotice.presetId)?.nameVi ?? "") : (builtinStylesheetById(migrationNotice.presetId)?.nameEn ?? ""))}</span>
          <button type="button" style={{ minHeight: 48 }} onClick={() => dismissMigrationNotice()}>{t.cancel}</button>
        </div>
      ) : null}
      {moveToast && !focusMode ? (
        <div className="km-toast" role="status" data-move-toast="true">
          <span>{t.movedUndo}</span>
          <button type="button" style={{ minHeight: 48 }} onClick={() => { undo(); setMoveToast(false); }}>{t.undone}</button>
        </div>
      ) : null}
      {webmcpToast !== null && !focusMode ? (
        <div className="km-toast" role="status" data-testid="webmcp-toast">
          <span>{t.webmcpChanged.replace("{n}", String(webmcpToast))} (Ctrl+Z)</span>
          <button type="button" style={{ minHeight: 48 }} onClick={() => { undo(); setWebmcpToast(null); }}>{t.undone}</button>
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
      {recentChangesOpen && onboardingSettled && !guideOpen && !libOpen && !railShown && !themeModalOpen && !exportOpen && !paletteOpen && !frOpen && !ctxMenuOpen && !emptyCtxOpen && !iconPopOpen && !shapePopOpen && !tbMenuOpen && !moreOpen && !displayOpen && !dockZoomOpen && !presentation ? (
        <RecentChangesDialog t={t} lang={ui} version={recentChangesVersion} build={recentChangesBuild} onClose={closeRecentChanges} />
      ) : null}
      {themeModalOpen ? (
          <ThemePickerModal
            t={t}
            ui={ui}
            theme={theme}
            themeAutoLabel={themeAutoLabel}
            presetId={presetId}
            onSetTheme={setTheme}
            onChoosePreset={choosePresetWithNormalization}
            onClose={() => setThemeModalOpen(false)}
          />
        ) : null}
      {exportOpen ? (
          <ExportDialog
            t={t}
            onClose={() => setExportOpen(false)}
            actions={[
              { testid: "export-png", label: t.exportPng, run: () => void exportPng() },
              { testid: "export-pdf", label: t.exportPdf, run: () => void exportPdf() },
              { testid: "export-opml", label: t.exportOpml, run: () => exportOpml() },
              { testid: "export-map-file", label: t.expFile, run: () => exportJsonFile() },
              { testid: "export-share-page", label: t.sharePage, hint: t.sharePageHint, run: () => void exportSharePage() },
              { testid: "export-publish-page", label: t.publishPage, hint: t.publishPageHint, run: () => void exportPublishPage() },
            ]}
          />
        ) : null}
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
      {shareSavedNotice ? (<div className="km-savedchip" role="status" data-testid="share-saved-notice">{t.shareSaved}</div>) : null}
      {savedChip && easyRead && !shareLinkOpen ? (
        <div className="km-savedchip" role="status">
          {t.saved}
        </div>
      ) : null}
      {pdfError && !focusMode ? (
        <div className="km-smartchip" role="status">
          <span>{pdfError}</span>
        </div>
      ) : null}
      {/* ADR 0138 §2: onboarding yields under any user-opened sheet/menu/popover
          (detail sheet, ⋯ menu, library, palette, IO, guide, node menus) —
          the user can act on that layer immediately; onboarding returns
          untouched once the layer closes. */}
      {obActive && !railShown && !libOpen && !moreOpen && !tbMenuOpen && !paletteOpen && !ioOpen && !guideOpen && !ctxMenuOpen && !emptyCtxOpen && !iconPopOpen && !shapePopOpen && !dockZoomOpen && !displayOpen && !recentChangesOpen ? (
        <OnboardingCard
          state={obState}
          t={t}
          lang={ui}
          mismatch={stylesheetMismatch}
          collapsed={obCollapsed}
          onCollapsedChange={setObCollapsedPersisted}
          onEvent={(ev) => void runObEvent(ev)}
          onPickEasy={() => setEasyRead(true)}
        />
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
      <HintBanner
        activeHint={obActive ? null : activeHint}
        candidateSig={candidate?.sig ?? null}
        focusMode={focusMode}
        suppressForSampleChild={false}
        t={t}
        onDismiss={dismissHint}
      />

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
        clean={cleanMode}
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
        onZoom100={() => zoomKeepingCenter(1)}
        onFit={fitZoom}
        onRoot={centreRoot}
        rootDisabledReason={rootAtCenter ? t.rootCentered : undefined}
        collapsed={dockCollapsed}
        onCollapsedChange={setDockCollapsed}
        wide900={!narrow}
        dockPlan={chromeFull.dock}
        zoomLevel={zoomLevel}
        onGuide={() => setGuideOpen((v) => !v)}
        guideOpen={guideOpen}
      />
      {historyOpen && HistoryPanelComp ? (
        <HistoryPanelComp t={t} session={session} mapName={active.name} persistFailed={histPersistFailed} onJump={jumpHistory}
          onTrim={trimHistory}
          onClear={clearHistory}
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
