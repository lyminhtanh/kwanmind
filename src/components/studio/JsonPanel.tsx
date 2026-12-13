import { useEffect, useRef, useState } from "react";
import {childrenOf} from "@/lib/tree";
import {mapTitle} from "@/lib/sample";
import type { MapState } from "@/lib/types";
import {parseMindmapTextDetailed} from "@/lib/parse";
import {rootsOf} from "@/lib/tree";
import type { PreviewLine } from "@/lib/templates/templates";
import { TreePreview } from "./TreePreview";
import { forgetShareLink, isShareEntryExpired, loadShareList, type ShareListEntry } from "@/lib/share-list";
import type { StudioStrings, UiLang } from "./strings";

export interface CloudPanelInfo {
  /** File System Access picker support (the FSA backend). */
  supported: boolean;
  fileName: string | null;
  dirty: boolean;
  backend?: "fsa" | "drive" | "folder" | null;
  /** The Google Drive backend is built with a client ID. */
  driveConfigured?: boolean;
  /** ADR 0090 Dec.5: Drive file differs from this device's trace. */
  newerOnCloud?: boolean;
  /** ADR 0050: effective sync mode for this device/host. */
  syncMode?: "folder" | "oauth";
  folderSupport?: boolean;
  syncFolderName?: string | null;
  oauthAvailable?: boolean;
  folderSyncFailed?: boolean;
}

interface Props {
  t: StudioStrings;
  ui: UiLang;
  text: string;
  msg: string;
  err: boolean;
  onTextChange: (value: string) => void;
  onImport: () => void;
  onExport: () => void;
  /** Primary export: downloads the map as a .json file (same JSON, no format change). */
  onExportFile?: () => void;
  onCopy: () => void;
  onReset: () => void;
  onFile: (file: File) => void;
  cloud?: CloudPanelInfo;
  onSaveCloud?: () => void;
  onSaveToDrive?: () => void;
  onChooseSyncFolder?: () => void;
  onSyncModeChange?: (mode: "folder" | "oauth") => void;
  onUnlinkCloud?: () => void;
  /** ADR 0090 slice: Drive files not yet linked on this device; import is per-file explicit. */
  cloudDiscover?: { candidates: { id: string; name: string; modifiedTime: string; match?: string }[]; scanning: boolean; scanned: boolean; onScan: () => void; onImport: (id: string) => void };
  onExportOpml?: () => void;
  onImportOpmlFile?: (file: File) => void;
  onShareLink?: () => void;
  onSharePage?: () => void;
  /** Pre-flight share-link estimate (ADR 0037): set only when over the cap. */
  shareOver?: { length: number; overBy: number; max: number } | null;
  /** Sender-chosen share-link expiry in days (ADR 0093): 0 = never (default). */
  shareExpiryDays?: 0 | 1 | 7 | 30;
  onShareExpiryChange?: (days: 0 | 1 | 7 | 30) => void;
  /** ADR 0093 Decision 3: bump after creating a link so the local list reloads. */
  shareListVersion?: number;
  onPublishPage?: () => void;
  /** Map name shown as a badge in the modal header (ADR 0064 amend). */
  mapName?: string;
  /** Close the modal: backdrop, header/footer "Đóng"; Esc is handled by the parent ioOpen handler. */
  onClose?: () => void;
  onSaveExternalAi?: (raw: string, folderId: string | null) => boolean;
  /** Thư mục Thư viện sẵn có để chọn nơi lưu Bản đồ AI ngoài (mặc định gốc). */
  extAiFolders?: { id: string; name: string }[];
  /** Tên Bản đồ Thư viện hiện có (kèm thư mục) để cảnh báo trùng tên trong preview. */
  extAiEntries?: { name: string; folderId: string | null }[];
  /** ADR 0074 Phase 1: coach entry at dead ends (share too-large, disabled save). */
  onAskAssistant?: (topic: string) => void;
  multiLang?: boolean;
  /** Tab shown on open: the Cloud header entry opens on "cloud" so the rail
   * highlight (aria-current) always matches the visible card. */
  initialTab?: TabId;
}

type TabId = "file" | "cloud" | "opml" | "share" | "extai";

export function JsonPanel({
  t,
  ui,
  text,
  msg,
  err,
  onTextChange,
  onImport,
  onExport,
  onExportFile,
  onCopy,
  onReset,
  onFile,
  cloud,
  onSaveCloud,
  onSaveToDrive,
  onChooseSyncFolder,
  onSyncModeChange,
  onUnlinkCloud,
  cloudDiscover,
  onExportOpml,
  onImportOpmlFile,
  onShareLink,
  onSharePage,
  shareOver,
  shareExpiryDays = 0,
  onShareExpiryChange,
  shareListVersion,
  onPublishPage,
  mapName,
  onClose,
  onSaveExternalAi,
  extAiFolders,
  extAiEntries,
  onAskAssistant,
  multiLang,
  initialTab,
}: Props) {
  const opmlFileRef = useRef<HTMLInputElement | null>(null);
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const extFileRef = useRef<HTMLInputElement | null>(null);
  const [extRaw, setExtRaw] = useState("");
  // ADR 0093 Decision 3: links created on this device (localStorage only).
  const [shareList, setShareList] = useState<ShareListEntry[]>(() => loadShareList());
  const [shareNow] = useState(() => Date.now());
  const [shareListVer, setShareListVer] = useState(shareListVersion ?? 0);
  const [newLinkId, setNewLinkId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [removeArmId, setRemoveArmId] = useState<string | null>(null);
  const newLinkRef = useRef<HTMLTextAreaElement | null>(null);
  if (shareListVer !== (shareListVersion ?? 0)) {
    setShareListVer(shareListVersion ?? 0);
    const list = loadShareList();
    setShareList(list);
    setNewLinkId(list[0]?.id ?? null);
    setCopiedId(list[0]?.id ?? null);
    setRemoveArmId(null);
  }
  useEffect(() => {
    if (newLinkId) newLinkRef.current?.scrollIntoView({ block: "nearest" });
  }, [newLinkId]);
  const [extPreview, setExtPreview] = useState<string | null>(null);
  const [extPreviewLines, setExtPreviewLines] = useState<{ lines: PreviewLine[]; total: number } | null>(null);
  const [extError, setExtError] = useState<string | null>(null);
  const [extFolderId, setExtFolderId] = useState<string>("");
  const [extPreviewName, setExtPreviewName] = useState<string | null>(null);
  const [discoverArmId, setDiscoverArmId] = useState<string | null>(null);
  const [promptLang, setPromptLang] = useState<UiLang>(ui);
  const [promptCopied, setPromptCopied] = useState(false);
  const [promptText, setPromptText] = useState("");
  const [promptCopyFailed, setPromptCopyFailed] = useState(false);
  const [extOpen, setExtOpen] = useState(false);
  const flattenStatePreview = (state: MapState, cap = 20) => {
    const lines: PreviewLine[] = [];
    const walk = (id: number, depth: number) => {
      const node = state.nodes.find((n) => n.id === id);
      if (!node) return;
      if (lines.length < cap) {
        const text = node.text[ui] || node.text.vi || node.text.en || Object.values(node.text)[0] || "";
        lines.push({ text, depth });
      }
      for (const c of childrenOf(state, id)) walk(c.id, depth + 1);
    };
    for (const r of rootsOf(state)) walk(r.id, 0);
    return { lines, total: state.nodes.length };
  };
  const previewExternal = (raw: string) => {
    if (!raw.trim()) {
      setExtOpen(true);
      setExtPreview(null);
      setExtPreviewName(null);
      setExtPreviewLines(null);
      setExtError(t.extAiNeedPaste);
      return;
    }
    try {
      const { state } = parseMindmapTextDetailed(raw);
      setExtPreview(t.extAiPreviewOk.replace("{name}", mapTitle(state)));
      setExtPreviewName(mapTitle(state));
      setExtPreviewLines(flattenStatePreview(state));
      setExtError(null);
    } catch (err) {
      setExtPreview(null);
      setExtPreviewName(null);
      setExtPreviewLines(null);
      setExtError(t.extAiInvalid.replace("{detail}", err instanceof Error ? err.message : String(err)) + " " + t.extAiInvalidHelp);
    }
  };
  const copyPrompt = async () => {
    try {
      const res = await fetch(`${base}/prompts/prompt-${promptLang}.txt`);
      if (!res.ok) throw new Error(String(res.status));
      const text = await res.text();
      setPromptText(text);
      try {
        await navigator.clipboard.writeText(text);
        setPromptCopied(true);
        setPromptCopyFailed(false);
      } catch {
        setPromptCopied(false);
        setPromptCopyFailed(true);
      }
    } catch {
      setPromptCopied(false);
      setPromptCopyFailed(true);
    }
  };
  const jsonFileRef = useRef<HTMLInputElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const [tab, setTab] = useState<TabId>(initialTab ?? "file");
  const [pasteOpen, setPasteOpen] = useState(false);
  const [resetArmed, setResetArmed] = useState(false);
  const [jsonFileName, setJsonFileName] = useState<string | null>(null);
  const [opmlFileName, setOpmlFileName] = useState<string | null>(null);
  // External text (Export / Copy / share link / file import) opens the box so
  // the result is visible; the handlers below work from the closed state too.
  const [prevText, setPrevText] = useState(text);
  if (text !== prevText) {
    setPrevText(text);
    if (text) setPasteOpen(true);
  }
  const withPaste = (fn: () => void) => () => {
    setPasteOpen(true);
    fn();
  };
  // Modal a11y (ADR 0064 amend): focus lands inside on open; Tab is trapped.
  // Esc keeps using the parent's single ioOpen handler; the parent returns
  // focus to the trigger (focusCloudBtn) when it closes via onClose/Esc.
  useEffect(() => {
    closeBtnRef.current?.focus();
  }, []);
  const trapTab = (e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !dialogRef.current) return;
    const els = Array.from(
      dialogRef.current.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((el) => el.offsetParent !== null || el === document.activeElement);
    if (!els.length) return;
    const first = els[0];
    const last = els[els.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const tabs: { id: TabId; label: string }[] = [
    { id: "file", label: t.ioCardFile },
    ...(onSaveExternalAi ? [{ id: "extai" as TabId, label: t.extAiCard }] : []),
    ...(cloud ? [{ id: "cloud" as TabId, label: t.ioCardCloud }] : []),
    { id: "opml", label: t.ioCardOpml },
    ...(onShareLink ? [{ id: "share" as TabId, label: t.ioCardShare }] : []),
  ];
  const activeTab = tabs.some((x) => x.id === tab) ? tab : "file";

  // Footer primary repeats only the dominant action of the active tab; every
  // action also stays in the detail panel (ADR 0064 amend, decision 2).
  // Drive save from the panel can open the guide Drive card (no token yet):
  // close the modal first so the card is not hidden behind the scrim.
  const driveSave = () => {
    onClose?.();
    onSaveToDrive?.();
  };
  const primary: { label: string; run: () => void } | null =
    activeTab === "file"
      ? null
        : activeTab === "cloud" && cloud?.fileName && onSaveCloud
          ? { label: t.saveToCloud, run: onSaveCloud }
          : activeTab === "opml" && onExportOpml
          ? { label: t.exportOpml, run: onExportOpml }
          : null;

  const extDestFolderId = extFolderId === "" ? null : extFolderId;
  const extDuplicate = extPreviewName && extAiEntries?.some((e) => e.name.trim().toLowerCase() === extPreviewName.trim().toLowerCase() && (e.folderId ?? null) === extDestFolderId)
    ? t.extAiDuplicateWarn.replace("{name}", extPreviewName)
    : null;

  const filePicker = (
    label: string,
    accept: string,
    inputRef: React.RefObject<HTMLInputElement | null>,
    chosen: string | null,
    onPick: (file: File) => void,
  ) => (
    <div className="km-cloudrow">
      <button type="button" onClick={() => inputRef.current?.click()}>
        {label}
      </button>
      {chosen ? (
        <span className="km-cloudname" title={chosen}>
          {chosen}
        </span>
      ) : null}
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        hidden
        aria-label={label}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onPick(file);
          e.target.value = "";
        }}
      />
    </div>
  );

  return (
    <div className="km-helpwrap" id="km-io">
      <button
        className="km-helpscrim"
        aria-label={t.closePanel}
        onClick={() => onClose?.()}
      />
      <div
        ref={dialogRef}
        className="km-help km-iosplit"
        role="dialog"
        aria-modal="true"
        aria-label={t.ioTitle}
        onKeyDown={trapTab}
      >
        <div className="km-helphead km-iohead">
          <b>{t.ioTitle}</b>
          {mapName ? (
            <span className="km-iobadge" title={mapName}>
              {mapName}
            </span>
          ) : null}
          <button
            type="button"
            ref={closeBtnRef}
            aria-label={t.closePanel}
            onClick={() => onClose?.()}
          >
            ✕
          </button>
        </div>
        <div className="km-iobody">
          <nav className="km-iorail" aria-label={t.ioTitle}>
            {tabs.map((x) => (
              <button
                key={x.id}
                type="button"
                aria-current={activeTab === x.id ? "true" : undefined}
                onClick={() => setTab(x.id)}
              >
                {x.label}
              </button>
            ))}
          </nav>
          <div className="km-iodetail">
            {activeTab === "file" ? (
              <section className="km-iocard" aria-label={t.ioCardFile}>
                <h3 className="km-iocard-t">{t.ioCardFile}</h3>
                <div className="km-bar">
                  <button onClick={withPaste(onImport)}>{t.imp}</button>
                  <button onClick={onExportFile ?? withPaste(onExport)}>{onExportFile ? t.expFile : t.exp}</button>
                  {onExportFile ? <button onClick={withPaste(onExport)}>{t.exp}</button> : null}
                  <button onClick={withPaste(onCopy)}>{t.cp}</button>
                </div>
                {filePicker(t.orFile, ".json,application/json", jsonFileRef, jsonFileName, (f) => {
                  setJsonFileName(f.name);
                  onFile(f);
                })}
                <div>
                  <button
                    type="button"
                    aria-expanded={pasteOpen}
                    onClick={() => setPasteOpen((v) => !v)}
                  >
                    {t.pasteJson} {pasteOpen ? "▴" : "▾"}
                  </button>
                  {pasteOpen ? (
                    <textarea
                      rows={8}
                      spellCheck={false}
                      value={text}
                      onChange={(e) => onTextChange(e.target.value)}
                      placeholder={ui === "vi" ? "Dán mindmap.json vào đây" : "Paste mindmap.json here"}
                    />
                  ) : null}
                </div>
                <div className="km-iorest km-iorestart-zone">
                  <span className="km-iorest-label km-iorestart-label">{t.resetSection}</span>
                  {resetArmed ? (
                    <>
                      <p className="km-hint">{t.resetConfirm}</p>
                      <div className="km-bar">
                        <button
                          className="km-danger"
                          onClick={() => {
                            setResetArmed(false);
                            onReset();
                          }}
                        >
                          {t.resetConfirmBtn}
                        </button>
                        <button onClick={() => setResetArmed(false)}>{t.cancel}</button>
                      </div>
                    </>
                  ) : (
                    <button type="button" className="km-ioreset" onClick={() => setResetArmed(true)}>
                      {t.reset}
                    </button>
                  )}
                </div>
              </section>
            ) : null}
            {activeTab === "cloud" && cloud ? (
              <section className="km-iocard" aria-label={t.ioCardCloud}>
                <h3 className="km-iocard-t">{t.ioCardCloud}</h3>
                {cloud.syncMode === "folder" ? (
                  <>
                    <p className="km-hint" role="status">{t.folderSyncUsingFolder}</p>
                    {cloud.folderSupport === false ? (
                      <>
                        <p className="km-hint">{t.folderSyncNoFsa}</p>
                        <div className="km-cloudrow">
                          <button type="button" onClick={onExportFile ?? onExport}>{t.expFile}</button>
                          <button type="button" onClick={() => jsonFileRef.current?.click()}>{t.orFile}</button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="km-cloudrow">
                          <button type="button" onClick={onChooseSyncFolder}>{cloud.syncFolderName ? t.folderSyncRechoose : t.folderSyncChoose}</button>
                          {cloud.fileName ? <button type="button" onClick={onSaveCloud}>{t.folderSyncSaveAndLink}</button> : null}
                        </div>
                        {cloud.syncFolderName ? <p className="km-hint">{t.folderSyncChosen.replace("{name}", cloud.syncFolderName)}</p> : null}
                        {cloud.folderSyncFailed ? <p className="km-hint" role="status">{t.folderSyncLost}</p> : null}
                        <p className="km-hint">{t.folderSyncHint}</p>
                      </>
                    )}
                    {cloud.oauthAvailable ? (
                      <div className="km-cloudrow">
                        <button type="button" onClick={() => onSyncModeChange?.("oauth")}>{t.folderSyncUseDrive}</button>
                      </div>
                    ) : null}
                  </>
                ) : cloud.syncMode === "oauth" ? (
                  <>
                    <p className="km-hint" role="status">{t.folderSyncUsingDrive}</p>
                    <div className="km-cloudrow">
                      <button type="button" onClick={() => onSyncModeChange?.("folder")}>{t.folderSyncUseFolder}</button>
                    </div>
                  </>
                ) : null}
                {cloud.fileName ? (
                  <>
                  <div className="km-cloudrow">
                    <span className="km-cloudname km-cloudlinked" title={cloud.fileName}>
                      {t.cloudLinked} {cloud.fileName} · {cloud.dirty ? t.notSavedToCloud : t.savedToCloud}
                    </span>
                    <button onClick={onSaveCloud}>{t.saveToCloud}</button>
                    <button onClick={onUnlinkCloud}>{t.unlinkFile}</button>
                  </div>
                  <p className="km-hint">{t.cloudSaveNote}</p>
                  {cloud.newerOnCloud ? <p className="km-hint" role="status">{t.cloudNewerLabel}</p> : null}
                  </>
                ) : cloud.syncMode === "folder" ? null : (
                  <>
                    {cloud.supported ? (
                      <div className="km-cloudrow">
                        <button onClick={onSaveCloud}>{t.saveToCloud}</button>
                        <button onClick={driveSave}>{t.saveToDrive}</button>
                      </div>
                    ) : (
                      <div className="km-cloudrow">
                        <button onClick={driveSave}>{t.saveToDrive}</button>
                      </div>
                    )}
                    {cloud.supported ? <p className="km-hint">{t.cloudSaveNote}</p> : null}
                    <p className="km-hint">{t.cloudDriveNote} {cloud.supported ? t.driveDesktopHint : t.cloudUnsupported}</p>
                  </>
                )}
                <p className="km-hint">{t.cloudMediaNote}</p>
                {cloudDiscover && cloud.syncMode !== "folder" ? (
                  <div className="km-iorest">
                    <span className="km-iorest-label">{t.cloudDiscoverTitle}</span>
                    <div className="km-cloudrow">
                      <button type="button" onClick={cloudDiscover.onScan} disabled={cloudDiscover.scanning}>
                        {cloudDiscover.scanning ? t.cloudDiscoverScanning : t.cloudDiscoverScan}
                      </button>
                    </div>
                    {cloudDiscover.scanned && !cloudDiscover.scanning && cloudDiscover.candidates.length === 0 ? (
                      <p className="km-hint">{t.cloudDiscoverNone}</p>
                    ) : null}
                    {cloudDiscover.candidates.map((c) => (
                      <div key={c.id} className="km-cloudrow">
                        <span className="km-cloudname" title={c.name}>{c.name}{c.modifiedTime ? ` · ${c.modifiedTime.slice(0, 10)}` : ""}</span>
                        {discoverArmId === c.id ? (
                          <>
                            <span className="km-hint">{(c.match === "id8-local" ? t.cloudDiscoverManualConfirm : c.match === "id8-ambiguous" ? t.cloudDiscoverAmbiguousConfirm : t.cloudDiscoverConfirm).replace("{name}", c.name)}</span>
                            <button type="button" onClick={() => { setDiscoverArmId(null); cloudDiscover.onImport(c.id); }}>{c.match === "id8-local" ? t.cloudDiscoverManualLink : t.cloudDiscoverImport}</button>
                            <button type="button" onClick={() => setDiscoverArmId(null)}>{t.cancel}</button>
                          </>
                        ) : (
                          <button type="button" onClick={() => setDiscoverArmId(c.id)}>{c.match === "id8-local" ? t.cloudDiscoverManualLink : t.cloudDiscoverImport}</button>
                        )}
                      </div>
                    ))}
                    {cloudDiscover.candidates.length ? <p className="km-hint">{t.cloudDiscoverHint}</p> : null}
                  </div>
                ) : null}
              </section>
            ) : null}
            {activeTab === "opml" ? (
              <section className="km-iocard" aria-label={t.ioCardOpml}>
                <h3 className="km-iocard-t">{t.ioCardOpml}</h3>
                <div className="km-cloudrow">
                  <button onClick={onExportOpml}>{t.exportOpml}</button>
                </div>
                {filePicker(t.importOpml, ".opml,text/x-opml,application/xml", opmlFileRef, opmlFileName, (f) => {
                  setOpmlFileName(f.name);
                  onImportOpmlFile?.(f);
                })}
                <p className="km-hint">{t.xmindHint}</p>
                <p className="km-hint">{t.opmlLossy}</p>
                {multiLang ? <p className="km-hint">{t.exportOneLanguage}</p> : null}
              </section>
            ) : null}
      {activeTab === "extai" && onSaveExternalAi ? (
        <section className="km-iocard" aria-label={t.extAiCard}>
          <h3 className="km-iocard-t">{t.extAiCard}</h3>
          <p className="km-hint">{t.extAiLead}</p>
          <p className="km-hint">{t.extAiHint}</p>
          <div className="km-cloudrow">
            <a href={`${base}/prompts/kwanmind-map/SKILL.md`} download>
              <button type="button">{t.extAiSkill}</button>
            </a>
            <button type="button" onClick={() => void copyPrompt()}>
              {t.extAiCopyPrompt.replace("{lang}", promptLang.toUpperCase())}
            </button>
            <button
              type="button"
              onClick={() => {
                setPromptLang(promptLang === "vi" ? "en" : "vi");
                setPromptCopied(false);
                setPromptCopyFailed(false);
                setPromptText("");
              }}
            >
              {t.extAiOtherLang}
            </button>
          </div>
          {promptCopied ? <p className="km-hint ok">{t.extAiCopied}</p> : null}
          {promptCopyFailed ? (
            <>
              <p className="km-hint">{t.extAiCopyFail}</p>
              <textarea
                rows={6}
                readOnly
                spellCheck={false}
                value={promptText}
                aria-label={t.extAiPromptLabel}
                data-testid="extai-prompt-fallback"
              />
            </>
          ) : null}
          <button type="button" aria-expanded={extOpen} onClick={() => setExtOpen((v) => !v)}>
            {t.extAiPasteToggle} {extOpen ? "▴" : "▾"}
          </button>
          {extOpen ? (
          <textarea
            rows={6}
            spellCheck={false}
            value={extRaw}
            onChange={(e) => {
              setExtRaw(e.target.value);
              setExtPreview(null);
              setExtPreviewName(null);
              setExtPreviewLines(null);
              setExtError(null);
            }}
            placeholder={t.extAiPastePh}
            aria-label={t.extAiPastePh}
          />
          ) : null}
          <div className="km-cloudrow">
            <button type="button" onClick={() => previewExternal(extRaw)}>
              {t.extAiPreview}
            </button>
            <button type="button" onClick={() => extFileRef.current?.click()}>
              {t.orFile} (.json)
            </button>
            <input
              ref={extFileRef}
              type="file"
              accept=".json,application/json"
              hidden
              aria-label={t.orFile}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                const raw = await f.text();
                setExtRaw(raw);
                setExtOpen(true);
                previewExternal(raw);
              }}
            />
            <label className="km-hint">
              {t.extAiDestFolder}{" "}
              <select aria-label={t.extAiDestFolder} data-testid="extai-dest-folder" value={extFolderId} onChange={(e) => setExtFolderId(e.target.value)}>
                <option value="">{t.notInFolder}</option>
                {(extAiFolders ?? []).map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => {
                if (onSaveExternalAi(extRaw, extDestFolderId)) { setExtPreview(null); setExtPreviewName(null); setExtPreviewLines(null); }
              }}
              disabled={!extPreview}
            >
              {t.extAiSaveLib}
            </button>
          </div>
          {extPreview ? <p className="km-hint ok">{extPreview}</p> : null}
          {extDuplicate ? <p className="km-hint err" role="alert">{extDuplicate}</p> : null}
          {extPreview && extPreviewLines ? (
            <TreePreview
              testId="external-ai"
              lines={extPreviewLines.lines}
              moreLabel={
                extPreviewLines.total > extPreviewLines.lines.length
                  ? t.previewMoreTopics.replace("{n}", String(extPreviewLines.total - extPreviewLines.lines.length))
                  : undefined
              }
            />
          ) : null}
          {extError ? (
            <p className="km-hint err" role="alert">
              {extError}
            </p>
          ) : null}
          {!extPreview && onAskAssistant ? (
            <button type="button" onClick={() => onAskAssistant(ui === "vi" ? "AI ngoài lưu vào Thư viện" : "external AI save to Library")}>
              {t.askAssistant}
            </button>
          ) : null}
          <p className="km-hint">{t.extAiPrivacy}</p>
        </section>
      ) : null}
            {activeTab === "share" && onShareLink ? (
              <section className="km-iocard km-sharecard" aria-label={t.ioCardShare}>
                <h3 className="km-iocard-t">{t.ioCardShare}</h3>
                {onShareExpiryChange ? (
                  <>
                    <label className="km-hint km-sharehint" htmlFor="km-share-expiry">{t.shareExpiryLabel}</label>
                    <div className="km-cloudrow">
                      <select id="km-share-expiry" value={shareExpiryDays} onChange={(e) => onShareExpiryChange(Number(e.target.value) as 0 | 1 | 7 | 30)}>
                        <option value={0}>{t.shareExpiryNever}</option>
                        <option value={1}>{t.shareExpiry1d}</option>
                        <option value={7}>{t.shareExpiry7d}</option>
                        <option value={30}>{t.shareExpiry30d}</option>
                      </select>
                    </div>
                    <p className="km-hint km-sharehint">{t.shareExpiryNote}</p>
                  </>
                ) : null}
                <div className="km-cloudrow">
                  <button onClick={onShareLink}>{t.shareLink}</button>
                </div>
                <p className="km-hint km-sharehint">{t.sharePrivacy}</p>
                {newLinkId && shareList.find((e) => e.id === newLinkId) ? (
                  <div className="km-sharenew">
                    <p className="km-sharebanner" role="status">{t.shareCopiedBanner}</p>
                    <label className="km-hint km-sharehint" htmlFor="km-share-newlink">{t.shareNewLinkLabel}</label>
                    <textarea
                      id="km-share-newlink"
                      ref={newLinkRef}
                      className="km-sharelinkbox"
                      rows={9}
                      readOnly
                      spellCheck={false}
                      value={shareList.find((e) => e.id === newLinkId)!.url}
                      onFocus={(e) => e.currentTarget.select()}
                    />
                    <div className="km-cloudrow">
                      <button
                        type="button"
                        onClick={async () => {
                          const e = shareList.find((x) => x.id === newLinkId);
                          if (!e) return;
                          try { await navigator.clipboard.writeText(e.url); setCopiedId(e.id); } catch { onTextChange(e.url); }
                        }}
                      >
                        {t.shareListCopyAgain}
                      </button>
                    </div>
                  </div>
                ) : null}
                {shareList.length ? (
                  <>
                    <h4 className="km-iocard-t">{t.shareListHeading}</h4>
                    <p className="km-hint km-sharehint">{t.shareListRemoveNote}</p>
                    {shareList.map((e) => {
                      const expired = isShareEntryExpired(e, shareNow);
                      const fmt = (ts: number) => new Date(ts).toLocaleDateString(ui === "vi" ? "vi-VN" : "en-US");
                      return (
                        <div key={e.id} className="km-cloudrow km-shareentry">
                          <span>
                            {e.title} — {t.shareListCreated.replace("{date}", fmt(e.createdAt))} ·{" "}
                            {e.expiresAt ? t.shareListExpires.replace("{date}", fmt(e.expiresAt)) : t.shareListNoExpiry}
                            {expired ? ` · ${t.shareListExpired}` : ""}
                          </span>
                          {e.id !== newLinkId ? (
                            <button
                              type="button"
                              onClick={async () => { try { await navigator.clipboard.writeText(e.url); setCopiedId(e.id); setNewLinkId(e.id); } catch { onTextChange(e.url); } }}
                            >
                              {t.shareListCopyAgain}
                            </button>
                          ) : null}
                          {e.id !== newLinkId && copiedId === e.id ? <span className="km-sharebanner" role="status">{t.shareCopiedBanner}</span> : null}
                          {removeArmId === e.id ? (
                            <>
                              <p className="km-hint km-sharehint" role="alert">{t.shareListRemoveConfirm.replace("{title}", e.title)}</p>
                              <button
                                type="button"
                                className="km-danger"
                                onClick={() => { setShareList(forgetShareLink(e.id)); setRemoveArmId(null); if (newLinkId === e.id) setNewLinkId(null); }}
                              >
                                {t.shareListRemove}
                              </button>
                              <button type="button" onClick={() => setRemoveArmId(null)}>{t.cancel}</button>
                            </>
                          ) : (
                            <button type="button" onClick={() => setRemoveArmId(e.id)}>
                              {t.shareListRemove}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </>
                ) : null}
                {shareOver ? (
                  <>
                    <p className="km-hint err km-sharehint" role="alert">
                      {t.shareTooLargePrecheck
                        .replace("{len}", String(shareOver.length))
                        .replace("{over}", String(shareOver.overBy))
                        .replace("{max}", String(shareOver.max))}
                    </p>
                    {onSharePage ? (
                      <>
                      <div className="km-cloudrow">
                        <button onClick={onSharePage}>{t.shareExportPageNow}</button>
                      </div>
                      <p className="km-hint km-sharehint">{t.sharePagePrivacy}</p>
                      </>
                    ) : null}
                  </>
                ) : null}
                {onSharePage ? (
                  <>
                  <div className="km-cloudrow">
                    <button onClick={onSharePage}>{t.sharePage}</button>
                  </div>
                  <p className="km-hint km-sharehint">{t.sharePagePrivacy}</p>
                  </>
                ) : null}
                {onPublishPage ? (
                  <>
                    <div className="km-cloudrow">
                      <button onClick={onPublishPage}>{t.publishPage}</button>
                    </div>
                    <p className="km-hint km-sharehint">{t.publishPrivacy}</p>
                  </>
                ) : null}
              </section>
            ) : null}
          </div>
        </div>
        <div className="km-iofoot">
          <span className={`km-hint km-iofoot-status ${msg ? (err ? "err" : "ok") : ""}`} role={msg && msg !== t.shareCopied ? "status" : undefined}>
            {msg === t.shareCopied ? "" : msg}
          </span>
          {err && msg && onAskAssistant ? (
            <button type="button" onClick={() => onAskAssistant(ui === "vi" ? "chia sẻ bản đồ liên kết quá dài" : "share map link too large")}>
              {t.askAssistant}
            </button>
          ) : null}
          <button type="button" onClick={() => onClose?.()}>
            {t.closePanel}
          </button>
          {primary ? (
            <button type="button" onClick={primary.run}>
              {primary.label}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
