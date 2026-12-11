"use client";

import { useRef, useState, type ComponentType } from "react";
import type { FeatureChip, FeatureHandle } from "@/lib/features/ports";
import type { StudioStrings } from "./strings";

export const FEATURES_ENABLED_KEY = "kwanmind.features.v1";

export type FeaturePanelComponent = ComponentType<{
  t: StudioStrings;
  onClose?: () => void;
  tasks?: readonly { id: number; due: string | null; done: boolean | null; text?: string }[];
  onJump?: (id: number) => void;
}>;

export function useFeaturePanels() {
  const [enabledFeatures, setEnabledFeatures] = useState<Set<string>>(() => {
    try {
      const parsed = JSON.parse(window.localStorage.getItem(FEATURES_ENABLED_KEY) ?? "{}") as Record<string, unknown>;
      return new Set(Object.entries(parsed).filter(([, v]) => v === true).map(([k]) => k));
    } catch {
      return new Set();
    }
  });
  const [loadedFeatures, setLoadedFeatures] = useState<Set<string>>(new Set());
  const [featureRegisteredCommands, setFeatureRegisteredCommands] = useState<
    Array<{ featureId: string; id: string; label: { vi: string; en: string }; run: () => void }>
  >([]);
  const [pomodoroPanelOpen, setPomodoroPanelOpen] = useState(false);
  const [panelByFeature, setPanelByFeature] = useState<Record<string, FeaturePanelComponent>>({});
  const [panelFeatureId, setPanelFeatureId] = useState<string | null>(null);
  const [pomodoroChip, setPomodoroChip] = useState<FeatureChip | null>(null);
  const [featureLoadError, setFeatureLoadError] = useState<{ id: string } | null>(null);
  const featureHandlesRef = useRef<Map<string, FeatureHandle>>(new Map());
  const featureAutoLoadRef = useRef(false);

  return {
    enabledFeatures, setEnabledFeatures,
    loadedFeatures, setLoadedFeatures,
    featureRegisteredCommands, setFeatureRegisteredCommands,
    pomodoroPanelOpen, setPomodoroPanelOpen,
    panelByFeature, setPanelByFeature,
    panelFeatureId, setPanelFeatureId,
    pomodoroChip, setPomodoroChip,
    featureLoadError, setFeatureLoadError,
    featureHandlesRef,
    featureAutoLoadRef,
  };
}
