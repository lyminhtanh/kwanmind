"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { THEME_STORAGE_KEY, applyTheme, normalizeThemeMode, watchSystemTheme, type ThemeMode } from "@/lib/theme";
import type { MapState } from "@/lib/types";
import type { UiLang } from "./strings";

export function subscribeStored(): () => void {
  return () => undefined;
}

export function getNullSnapshot(): null {
  return null;
}

const RAIL_KEY = "kwanmind.rail";
const RAIL_WIDTH_KEY = "kwanmind.railWidth";

const UI_LANG_KEY = "kwanmind.uiLang";
function readStoredUiLang(): UiLang {
  try {
    const saved = window.localStorage.getItem(UI_LANG_KEY);
    if (saved === "vi" || saved === "en") return saved;
  } catch {
    // Fall through to the browser language.
  }
  try {
    return navigator.language.toLowerCase().startsWith("vi") ? "vi" : "en";
  } catch {
    return "vi";
  }
}
function getViSnapshot(): UiLang {
  return "vi";
}

const EASY_KEY = "kwanmind.easyRead";
const TEXT_SCALE_KEY = "kwanmind.textScale";
const TEXT_SCALES = [100, 112, 125] as const;
function readStoredEasy(): boolean {
  try {
    return window.localStorage.getItem(EASY_KEY) === "on";
  } catch {
    return false;
  }
}
function getFalseSnapshot(): boolean {
  return false;
}
function readStoredTextScale(): number {
  try {
    const v = Number(window.localStorage.getItem(TEXT_SCALE_KEY));
    return (TEXT_SCALES as readonly number[]).includes(v) ? v : 100;
  } catch {
    return 100;
  }
}
function get100Snapshot(): number {
  return 100;
}

function readStoredRailWidth(): number | null {
  try {
    const value = Number(window.localStorage.getItem(RAIL_WIDTH_KEY));
    return Number.isFinite(value) && value > 0 ? value : null;
  } catch {
    return null;
  }
}

function readStoredRail(): boolean | null {
  try {
    const value = window.localStorage.getItem(RAIL_KEY);
    return value === "open" ? true : value === "closed" ? false : null;
  } catch {
    return null;
  }
}

function readStoredTheme(): ThemeMode | null {
  try {
    // ADR 0102 Q1: stored "contrast" -> dark chrome (canvas preset handled
    // in useCanvasStyles); unknown values -> auto.
    return normalizeThemeMode(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function useUiPrefs(sessionMap: MapState) {
  const storedUi = useSyncExternalStore(subscribeStored, readStoredUiLang, getViSnapshot);
  const [uiOverride, setUiOverride] = useState<UiLang | null>(null);
  const ui = uiOverride ?? storedUi;
  const setUi = (lang: UiLang) => {
    setUiOverride(lang);
    try {
      localStorage.setItem(UI_LANG_KEY, lang);
    } catch {
      // Preference only.
    }
  };
  useEffect(() => {
    document.documentElement.lang = ui;
  }, [ui]);
  const storedEasy = useSyncExternalStore(subscribeStored, readStoredEasy, getFalseSnapshot);
  const [easyOverride, setEasyOverride] = useState<boolean | null>(null);
  const easyRead = easyOverride ?? storedEasy;
  const storedScale = useSyncExternalStore(subscribeStored, readStoredTextScale, get100Snapshot);
  const [scaleOverride, setScaleOverride] = useState<number | null>(null);
  const textScale = scaleOverride ?? storedScale;
  const setTextScale = (v: number) => {
    const clamped = TEXT_SCALES.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));
    setScaleOverride(clamped);
    try {
      localStorage.setItem(TEXT_SCALE_KEY, String(clamped));
    } catch {
      // Preference only.
    }
  };
  const setEasyRead = (on: boolean) => {
    setEasyOverride(on);
    try {
      localStorage.setItem(EASY_KEY, on ? "on" : "off");
    } catch {
      // Preference only.
    }
  };
  useEffect(() => {
    document.documentElement.classList.toggle("easy-read", easyRead);
    document.documentElement.style.setProperty("--text-scale", String(textScale / 100));
  }, [easyRead, textScale]);
  const [savedChip, setSavedChip] = useState(false);
  const savedFirstRef = useRef(true);
  useEffect(() => {
    if (savedFirstRef.current) {
      savedFirstRef.current = false;
      return;
    }
    if (!easyRead) return;
    const show = window.setTimeout(() => {
      setSavedChip(true);
      window.setTimeout(() => setSavedChip(false), 2000);
    }, 800);
    return () => window.clearTimeout(show);
  }, [sessionMap, easyRead]);
  const storedRail = useSyncExternalStore(subscribeStored, readStoredRail, getNullSnapshot);
  const [railOverride, setRailOverride] = useState<boolean | null>(null);
  const railOpen = railOverride ?? storedRail ?? false;
  const setRailOpen = (open: boolean) => setRailOverride(open);
  const storedRailWidth = useSyncExternalStore(subscribeStored, readStoredRailWidth, getNullSnapshot);
  const [railWidthOverride, setRailWidthOverride] = useState<number | null>(null);
  const railWidth = railWidthOverride ?? storedRailWidth ?? 360;
  // ADR 0083: start from the server snapshot (1280) and sync on mount/resize,
  // so the first client render matches SSR instead of branching on window.
  const [vw, setVw] = useState(1280);
  useEffect(() => {
    const onResize = () => setVw(window.innerWidth);
    const t = window.setTimeout(onResize, 0);
    window.addEventListener("resize", onResize);
    return () => { window.clearTimeout(t); window.removeEventListener("resize", onResize); };
  }, []);
  const railMax = Math.min(480, Math.floor(vw * 0.45));
  const railMin = Math.min(260, railMax);
  const effRailWidth = Math.max(railMin, Math.min(railMax, railWidth));
  const setRailWidth = (w: number) =>
    setRailWidthOverride(Math.max(railMin, Math.min(railMax, Math.round(w))));
  useEffect(() => {
    if (railOverride === null) return;
    try {
      localStorage.setItem(RAIL_KEY, railOverride ? "open" : "closed");
    } catch {
      // Preference is a nicety, not data.
    }
  }, [railOverride]);
  useEffect(() => {
    if (railWidthOverride === null) return;
    try {
      localStorage.setItem(RAIL_WIDTH_KEY, String(railWidthOverride));
    } catch {
      // Preference only.
    }
  }, [railWidthOverride]);
  const storedTheme = useSyncExternalStore(subscribeStored, readStoredTheme, getNullSnapshot);
  const [themeOverride, setThemeOverride] = useState<ThemeMode | null>(null);
  const theme = themeOverride ?? storedTheme ?? "auto";
  const setTheme = (value: ThemeMode) => setThemeOverride(value);
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== "undefined" ? window.matchMedia("(prefers-color-scheme: dark)").matches : false,
  );
  useEffect(() => watchSystemTheme(setSystemDark), []);
  useEffect(() => {
    // Do not persist the pre-hydration "auto" fallback over a stored explicit
    // Theme before useSyncExternalStore has read it (ADR 0106 preset-driven
    // chrome made that overwrite visible within one frame).
    applyTheme(theme, themeOverride !== null || storedTheme !== null);
  }, [theme, themeOverride, storedTheme]);

  return {
    ui, setUi, setUiOverride,
    easyRead, setEasyRead,
    textScale, setTextScale,
    savedChip,
    railOpen, setRailOpen, setRailOverride, railMin, railMax,
    railWidth, effRailWidth, setRailWidth,
    vw,
    theme, setTheme, systemDark,
  };
}
