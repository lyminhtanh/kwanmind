"use client";

import { useRef } from "react";

/** Touch/pen long-press: fires after `delay` ms while the pointer stays within `slop` px. Mouse and form controls are left alone (the native text menu in inputs always wins, ADR 0049). */
export function useLongPress(onLong: (x: number, y: number) => void, delay = 500, slop = 10) {
  const stateRef = useRef<{ id: number; x: number; y: number; timer: ReturnType<typeof setTimeout> } | null>(null);

  const cancel = () => {
    if (stateRef.current) clearTimeout(stateRef.current.timer);
    stateRef.current = null;
  };

  return {
    cancel,
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === "mouse" || e.button !== 0) return;
      if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable='true'], button")) return;
      cancel();
      const start = { id: e.pointerId, x: e.clientX, y: e.clientY };
      const timer = setTimeout(() => {
        stateRef.current = null;
        onLong(start.x, start.y);
      }, delay);
      stateRef.current = { ...start, timer };
    },
    onPointerMove: (e: React.PointerEvent) => {
      const s = stateRef.current;
      if (s && s.id === e.pointerId && Math.hypot(e.clientX - s.x, e.clientY - s.y) > slop) cancel();
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (stateRef.current?.id === e.pointerId) cancel();
    },
    onPointerCancel: (e: React.PointerEvent) => {
      if (stateRef.current?.id === e.pointerId) cancel();
    },
  };
}
