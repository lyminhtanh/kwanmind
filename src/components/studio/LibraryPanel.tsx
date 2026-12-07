"use client";

import { useState } from "react";
import type { LibraryState } from "@/lib/mindmap";
import type { StudioStrings, UiLang } from "./strings";

interface Props {
  t: StudioStrings;
  ui: UiLang;
  lib: LibraryState;
  className?: string;
  onCreate: () => void;
  onSwitch: (id: string) => void;
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  cloudSupported?: boolean;
  cloudStatus?: Record<string, { fileName: string; dirty: boolean }>;
  onOpenFromCloud?: () => void;
}

export function LibraryPanel({ t, ui, lib, className = "", onCreate, onSwitch, onRename, onDelete, cloudSupported = false, cloudStatus, onOpenFromCloud }: Props) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draft, setDraft] = useState("");

  const fmtDate = (ts: number) =>
    ts > 0 ? new Date(ts).toLocaleDateString(ui === "vi" ? "vi-VN" : "en-US") : "";

  const saveRename = (id: string) => {
    onRename(id, draft);
    setRenamingId(null);
  };

  return (
    <div className={`km-bar ${className}`} style={{ display: "block" }}>
      <div className="km-bar">
        <button onClick={onCreate}>{t.newMap}</button>
        {cloudSupported ? <button onClick={onOpenFromCloud}>{t.openFromCloud}</button> : null}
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
                  value={draft}
                  autoFocus
                  aria-label={t.rename}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") saveRename(entry.id);
                    if (e.key === "Escape") setRenamingId(null);
                  }}
                  style={{ flex: 1, minWidth: 0 }}
                />
                <button onClick={() => saveRename(entry.id)}>{t.saveName}</button>
              </>
            ) : (
              <>
                <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
                  <span
                    style={{
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {entry.name}
                  </span>
                  {cloudStatus?.[entry.id] ? (
                    <span
                      className="km-lb"
                      title={cloudStatus[entry.id].fileName}
                      style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                    >
                      {cloudStatus[entry.id].fileName} ·{" "}
                      {cloudStatus[entry.id].dirty ? t.notSavedToCloud : t.savedToCloud}
                    </span>
                  ) : null}
                </span>
                <span className="km-lb">{fmtDate(entry.updatedAt)}</span>
                {entry.id === lib.activeId ? (
                  <span className="km-lb">{t.activeMap}</span>
                ) : (
                  <button onClick={() => onSwitch(entry.id)}>{t.openMap}</button>
                )}
                <button
                  onClick={() => {
                    setRenamingId(entry.id);
                    setDraft(entry.name);
                  }}
                >
                  {t.rename}
                </button>
                <button disabled={lib.entries.length <= 1} onClick={() => onDelete(entry.id)}>
                  {t.deleteMap}
                </button>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
