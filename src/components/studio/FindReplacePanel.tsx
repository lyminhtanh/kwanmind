"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { countFindReplaceSession, findMatchesSession, isImeComposing, type SessionState } from "@/lib/studio";
import type { FindReplaceStats } from "@/lib/outline-search";
import type { StudioStrings } from "./strings";

interface Props {
  t: StudioStrings;
  lang: string;
  session: SessionState;
  onClose: () => void;
  onReplaceAll: (query: string, replacement: string, exactMatch: boolean) => FindReplaceStats;
  onJumpToTopic?: (id: number) => void;
  onUndo?: () => void;
  /** Ctrl/Cmd+F opens on Find; Ctrl/Cmd+H opens straight on the Replace row. */
  initialFocus?: "find" | "replace";
}

export function FindReplacePanel({ t, lang, session, onClose, onReplaceAll, onJumpToTopic, onUndo, initialFocus = "find" }: Props) {
  const [find, setFind] = useState("");
  const [replaceWith, setReplaceWith] = useState("");
  const [exactMatch, setExactMatch] = useState(false);
  const [committedFind, setCommittedFind] = useState("");
  const [committedReplace, setCommittedReplace] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [showUndo, setShowUndo] = useState(false);
  const [matchIndex, setMatchIndex] = useState(0);
  const matchKey = `${lang}|${exactMatch}|${committedFind}`;
  const [prevMatchKey, setPrevMatchKey] = useState(matchKey);
  if (prevMatchKey !== matchKey) {
    setPrevMatchKey(matchKey);
    setMatchIndex(0);
  }
  const composingRef = useRef(false);
  const findRef = useRef<HTMLInputElement | null>(null);
  const replaceRef = useRef<HTMLInputElement | null>(null);
  const replaceAllRef = useRef<HTMLButtonElement | null>(null);
  const cancelRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    (initialFocus === "replace" ? replaceRef.current : findRef.current)?.focus();
    // Focus only on mount: the field the opener (Ctrl/Cmd+F/H) asked for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (confirmOpen) cancelRef.current?.focus();
  }, [confirmOpen]);

  const stats = useMemo(
    () => countFindReplaceSession(session, lang, committedFind, committedReplace, exactMatch),
    [session, lang, committedFind, committedReplace, exactMatch],
  );
  const matches = useMemo(
    () => findMatchesSession(session, lang, committedFind, committedReplace, exactMatch),
    [session, lang, committedFind, committedReplace, exactMatch],
  );
  const occurrences = matches.flatMap((m) => m.intervals.map((_, occ) => ({ topicId: m.id, occ })));
  const curOcc = occurrences.length ? Math.min(matchIndex, occurrences.length - 1) : 0;
  const curMatch = occurrences.length ? matches.find((m) => m.id === occurrences[curOcc].topicId) : undefined;
  const goToMatch = (index: number) => {
    if (!occurrences.length) return;
    const next = ((index % occurrences.length) + occurrences.length) % occurrences.length;
    setMatchIndex(next);
    onJumpToTopic?.(occurrences[next].topicId);
  };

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
        // Inside the panel Ctrl/Cmd+F/H just moves between its own rows
        // (the studio handler leaves typing fields alone).
        if ((e.metaKey || e.ctrlKey) && !e.altKey && !isImeComposing(e.nativeEvent)) {
          const k = e.key.toLowerCase();
          if (k === "f" || k === "h") {
            e.preventDefault();
            e.stopPropagation();
            (k === "h" ? replaceRef.current : findRef.current)?.focus();
            return;
          }
        }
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
      {occurrences.length ? (
        <>
          <div className="km-confirmrow">
            <button type="button" disabled={!onJumpToTopic} onClick={() => goToMatch(curOcc - 1)}>
              {t.frPrev}
            </button>
            <span aria-live="polite">
              {t.frMatchOf.replace("{i}", String(curOcc + 1)).replace("{n}", String(occurrences.length))}
            </span>
            <button type="button" disabled={!onJumpToTopic} onClick={() => goToMatch(curOcc + 1)}>
              {t.frNext}
            </button>
          </div>
          {curMatch ? (
            <p className="km-frmatch">
              {curMatch.intervals.map(([a, b], i) => (
                <span key={i}>
                  {curMatch.text.slice(i === 0 ? 0 : curMatch.intervals[i - 1][1], a)}
                  <mark className={i === occurrences[curOcc].occ ? "km-frmark on" : "km-frmark"}>
                    {curMatch.text.slice(a, b)}
                  </mark>
                </span>
              ))}
              {curMatch.text.slice(curMatch.intervals[curMatch.intervals.length - 1][1])}
            </p>
          ) : null}
        </>
      ) : null}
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
