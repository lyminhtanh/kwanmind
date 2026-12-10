"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { countFindReplaceSession, isImeComposing, type SessionState } from "@/lib/studio";
import type { FindReplaceStats } from "@/lib/mindmap";
import type { StudioStrings } from "./strings";

interface Props {
  t: StudioStrings;
  lang: string;
  session: SessionState;
  onClose: () => void;
  onReplaceAll: (query: string, replacement: string, exactMatch: boolean) => FindReplaceStats;
  onUndo?: () => void;
}

export function FindReplacePanel({ t, lang, session, onClose, onReplaceAll, onUndo }: Props) {
  const [find, setFind] = useState("");
  const [replaceWith, setReplaceWith] = useState("");
  const [exactMatch, setExactMatch] = useState(false);
  const [committedFind, setCommittedFind] = useState("");
  const [committedReplace, setCommittedReplace] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [showUndo, setShowUndo] = useState(false);
  const composingRef = useRef(false);
  const findRef = useRef<HTMLInputElement | null>(null);
  const replaceRef = useRef<HTMLInputElement | null>(null);
  const replaceAllRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    findRef.current?.focus();
  }, []);
  useEffect(() => {
    if (confirmOpen) cancelRef.current?.focus();
  }, [confirmOpen]);

  const stats = useMemo(
    () => countFindReplaceSession(session, lang, committedFind, committedReplace, exactMatch),
    [session, lang, committedFind, committedReplace, exactMatch],
  );

  const applyNow = () => {
    const done = onReplaceAll(committedFind, committedReplace, exactMatch);
    setConfirmOpen(false);
    const parts: string[] = [
      done.occurrences > 0
        ? t.frReplaced
            .replace("{n}", String(done.occurrences))
            .replace("{m}", String(done.topics))
        : t.frNoMatches,
    ];
    if (done.skipped > 0) parts.push(t.frSkipped.replace("{k}", String(done.skipped)));
    setNotice(parts.join(" "));
    setShowUndo(done.occurrences > 0 && !!onUndo);
  };
  const requestReplace = () => {
    if (stats.occurrences === 0) return;
    setConfirmOpen(true);
  };
  const cancelConfirm = () => {
    setConfirmOpen(false);
    replaceAllRef.current?.focus();
  };
  const onEscapeLayer = () => {
    if (confirmOpen) cancelConfirm();
    else onClose();
  };

  const liveText =
    notice || (committedFind.trim() !== "" && stats.occurrences === 0 ? t.frNoMatches : "");

  return (
    <div
      onKeyDownCapture={(e) => {
        if (e.key !== "Escape" || isImeComposing(e.nativeEvent)) return;
        e.preventDefault();
        e.stopPropagation();
        onEscapeLayer();
      }}
    >
      <div className="km-helphead">
        <b>{t.frCommand}</b>
        <button type="button" aria-label={t.closePanel} onClick={onClose}>
          {"×"}
        </button>
      </div>
      <label className="km-frrow">
        <span>{t.frFind}</span>
        <input
          ref={findRef}
          type="text"
          aria-label={t.frFind}
          value={find}
          onChange={(e) => {
            setFind(e.target.value);
            setNotice(""); setShowUndo(false);
            if (!composingRef.current) setCommittedFind(e.target.value);
          }}
          onCompositionStart={() => {
            composingRef.current = true;
          }}
          onCompositionEnd={(e) => {
            composingRef.current = false;
            setCommittedFind(e.currentTarget.value);
          }}
          onKeyDown={(e) => {
            if (isImeComposing(e.nativeEvent)) return;
            if (e.key === "Enter") {
              e.preventDefault();
              replaceRef.current?.focus();
            } else if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              onEscapeLayer();
            }
          }}
        />
      </label>
      <label className="km-frrow">
        <span>{t.frReplaceWith}</span>
        <input
          ref={replaceRef}
          type="text"
          aria-label={t.frReplaceWith}
          value={replaceWith}
          onChange={(e) => {
            setReplaceWith(e.target.value);
            setNotice(""); setShowUndo(false);
            if (!composingRef.current) setCommittedReplace(e.target.value);
          }}
          onCompositionStart={() => {
            composingRef.current = true;
          }}
          onCompositionEnd={(e) => {
            composingRef.current = false;
            setCommittedReplace(e.currentTarget.value);
          }}
          onKeyDown={(e) => {
            if (isImeComposing(e.nativeEvent)) return;
            if (e.key === "Enter") {
              e.preventDefault();
            } else if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              onEscapeLayer();
            }
          }}
        />
      </label>
      <label className="km-frcheck">
        <input
          type="checkbox"
          checked={exactMatch}
          onChange={(e) => {
            setExactMatch(e.target.checked);
            setNotice(""); setShowUndo(false);
          }}
        />
        <span>{t.frExact}</span>
      </label>
      <p className="km-frcount">
        {t.frCount.replace("{n}", String(stats.occurrences)).replace("{m}", String(stats.topics))}
      </p>
      <p className="km-frscope">
        {t.languageGroup} ({lang.toUpperCase()}) · {t.frScope}
      </p>
      <p className="km-frnotice" role="status" aria-live="polite">
        {liveText}
      </p>
      {showUndo && onUndo ? (
        <button type="button" onClick={() => { onUndo(); setShowUndo(false); setNotice(""); }}>
          {t.undone} (⌘Z)
        </button>
      ) : null}
      <div className="km-confirmrow">
        <button
          ref={replaceAllRef}
          type="button"
          disabled={stats.occurrences === 0}
          onClick={requestReplace}
        >
          {t.frReplaceAll}
        </button>
      </div>
      {confirmOpen ? (
        <div className="km-frconfirm" role="alertdialog" aria-modal="true" aria-label={t.frReplaceAll}>
          <p>
            {t.frConfirm
              .replace("{n}", String(stats.occurrences))
              .replace("{m}", String(stats.topics))}
          </p>
          <div className="km-confirmrow">
            <button ref={cancelRef} type="button" onClick={cancelConfirm}>
              {t.cancel}
            </button>
            <button type="button" onClick={applyNow}>
              {t.frReplaceAll}
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
