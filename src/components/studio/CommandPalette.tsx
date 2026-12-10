"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { foldForSearch } from "@/lib/mindmap";
import type { StudioStrings } from "./strings";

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

interface Props {
  t: StudioStrings;
  commands: PaletteCommand[];
  onClose: () => void;
}

export function CommandPalette({ t, commands, onClose }: Props) {
  const [query, setQuery] = useState("");
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  const filtered = useMemo(() => {
    const q = foldForSearch(query.trim().replace(/\s+/g, " "));
    if (!q) return commands;
    return commands.filter(
      (c) => foldForSearch(c.labelVi).includes(q) || foldForSearch(c.labelEn).includes(q),
    );
  }, [commands, query]);
  const hi = filtered.length ? Math.min(highlight, filtered.length - 1) : 0;
  const runHighlighted = () => {
    const cmd = filtered[hi];
    if (!cmd || cmd.disabled) return;
    onClose();
    cmd.run();
  };
  return (
    <div className="km-palette">
      <input
        ref={inputRef}
        type="text"
        value={query}
        placeholder={t.palettePlaceholder}
        aria-label={t.findCommand}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            if (filtered.length) setHighlight((h) => (h + 1) % filtered.length);
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (filtered.length) setHighlight((h) => (h - 1 + filtered.length) % filtered.length);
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
      <div className="km-palettelist" role="listbox" aria-label={t.findCommand}>
        {filtered.length ? (
          filtered.map((c, i) => (
            <button
              key={c.id}
              type="button"
              role="option"
              aria-disabled={c.disabled || undefined}
              title={c.disabled && c.disabledReason ? `${c.label} — ${c.disabledReason}` : undefined}
              aria-label={c.disabled && c.disabledReason ? `${c.label} — ${c.disabledReason}` : undefined}
              aria-selected={i === hi}
              className={`km-paletteitem${i === hi ? " on" : ""}`}
              onMouseEnter={() => setHighlight(i)}
              onClick={() => {
                setHighlight(i);
                if (c.disabled) return;
                onClose();
                c.run();
              }}
            >
              <span>{c.label}{c.disabled && c.disabledReason ? <span className="km-disabledreason">{" — "}{c.disabledReason}</span> : null}</span>
              {c.shortcut ? <span className="km-palettekey">{c.shortcut}</span> : null}
            </button>
          ))
        ) : (
          <div className="km-paletteempty">{t.noCommands}</div>
        )}
      </div>
    </div>
  );
}
