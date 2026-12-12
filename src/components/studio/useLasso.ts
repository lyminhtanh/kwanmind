"use client";

import { useRef, useState } from "react";
import type { applyLassoSelect } from "../../lib/studio";

export type LassoRect = { x: number; y: number; w: number; h: number };
export type LassoBoxes = Parameters<typeof applyLassoSelect>[2];

interface LassoDrag {
  id: number;
  startX: number;
  startY: number;
  cw: number;
  ch: number;
  additive: boolean;
  active: boolean;
}

/**
 * Lasso drag state machine. DOM reads stay at call sites: host passes canvas
 * rect origin on begin/move and precomputed boxes (thunk, evaluated only on
 * an active finish) on end.
 */
export function useLasso() {
  const lassoRef = useRef<LassoDrag | null>(null);
  const [lassoRect, setLassoRectState] = useState<LassoRect | null>(null);
  const lassoRectRef = useRef<LassoRect | null>(null);
  const setLassoRect = (r: LassoRect | null) => {
    lassoRectRef.current = r;
    setLassoRectState(r);
  };
  const cancelLasso = () => {
    lassoRef.current = null;
    setLassoRect(null);
  };
  const beginLasso = (a: { pointerId: number; clientX: number; clientY: number; canvasLeft: number; canvasTop: number; zoomLevel: number; additive: boolean }) => {
    lassoRef.current = {
      id: a.pointerId,
      startX: a.clientX,
      startY: a.clientY,
      cw: (a.clientX - a.canvasLeft) / a.zoomLevel,
      ch: (a.clientY - a.canvasTop) / a.zoomLevel,
      additive: a.additive,
      active: false,
    };
  };
  const moveLasso = (a: { pointerId: number; clientX: number; clientY: number; canvasLeft: number; canvasTop: number; zoomLevel: number; hasCanvas: boolean }) => {
    const lasso = lassoRef.current;
    if (!lasso || lasso.id !== a.pointerId || !a.hasCanvas) return;
    if (!lasso.active && Math.hypot(a.clientX - lasso.startX, a.clientY - lasso.startY) > 6) lasso.active = true;
    if (lasso.active) {
      const cx = (a.clientX - a.canvasLeft) / a.zoomLevel;
      const cy = (a.clientY - a.canvasTop) / a.zoomLevel;
      setLassoRect({ x: Math.min(lasso.cw, cx), y: Math.min(lasso.ch, cy), w: Math.abs(cx - lasso.cw), h: Math.abs(cy - lasso.ch) });
    }
  };
  /** Returns true when a lasso drag (active or not) owned this pointer end. */
  const finishLasso = (pointerId: number, getBoxes: () => LassoBoxes, select: (rect: LassoRect, boxes: LassoBoxes, additive: boolean) => void): boolean => {
    const lasso = lassoRef.current;
    if (!lasso || lasso.id !== pointerId) return false;
    lassoRef.current = null;
    const rect = lassoRectRef.current;
    setLassoRect(null);
    lassoRectRef.current = null;
    if (lasso.active && rect) select(rect, getBoxes(), lasso.additive);
    return true;
  };
  return { lassoRef, lassoRect, lassoRectRef, setLassoRect, cancelLasso, beginLasso, moveLasso, finishLasso };
}
