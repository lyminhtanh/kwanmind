import { useRef, useState } from "react";
import { mapTitle, parseMindmapDetailed } from "@/lib/mindmap";
import type { StudioStrings, UiLang } from "./strings";

export interface CloudPanelInfo {
  /** File System Access picker support (the FSA backend). */
  supported: boolean;
  fileName: string | null;
  dirty: boolean;
  backend?: "fsa" | "drive" | null;
  /** The Google Drive backend is built with a client ID. */
  driveConfigured?: boolean;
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
  onCopy: () => void;
  onReset: () => void;
  onFile: (file: File) => void;
  cloud?: CloudPanelInfo;
  onSaveCloud?: () => void;
  onSaveToDrive?: () => void;
  onUnlinkCloud?: () => void;
  onExportOpml?: () => void;
  onImportOpmlFile?: (file: File) => void;
  onShareLink?: () => void;
  onSharePage?: () => void;
  onPublishPage?: () => void;
  onSaveExternalAi?: (raw: string) => boolean;
}

export function JsonPanel({
  t,
  ui,
  text,
  msg,
  err,
  onTextChange,
  onImport,
  onExport,
  onCopy,
  onReset,
  onFile,
  cloud,
  onSaveCloud,
  onSaveToDrive,
  onUnlinkCloud,
  onExportOpml,
  onImportOpmlFile,
  onShareLink,
  onSharePage,
  onPublishPage,
  onSaveExternalAi,
}: Props) {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const extFileRef = useRef<HTMLInputElement | null>(null);
  const [extRaw, setExtRaw] = useState("");
  const [extPreview, setExtPreview] = useState<string | null>(null);
  const [extError, setExtError] = useState<string | null>(null);
  const [promptLang, setPromptLang] = useState<UiLang>(ui);
  const [promptCopied, setPromptCopied] = useState(false);
  const [extOpen, setExtOpen] = useState(false);
  const previewExternal = (raw: string) => {
    try {
      const { state } = parseMindmapDetailed(JSON.parse(raw) as unknown);
      setExtPreview(
        t.extAiPreviewOk.replace("{name}", mapTitle(state)).replace("{n}", String(state.nodes.length)),
      );
      setExtError(null);
    } catch (err) {
      setExtPreview(null);
      setExtError(t.extAiInvalid.replace("{detail}", err instanceof Error ? err.message : String(err)));
    }
  };
  const copyPrompt = async () => {
    try {
      const res = await fetch(`${base}/prompts/prompt-${promptLang}.txt`);
      if (!res.ok) throw new Error(String(res.status));
      await navigator.clipboard.writeText(await res.text());
      setPromptCopied(true);
    } catch {
      setPromptCopied(false);
    }
  };
  const opmlFileRef = useRef<HTMLInputElement | null>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  const [resetArmed, setResetArmed] = useState(false);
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
  return (
    <div id="km-io" style={{ display: "block", marginBottom: 12 }}>
      <section className="km-iocard" aria-label={t.ioCardFile}>
        <h3 className="km-iocard-t">{t.ioCardFile}</h3>
        <div className="km-bar">
          <button onClick={withPaste(onImport)}>{t.imp}</button>
          <button onClick={withPaste(onExport)}>{t.exp}</button>
          <button onClick={withPaste(onCopy)}>{t.cp}</button>
        </div>
        <label className="km-lb">
          {t.orFile}{" "}
          <input
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onFile(file);
            }}
          />
        </label>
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
        <div className="km-iorest">
          <span className="km-iorest-label">{t.resetSection}</span>
          {resetArmed ? (
            <>
              <p className="km-hint">{t.resetConfirm}</p>
              <div className="km-bar">
                <button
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
      {onSaveExternalAi ? (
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
              }}
            >
              {t.extAiOtherLang}
            </button>
          </div>
          {promptCopied ? <p className="km-hint ok">{t.extAiCopied}</p> : null}
          <button type="button" aria-expanded={extOpen} onClick={() => setExtOpen((v) => !v)}>
            {t.extAiPreview} {extOpen ? "▴" : "▾"}
          </button>
          {extOpen ? (
          <textarea
            rows={6}
            spellCheck={false}
            value={extRaw}
            onChange={(e) => {
              setExtRaw(e.target.value);
              setExtPreview(null);
              setExtError(null);
            }}
            placeholder={t.extAiPastePh}
            aria-label={t.extAiPastePh}
          />
          ) : null}
          <div className="km-cloudrow">
            <button type="button" onClick={() => previewExternal(extRaw)} disabled={!extRaw.trim()}>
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
            <button
              type="button"
              onClick={() => {
                if (onSaveExternalAi(extRaw)) setExtPreview(null);
              }}
              disabled={!extPreview}
            >
              {t.extAiSaveLib}
            </button>
          </div>
          {extPreview ? <p className="km-hint ok">{extPreview}</p> : null}
          {extError ? (
            <p className="km-hint err" role="alert">
              {extError}
            </p>
          ) : null}
          <p className="km-hint">{t.extAiPrivacy}</p>
        </section>
      ) : null}
      {cloud ? (
        <section className="km-iocard" aria-label={t.ioCardCloud}>
          <h3 className="km-iocard-t">{t.ioCardCloud}</h3>
          {cloud.fileName ? (
            <div className="km-cloudrow">
              <span className="km-cloudname km-cloudlinked" title={cloud.fileName}>
                {t.cloudLinked} {cloud.fileName} · {cloud.dirty ? t.notSavedToCloud : t.savedToCloud}
              </span>
              <button onClick={onSaveCloud}>{t.saveToCloud}</button>
              <button onClick={onUnlinkCloud}>{t.unlinkFile}</button>
            </div>
          ) : (
            <>
              {cloud.supported ? (
                <div className="km-cloudrow">
                  <button onClick={onSaveCloud}>{t.saveToCloud}</button>
                  <button onClick={onSaveToDrive}>{t.saveToDrive}</button>
                </div>
              ) : (
                <div className="km-cloudrow">
                  <button onClick={onSaveToDrive}>{t.saveToDrive}</button>
                </div>
              )}
              <p className="km-hint">{cloud.supported ? t.driveDesktopHint : t.cloudUnsupported}</p>
            </>
          )}
        </section>
      ) : null}
      <section className="km-iocard" aria-label={t.ioCardOpml}>
        <h3 className="km-iocard-t">{t.ioCardOpml}</h3>
        <div className="km-cloudrow">
          <button onClick={onExportOpml}>{t.exportOpml}</button>
          <button onClick={() => opmlFileRef.current?.click()}>{t.importOpml}</button>
          <input
            ref={opmlFileRef}
            type="file"
            accept=".opml,text/x-opml,application/xml"
            hidden
            aria-label={t.importOpml}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportOpmlFile?.(file);
              e.target.value = "";
            }}
          />
        </div>
        <p className="km-hint">{t.opmlLossy}</p>
      </section>
      {onShareLink ? (
        <section className="km-iocard" aria-label={t.ioCardShare}>
          <h3 className="km-iocard-t">{t.ioCardShare}</h3>
          <div className="km-cloudrow">
            <button onClick={onShareLink}>{t.shareLink}</button>
          </div>
          <p className="km-hint">{t.sharePrivacy}</p>
          {onSharePage ? (
            <div className="km-cloudrow">
              <button onClick={onSharePage}>{t.sharePage}</button>
            </div>
          ) : null}
          {onPublishPage ? (
            <>
              <div className="km-cloudrow">
                <button onClick={onPublishPage}>{t.publishPage}</button>
              </div>
              <p className="km-hint">{t.publishPrivacy}</p>
            </>
          ) : null}
        </section>
      ) : null}
      {msg ? <p className={`km-hint ${err ? "err" : "ok"}`}>{msg}</p> : null}
    </div>
  );
}
