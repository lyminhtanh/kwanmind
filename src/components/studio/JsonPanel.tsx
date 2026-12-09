import { useRef } from "react";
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
}: Props) {
  const opmlFileRef = useRef<HTMLInputElement | null>(null);
  return (
    <div id="km-io" className="km-bar" style={{ display: "block", marginBottom: 12 }}>
      <div className="km-bar">
        <button onClick={onImport}>{t.imp}</button>
        <button onClick={onExport}>{t.exp}</button>
        <button onClick={onCopy}>{t.cp}</button>
        <button onClick={onReset}>{t.reset}</button>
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
      </div>
      {cloud ? (
        cloud.fileName ? (
          <div className="km-cloudrow">
            <span className="km-cloudname" title={cloud.fileName}>
              {cloud.fileName} · {cloud.dirty ? t.notSavedToCloud : t.savedToCloud}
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
            {!cloud.supported ? <p className="km-hint">{t.cloudUnsupported}</p> : null}
            <p className="km-hint">{t.driveDesktopHint}</p>
          </>
        )
      ) : null}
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
      {onShareLink ? (
        <>
          <div className="km-cloudrow">
            <button onClick={onShareLink}>{t.shareLink}</button>
            {onSharePage ? <button onClick={onSharePage}>{t.sharePage}</button> : null}
            {onPublishPage ? <button onClick={onPublishPage}>{t.publishPage}</button> : null}
          </div>
          <p className="km-hint">{t.sharePrivacy}</p>
          {onPublishPage ? <p className="km-hint">{t.publishPrivacy}</p> : null}
        </>
      ) : null}
      <textarea
        rows={8}
        spellCheck={false}
        value={text}
        onChange={(e) => onTextChange(e.target.value)}
        placeholder={ui === "vi" ? "Dán mindmap.json vào đây" : "Paste mindmap.json here"}
      />
      {msg ? <p className={`km-hint ${err ? "err" : "ok"}`}>{msg}</p> : null}
    </div>
  );
}
