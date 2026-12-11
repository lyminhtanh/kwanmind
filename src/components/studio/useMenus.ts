"use client";

import { useEffect, useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from "react";
import type { SessionState } from "@/lib/studio";

export interface CtxMenuState { id: number; x: number; y: number; autoFocus: boolean }
export interface EmptyCtxMenuState { x: number; y: number; cx: number; cy: number }

export interface UseMenusArgs {
  sel: number;
  multi: number[];
  editing: number | null;
  presentation: unknown;
  learnHint: (id: "longpress") => void;
  probeSystemClip: () => void;
  pick: (id: number) => void;
  setSession: Dispatch<SetStateAction<SessionState>>;
  canvasRef: MutableRefObject<HTMLDivElement | null>;
  zoomRef: MutableRefObject<number>;
  panRef: MutableRefObject<unknown>;
}

/** L7 menus: popover/menu state + context-menu openers. Session/presentation/clipboard/canvas deps are passed in as args (host defines them before calling this hook). */
export function useMenus(args: UseMenusArgs) {
  const { sel, multi, editing, presentation, learnHint, probeSystemClip, pick, setSession, canvasRef, zoomRef, panRef } = args;
  const [morePage, setMorePage] = useState<"more" | "display" | null>(null);
  const displayOpen = morePage === "display";
  const moreOpen = morePage !== null;
  const displayRowRef = useRef<HTMLButtonElement | null>(null);
  const backBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeMore = () => setMorePage(null);
  const backToMore = () => { setMorePage("more"); requestAnimationFrame(() => displayRowRef.current?.focus()); };
  const [tbMenuSel, setTbMenuSel] = useState<number | null>(null);
  const [ctxMenu, setCtxMenu] = useState<CtxMenuState | null>(null);
  const ctxMenuOpen = ctxMenu !== null;
  const closeCtxMenu = () => setCtxMenu(null);
  const [emptyCtxMenu, setEmptyCtxMenu] = useState<EmptyCtxMenuState | null>(null);
  const emptyCtxOpen = emptyCtxMenu !== null;
  const closeEmptyCtxMenu = () => setEmptyCtxMenu(null);
  const emptyLongPressRef = useRef<{ id: number; x: number; y: number; timer: ReturnType<typeof setTimeout> } | null>(null);
  const cancelEmptyLongPress = () => {
    if (emptyLongPressRef.current) clearTimeout(emptyLongPressRef.current.timer);
    emptyLongPressRef.current = null;
  };
  const nodeLongPressRef = useRef<{ id: number; nodeId: number; x: number; y: number; el: HTMLElement; timer: ReturnType<typeof setTimeout> } | null>(null);
  const ctxRef = useRef<HTMLDivElement | null>(null);
  // Measure the pop itself, not the wrapper: the wrapper also holds the
  // fixed full-viewport scrim, whose rect height would pin the menu to top:8
  // instead of flipping it up from a bottom anchor (mobile ctx menu).
  const popRect = () => ctxRef.current?.querySelector(".km-pop")?.getBoundingClientRect();
  useEffect(() => {
    if (!ctxMenu) return;
    const r = popRect();
    if (!r) return;
    const ny = Math.max(8, Math.min(ctxMenu.y, window.innerHeight - r.height - 8));
    const nx = Math.max(8, Math.min(ctxMenu.x, window.innerWidth - r.width - 8));
    if (ny !== ctxMenu.y || nx !== ctxMenu.x) { const raf = requestAnimationFrame(() => setCtxMenu((cur) => (cur ? { ...cur, x: nx, y: ny } : cur))); return () => cancelAnimationFrame(raf); }
  }, [ctxMenu]);
  useEffect(() => {
    if (!emptyCtxMenu) return;
    const r = popRect();
    if (!r) return;
    const ny = Math.max(8, Math.min(emptyCtxMenu.y, window.innerHeight - r.height - 8));
    const nx = Math.max(8, Math.min(emptyCtxMenu.x, window.innerWidth - r.width - 8));
    if (ny !== emptyCtxMenu.y || nx !== emptyCtxMenu.x) { const raf = requestAnimationFrame(() => setEmptyCtxMenu((cur) => (cur ? { ...cur, x: nx, y: ny } : cur))); return () => cancelAnimationFrame(raf); }
  }, [emptyCtxMenu]);
  useEffect(() => {
    if (!emptyCtxOpen) return;
    const close = () => setEmptyCtxMenu(null);
    window.addEventListener("resize", close);
    window.addEventListener("blur", close);
    return () => { window.removeEventListener("resize", close); window.removeEventListener("blur", close); };
  }, [emptyCtxOpen]);
  useEffect(() => {
    if (!ctxMenuOpen) return;
    const close = () => setCtxMenu(null);
    window.addEventListener("resize", close);
    window.addEventListener("blur", close);
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("blur", close);
    };
  }, [ctxMenuOpen]);
  const [iconPopSel, setIconPopSel] = useState<number | null>(null);
  const [shapePopSel, setShapePopSel] = useState<number | null>(null);
  const iconPopOpen = iconPopSel !== null && iconPopSel === sel;
  const shapePopOpen = shapePopSel !== null && shapePopSel === sel;
  const tbMenuOpen = tbMenuSel !== null && tbMenuSel === sel;

  // Right-click / long-press / Shift+F10 context menu (ADR 0049): select the
  // node first (keeping an existing multi-selection it belongs to), then open
  // the shared floatbar ⋯ command list anchored at the cursor.
  const openCtxMenu = (id: number, x: number, y: number, autoFocus = false, viaGesture = false) => {
    if (viaGesture) learnHint("longpress");
    if (presentation || editing === id) return;
    void probeSystemClip();
    if (ctxMenu && ctxMenu.id === id) {
      closeCtxMenu();
      return;
    }
    if (multi.includes(id) && multi.length > 1) {
      setSession((s) => (s.multi.includes(id) ? { ...s, sel: id } : s));
    } else if (sel !== id) {
      pick(id);
    }
    setTbMenuSel(null);
    setIconPopSel(null);
    setShapePopSel(null);
    setCtxMenu({ id, x, y, autoFocus });
  };

  // Empty-canvas context menu (ADR 0050): same semantics as double-click on
  // empty canvas (child of the selected topic, at the touch point in free mode).
  const openEmptyCtxMenu = (clientX: number, clientY: number) => {
    if (presentation || editing !== null) return;
    void probeSystemClip();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    cancelEmptyLongPress();
    panRef.current = null;
    setCtxMenu(null);
    setTbMenuSel(null);
    setEmptyCtxMenu({ x: clientX, y: clientY, cx: (clientX - rect.left) / zoomRef.current, cy: (clientY - rect.top) / zoomRef.current });
  };

  return {
    morePage, setMorePage, displayOpen, moreOpen, displayRowRef, backBtnRef, closeMore, backToMore,
    tbMenuSel, setTbMenuSel, tbMenuOpen,
    ctxMenu, setCtxMenu, ctxMenuOpen, closeCtxMenu, openCtxMenu,
    emptyCtxMenu, setEmptyCtxMenu, emptyCtxOpen, closeEmptyCtxMenu, openEmptyCtxMenu,
    emptyLongPressRef, cancelEmptyLongPress, nodeLongPressRef, ctxRef,
    iconPopSel, setIconPopSel, iconPopOpen,
    shapePopSel, setShapePopSel, shapePopOpen,
  };
}
