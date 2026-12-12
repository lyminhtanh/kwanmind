"use client";

import { useEffect, useRef, type Dispatch, type SetStateAction } from "react";
import {type MapState} from "@/lib/mindmap";
import {getTopic} from "@/lib/tree";
import { hasMediaRefs, parseTopicClipboard, serializeTopicBranch, type TopicClipboardPayload } from "@/lib/topic-clipboard";

/**
 * Topic clipboard (ADR 0052): in-tab memory state + a live snapshot ref so the
 * keyboard copy/paste handler (registered in a long-lived effect) reads fresh
 * map/selection instead of a stale closure. The system-clipboard probe and the
 * actual paste into the session stay with the host / useLibrarySession.
 */
export function useTopicClipboard(args: {
  map: MapState;
  multi: number[];
  sel: number;
  locked: boolean;
  topicClip: TopicClipboardPayload | null;
  setTopicClipText: Dispatch<SetStateAction<string | null>>;
  setClipNotice: Dispatch<SetStateAction<string | null>>;
  mediaNotCopied: string;
  pastePayloadAt: (payload: TopicClipboardPayload, parentId: number, insertAfterId?: number) => void;
  probeSystemClip: () => Promise<void>;
}) {
  const { map, multi, sel, locked, topicClip, setTopicClipText, setClipNotice, mediaNotCopied, pastePayloadAt, probeSystemClip } = args;
  const clipRef = useRef({ map, multi, sel, locked });
  useEffect(() => { clipRef.current = { map, multi, sel, locked }; }, [map, multi, sel, locked]);

  // Returns true when the key was a topic copy/paste chord (caller returns).
  const handleTopicClipKey = (e: KeyboardEvent): boolean => {
    if (!((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === "c" || e.key.toLowerCase() === "v"))) return false;
    const pasteAsSiblingKey = e.key.toLowerCase() === "v" && !e.shiftKey; // ADR 0052 amended: plain V pastes as sibling, Shift+V as child
    e.preventDefault();
    const cur = clipRef.current;
    if (e.key.toLowerCase() === "c") {
      const text = serializeTopicBranch(cur.map, cur.multi.length ? cur.multi : [cur.sel]);
      if (text) { setTopicClipText(text); try { void navigator.clipboard?.writeText(text).catch(() => {}); } catch { /* memory fallback */ } }
    } else if (!cur.locked) {
      void (async () => {
        let payload = topicClip;
        try { const sys = await navigator.clipboard?.readText(); const pp = sys ? parseTopicClipboard(sys) : null; if (pp) payload = pp; } catch { /* memory */ }
        if (payload) { if (hasMediaRefs(payload)) setClipNotice(mediaNotCopied); const selNode = getTopic(cur.map, cur.sel); const asSibling = pasteAsSiblingKey && selNode && selNode.id !== 1; pastePayloadAt(payload!, asSibling ? selNode!.parent : cur.sel, asSibling ? selNode!.id : undefined); void probeSystemClip(); }
      })();
    }
    return true;
  };
  return { handleTopicClipKey };
}
