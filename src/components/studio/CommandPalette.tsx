"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { foldForSearch } from "@/lib/outline-search";
import type { StudioStrings } from "./strings";
import { ShortcutKeys } from "./ShortcutKeys";

export interface PaletteCommand {
  id: string;
  label: string;
  labelVi: string;
  labelEn: string;
  shortcut?: string;
  disabled?: boolean;
  disabledReason?: string;
  run: () => void;
}

/** One non-current-language text / Định nghĩa variant of a topic (EU v6 luồng 18 điểm 1). */
export interface PaletteTopicVariant {
  field: "text" | "def";
  lang: string | null;
  text: string;
}

export interface PaletteTopic {
  id: number;
  label: string;
  /** Ancestor labels, root-first (same source as the Dàn ý search path). Shown short under the label, topics only. */
  path?: string[];
  /** Composite of every language's text + Định nghĩa, so a word only in a
   *  Định nghĩa or another language still finds this Chủ đề (same places as
   *  the Dàn ý `searchOutlineDetailed`). */
  searchText?: string;
  /** Variants worth naming when they match: a Định nghĩa, or a text in a
   *  language other than the current one — mirrors the Dàn ý match note. */
  searchVariants?: PaletteTopicVariant[];
}

type PaletteItem =
  | { kind: "command"; command: PaletteCommand }
  | { kind: "topic"; topic: PaletteTopic; matchedVariants: PaletteTopicVariant[] };

interface Props {
  t: StudioStrings;
  commands: PaletteCommand[];
  topics?: PaletteTopic[];
  onSelectTopic?: (id: number) => void;
  onClose: () => void;
}

const TOPIC_LIMIT = 20;

export function CommandPalette({ t, commands, topics = [], onSelectTopic, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  const { items, hiddenTopicCount } = useMemo(() => {
    const q = foldForSearch(query.trim().replace(/\s+/g, " "));
    const matchedCommands = !q
      ? commands
      : commands.filter(
          (c) => foldForSearch(c.labelVi).includes(q) || foldForSearch(c.labelEn).includes(q),
        );
    const allMatchedTopics = !q || !onSelectTopic
      ? []
      : topics.flatMap((tp) => {
          const inLabel = foldForSearch(tp.label).includes(q);
          const matchedVariants = (tp.searchVariants ?? []).filter((v) => foldForSearch(v.text).includes(q));
          const inSearchText = !inLabel && !!tp.searchText && foldForSearch(tp.searchText).includes(q);
          return inLabel || inSearchText || matchedVariants.length ? [{ topic: tp, matchedVariants }] : [];
        });
    const matchedTopics = allMatchedTopics
          .slice(0, TOPIC_LIMIT)
          .map(({ topic, matchedVariants }): PaletteItem => ({ kind: "topic", topic, matchedVariants }));
    return {
      items: [...matchedCommands.map((command): PaletteItem => ({ kind: "command", command })), ...matchedTopics],
      hiddenTopicCount: Math.max(0, allMatchedTopics.length - TOPIC_LIMIT),
    };
  }, [commands, topics, query, onSelectTopic]);
  const hi = items.length ? Math.min(highlight, items.length - 1) : 0;
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(".km-paletteitem.on")
      ?.scrollIntoView({ block: "nearest" });
  }, [hi]);
  const runHighlighted = () => {
    const item = items[hi];
    if (!item) return;
    if (item.kind === "topic") {
      onClose();
      onSelectTopic?.(item.topic.id);
      return;
    }
    if (item.command.disabled) return;
    onClose();
    item.command.run();
  };
  return (
    <div className="km-palette">
      <input
        ref={inputRef}
        type="text"
        value={query}
        placeholder={t.palettePlaceholder}
        aria-label={t.findCommand}
        onChange={(e) => { setQuery(e.target.value); setHighlight(0); }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            if (items.length) setHighlight((h) => (h + 1) % items.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (items.length) setHighlight((h) => (h - 1 + items.length) % items.length);
          } else if (e.key === "Enter") {
            e.preventDefault();
            runHighlighted();
          } else if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onClose();
          }
        }}
      />
      <div ref={listRef} className="km-palettelist" role="listbox" aria-label={t.findCommand}>
        {items.length ? (
          items.map((item, i) => {
              if (item.kind === "topic") {
                const tp = item.topic;
                const isSelected = i === hi;
                // Same match note as the Dàn ý (OutlineView): "Khớp trong {lang} — {where}".
                const matchNote = item.matchedVariants.length && t.searchMatchedIn
                  ? item.matchedVariants.map((m) => t.searchMatchedIn!.replace("{lang}", m.lang ?? "").replace("{where}", m.field === "def" ? (t.searchWhereDef ?? "Định nghĩa") : (t.searchWhereText ?? "tên Chủ đề"))).join("; ")
                  : null;
                const altText = item.matchedVariants.find((m) => m.text !== tp.label)?.text;
                return (
                  <button
                    key={`topic-${tp.id}`}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`km-paletteitem${isSelected ? " on" : ""}`}
                    onMouseEnter={() => setHighlight(i)}
                    onClick={() => { onClose(); onSelectTopic?.(tp.id); }}
                    style={isSelected ? { outline: '2px solid var(--color-brand)', outlineOffset: '2px' } : undefined}
                  >
                    <span>
                      <span>{tp.label}</span>
                      {altText ? <span className="km-palettepath">{altText}</span> : null}
                      {matchNote ? <span className="km-palettepath">{matchNote}</span> : null}
                      {tp.path?.length ? <span className="km-palettepath">{tp.path.slice(-2).join(" › ")}</span> : null}
                    </span>
                    <span className="km-palettekey">{t.paletteTopic}</span>
                  </button>
                );
              }
            const c = item.command;
            const isSelected = i === hi;
            return (
              <button
                key={c.id}
                type="button"
                role="option"
                aria-disabled={c.disabled || undefined}
                title={c.disabled && c.disabledReason ? `${c.label} — ${c.disabledReason}` : undefined}
                aria-label={c.disabled && c.disabledReason ? `${c.label} — ${c.disabledReason}` : undefined}
                aria-selected={isSelected}
                className={`km-paletteitem${isSelected ? " on" : ""}`}
                onMouseEnter={() => setHighlight(i)}
                onClick={() => {
                  setHighlight(i);
                  if (c.disabled) return;
                  onClose();
                  c.run();
                }}
                style={isSelected ? { outline: '2px solid var(--color-brand)', outlineOffset: '2px' } : undefined}
              >
                <span>{c.label}{c.disabled && c.disabledReason ? <span className="km-disabledreason">{" — "}{c.disabledReason}</span> : null}</span>
                {c.shortcut ? <ShortcutKeys shortcut={c.shortcut} className="km-palettekey" /> : null}
              </button>
            );
          })
        ) : (
          <div className="km-paletteempty" role="status">
            <p>{t.noCommands}</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setHighlight(0);
                inputRef.current?.focus();
              }}
            >
              {t.paletteClearSearch}
            </button>
            <span className="km-paletteescape">{t.paletteEscapeHint}</span>
          </div>
        )}
        {hiddenTopicCount > 0 ? (
          <div className="km-paletteempty" role="note">{t.paletteMoreResults.replace("{n}", String(hiddenTopicCount))}</div>
        ) : null}
      </div>
    </div>
  );
}
