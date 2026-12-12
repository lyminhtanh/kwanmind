"use client";

import { useEffect, useRef, useState } from "react";
import {childrenOf, getTopic} from "@/lib/tree";
import type { MapState } from "@/lib/types";
import { addTopic, setText } from "@/lib/mindmap";
import {
  loadFirstMap,
  saveFirstMap,
  type FirstMapEvent,
  type FirstMapServices,
  type FirstMapState as GuideFlowState,
} from "@/lib/guide/first-map";

export function useGuideFlow(args: {
  map: MapState;
  curLang: string;
  locked: boolean;
  lockedReviewHint: string;
  reviewRename: string;
  reviewAdd: string;
  reviewNothing: string;
  commit: (next: MapState) => void;
}) {
  const { map, curLang, locked, lockedReviewHint, reviewRename, reviewAdd, reviewNothing, commit } = args;
  const [guideInit] = useState(loadFirstMap);
  const [flow, setFlow] = useState<GuideFlowState>(guideInit.state);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideSeed, setGuideSeed] = useState<string | null>(null);
  const openGuideWith = (q: string) => { setGuideSeed(q); setGuideOpen(true); };
  const [flowBusy, setFlowBusy] = useState(false);
  const flowBusyRef = useRef(false);
  const guideBtnRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    saveFirstMap(flow);
  }, [flow]);

  const guideServices: FirstMapServices = {
    apply: async (payload, signal) => {
      if (locked) throw new Error(lockedReviewHint);
      if (signal.aborted) throw new Error("aborted");
      let next = map;
      const name = payload.centerName.trim();
      const rootNow = getTopic(map, 1);
      if (name && rootNow && name !== (rootNow.text[curLang] ?? "")) {
        next = setText(next, 1, curLang, name);
      }
      for (const b of payload.branches) {
        const nm = b.trim();
        if (!nm) continue;
        if (childrenOf(next, 1).some((c) => (c.text[curLang] ?? "").trim().toLowerCase() === nm.toLowerCase())) continue;
        next = addTopic(next, 1, curLang, nm).state;
      }
      if (next !== map) commit(next);
    },
  };
  const runFlow = (ev: FirstMapEvent) => {
    if (flowBusyRef.current) return;
    flowBusyRef.current = true;
    setFlowBusy(true);
    void (async () => {
      const { runFirstMap } = await import("@/lib/guide/first-map-machine");
      return runFirstMap(flow, ev, guideServices);
    })()
      .then((next) => setFlow(next))
      .finally(() => {
        flowBusyRef.current = false;
        setFlowBusy(false);
      });
  };
  const guideReviewLines: string[] = [];
  if (flow.step === "review") {
    const rootNow = getTopic(map, 1);
    const nm = (flow.centerName ?? "").trim();
    if (rootNow && nm && nm !== (rootNow.text[curLang] ?? "")) {
      guideReviewLines.push(`${reviewRename}: ${rootNow.text[curLang] ?? ""} → ${nm}`);
    }
    for (const b of flow.branches) {
      if (!childrenOf(map, 1).some((c) => (c.text[curLang] ?? "").trim().toLowerCase() === b.toLowerCase())) {
        guideReviewLines.push(`${reviewAdd}: ${b}`);
      }
    }
    if (!guideReviewLines.length) guideReviewLines.push(reviewNothing);
  }

  return {
    guideInit,
    flow,
    guideOpen,
    setGuideOpen,
    guideSeed,
    openGuideWith,
    flowBusy,
    guideBtnRef,
    runFlow,
    guideReviewLines,
  };
}
