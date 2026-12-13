"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import type { TopicColor } from "@/lib/topic-color";
import { FULL_MAX_LEVEL, MAX_LEVEL_STORAGE_KEY, initialMaxLevel } from "@/lib/max-level";

/** View state (L5 lat 3 extraction): map/outline mode, depth cap, zoom,
 * stage viewport, outline filters, and per-map view persistence — moved
 * verbatim from mindmap-studio.tsx, logic unchanged. */
export function useViewState(opts: {
  activeId: string;
  stageRef: RefObject<HTMLDivElement | null>;
  zoomRef: RefObject<number>;
  pendingScrollRef: RefObject<{ wx: number; wy: number; anchorX: number; anchorY: number } | null>;
  marginFor: (stageW: number, stageH: number) => { x: number; y: number };
}) {
  const { activeId, stageRef, zoomRef, pendingScrollRef, marginFor } = opts;
  const [view, setView] = useState<"map" | "outline">("map");
  // Shown depth (Chi tiết tối đa): SSR/first-render default is Full (3) so
  // no Chủ đề is hidden unseen (ADR 0083 kept SSR==first render). On mount a
  // stored choice wins; with nothing stored the level stays Full on every
  // viewport (mobile previously defaulted to 2 and hid level-3 topics).
  // Explicit changes persist, so a returning user's choice survives reload.
  const [maxLevel, setMaxLevelState] = useState(FULL_MAX_LEVEL);
  useEffect(() => {
    const sync = () => {
      try {
        setMaxLevelState(initialMaxLevel(window.localStorage.getItem(MAX_LEVEL_STORAGE_KEY)));
      } catch { /* storage unavailable: stay at the Full default */ }
    };
    sync();
  }, []);
  const setMaxLevel = (v: number) => {
    setMaxLevelState(v);
    try { window.localStorage.setItem(MAX_LEVEL_STORAGE_KEY, String(v)); } catch { /* device preference only */ }
  };
  const [zoomLevel, setZoomLevel] = useState(1);
  // Stage viewport in scroll-content pixels; synced (rAF-throttled) from
  // scroll/resize so the floatbar can flip/clamp against what is visible.
  const [stageView, setStageView] = useState({ x: 0, y: 0, w: 0, h: 0 });
  const [onlyUnfinished, setOnlyUnfinished] = useState(false);
  const [outlineSort, setOutlineSort] = useState<"tree" | "due">("tree");
  const [topicColorFilter, setTopicColorFilter] = useState<TopicColor | null>(null);
  const [outlineQuery, setOutlineQuery] = useState("");
  const [committedQuery, setCommittedQuery] = useState("");
  // Per-Bản-đồ view (centre in world coords + zoom), device-local only.
  const VIEW_KEY = (id: string) => `kwanmind.view.v1:${id}`;
  const saveView = (id: string) => {
    const stage = stageRef.current;
    if (!stage) return;
    const m = marginFor(stage.clientWidth, stage.clientHeight);
    const z = zoomRef.current;
    try {
      window.localStorage.setItem(VIEW_KEY(id), JSON.stringify({
        wx: (stage.scrollLeft - m.x + stage.clientWidth / 2) / z,
        wy: (stage.scrollTop - m.y + stage.clientHeight / 2) / z,
        zoom: z,
      }));
    } catch { /* device preference only */ }
  };
  useEffect(() => {
    const t = window.setTimeout(() => saveView(activeId), 300);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stageView tick drives debounce via closure refs
  }, [stageView, zoomLevel, activeId]);
  const restoredForRef = useRef<string | null>(null);
  useEffect(() => {
    const id = activeId;
    if (restoredForRef.current === id) return;
    restoredForRef.current = id;
    try {
      const raw = window.localStorage.getItem(VIEW_KEY(id));
      if (!raw) return;
      const v = JSON.parse(raw) as { wx?: number; wy?: number; zoom?: number };
      if (typeof v.wx !== "number" || typeof v.wy !== "number" || typeof v.zoom !== "number") return;
      const raf = window.requestAnimationFrame(() => {
        const stage = stageRef.current;
        if (!stage) return;
        pendingScrollRef.current = { wx: v.wx!, wy: v.wy!, anchorX: stage.clientWidth / 2, anchorY: stage.clientHeight / 2 };
        zoomRef.current = v.zoom!;
        setZoomLevel(v.zoom!);
        // Same-zoom case: zoom effect never runs, apply next frame too.
        window.requestAnimationFrame(() => {
          const pend = pendingScrollRef.current;
          const st = stageRef.current;
          if (pend && st && restoredForRef.current === id) {
            const m = marginFor(st.clientWidth, st.clientHeight);
            st.scrollLeft = Math.max(0, m.x + pend.wx * v.zoom! - pend.anchorX);
            st.scrollTop = Math.max(0, m.y + pend.wy * v.zoom! - pend.anchorY);
            pendingScrollRef.current = null;
          }
        });
      });
      return () => window.cancelAnimationFrame(raf);
    } catch { /* ignore corrupt view */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refs/marginFor are stable across renders
  }, [activeId]);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let raf = 0;
    const sync = () => {
      raf = 0;
      setStageView((v) => {
        const next = {
          x: stage.scrollLeft,
          y: stage.scrollTop,
          w: stage.clientWidth,
          h: stage.clientHeight,
        };
        return v.x === next.x && v.y === next.y && v.w === next.w && v.h === next.h ? v : next;
      });
    };
    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(sync);
    };
    schedule();
    stage.addEventListener("scroll", schedule, { passive: true });
    const ro = new ResizeObserver(schedule);
    ro.observe(stage);
    return () => {
      stage.removeEventListener("scroll", schedule);
      ro.disconnect();
      if (raf) window.cancelAnimationFrame(raf);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- stageRef is stable
  }, [view]);

  return {
    view, setView,
    maxLevel, setMaxLevel,
    zoomLevel, setZoomLevel,
    stageView, setStageView,
    onlyUnfinished, setOnlyUnfinished,
    outlineSort, setOutlineSort,
    topicColorFilter, setTopicColorFilter,
    outlineQuery, setOutlineQuery,
    committedQuery, setCommittedQuery,
    saveView,
  };
}
