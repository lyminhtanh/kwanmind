"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Viewport + keyboard state (ADR 0083): server-default initial values,
 * synced in effects, so the first client render matches SSR instead of
 * branching on window. Covers window width, the 899px/480px breakpoints,
 * and the visualViewport keyboard inset (`--keyboard-inset`).
 */
export function useViewport() {
  // ADR 0083: start from the server snapshot (1280) and sync on mount/resize,
  // so the first client render matches SSR instead of branching on window.
  const [vw, setVw] = useState(1280);
  useEffect(() => {
    const onResize = () => setVw(window.innerWidth);
    const t = window.setTimeout(onResize, 0);
    window.addEventListener("resize", onResize);
    return () => { window.clearTimeout(t); window.removeEventListener("resize", onResize); };
  }, []);
  // ADR 0083: server-default initial values, synced in effects below.
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 899px)");
    const onChange = () => setNarrow(mq.matches);
    const t = window.setTimeout(onChange, 0);
    mq.addEventListener("change", onChange);
    return () => { window.clearTimeout(t); mq.removeEventListener("change", onChange); };
  }, []);
  const [narrow480, setNarrow480] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 480px)");
    const onChange = () => setNarrow480(mq.matches);
    const t = window.setTimeout(onChange, 0);
    mq.addEventListener("change", onChange);
    return () => { window.clearTimeout(t); mq.removeEventListener("change", onChange); };
  }, []);
  // ADR 0083: read the breakpoint straight into the ref (refs render no
  // HTML, so this cannot mismatch SSR) — the stage callback runs at commit,
  // before the narrow480 mount sync, and must branch on the real width.
  const firstNarrowRef = useRef(
    typeof window !== "undefined" && window.matchMedia("(max-width: 899px)").matches,
  );
  const [kbInset, setKbInset] = useState(0);
  const [vvHeight, setVvHeight] = useState(800);
  const [vvBottom, setVvBottom] = useState(800);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const onResize = () => {
      const inset = Math.max(0, window.innerHeight - vv.height);
      setKbInset(inset);
      setVvHeight(vv.height);
      setVvBottom(vv.offsetTop + vv.height);
      document.documentElement.style.setProperty("--keyboard-inset", `${inset}px`);
    };
    const t = window.setTimeout(onResize, 0);
    vv.addEventListener("resize", onResize);
    vv.addEventListener("scroll", onResize);
    return () => {
      window.clearTimeout(t);
      vv.removeEventListener("resize", onResize);
      vv.removeEventListener("scroll", onResize);
      document.documentElement.style.removeProperty("--keyboard-inset");
    };
  }, []);

  return { vw, narrow, narrow480, firstNarrowRef, kbInset, vvHeight, vvBottom };
}
