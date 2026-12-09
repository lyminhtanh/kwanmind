"use client";

import { useEffect, useRef } from "react";

interface Props {
  childLabel: string;
  pasteLabel?: string;
  fitLabel: string;
  locked: boolean;
  onAddChild: () => void;
  onPaste?: () => void;
  onFit: () => void;
  onClose: () => void;
}

/** Empty-canvas context menu (ADR 0050; paste added ADR 0052). Locked maps hide add/paste entirely. */
export function EmptyCanvasMenu({ childLabel, pasteLabel, fitLabel, locked, onAddChild, onPaste, onFit, onClose }: Props) {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    rootRef.current?.querySelector<HTMLButtonElement>('button[role="menuitem"]:not(:disabled)')?.focus();
  }, []);

  const run = (fn: () => void) => () => {
    fn();
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "Home" && e.key !== "End") return;
    const items = [...rootRef.current!.querySelectorAll<HTMLButtonElement>('button[role="menuitem"]:not(:disabled)')];
    if (!items.length) return;
    e.preventDefault();
    const idx = items.indexOf(document.activeElement as HTMLButtonElement);
    const next =
      e.key === "Home"
        ? items[0]
        : e.key === "End"
          ? items[items.length - 1]
          : items[(idx + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length];
    next?.focus();
  };

  return (
    <div ref={rootRef} className="km-menucol" role="menu" onKeyDown={onKeyDown}>
      {!locked ? (
        <button role="menuitem" onClick={run(onAddChild)}>
          {childLabel}
        </button>
      ) : null}
      {!locked && pasteLabel && onPaste ? (
        <button role="menuitem" onClick={run(onPaste)}>
          {pasteLabel}
        </button>
      ) : null}
      <button role="menuitem" onClick={run(onFit)}>
        {fitLabel}
      </button>
    </div>
  );
}
