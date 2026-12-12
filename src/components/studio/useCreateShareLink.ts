"use client";

import type { Dispatch, SetStateAction } from "react";
import {type MapState} from "@/lib/mindmap";
import {mapTitle} from "@/lib/sample";

/** Create a share link: over-size pre-flight, then the synchronous privacy
 *  window.confirm, then encode + copy + remember on this device (ADR 0093). */
export function useCreateShareLink(args: {
  map: MapState;
  shareExpiryDays: 0 | 1 | 7 | 30;
  shareTooLargePrecheck: string;
  sharePrivacy: string;
  shareCopied: string;
  shareCopyFailed: string;
  shareTooLarge: string;
  setShareOver: Dispatch<SetStateAction<{ length: number; overBy: number; max: number } | null>>;
  setIoText: Dispatch<SetStateAction<string>>;
  setShareListVersion: Dispatch<SetStateAction<number>>;
  ioFeedback: (msg: string, err: boolean) => void;
}) {
  const { map, shareExpiryDays, shareTooLargePrecheck, sharePrivacy, shareCopied, shareCopyFailed, shareTooLarge, setShareOver, setIoText, setShareListVersion, ioFeedback } = args;

  const createShareLink = async () => {
    const { encodeShareFragment, estimateShareLength, SHARE_HASH_PREFIX, SHARE_MAX_CHARS, ShareLinkError } = await import("@/lib/share-link");
    // eslint-disable-next-line react-hooks/purity -- event-handler timestamp/id, not render
    const shareOpts = { expiryDays: shareExpiryDays, createdAt: Date.now() } as const;
    // Pre-flight (item #6): warn with the overage BEFORE the privacy confirm,
    // so an oversized map never dead-ends after the user already confirmed.
    try {
      const est = await estimateShareLength(map, shareOpts);
      if (!est.fits) {
        setShareOver({ length: est.length, overBy: est.overBy, max: est.max });
        ioFeedback(shareTooLargePrecheck.replace("{len}", String(est.length)).replace("{over}", String(est.overBy)).replace("{max}", String(est.max)), true);
        return;
      }
      setShareOver(null);
    } catch { /* unsupported browser: fall through to the confirm + encode path */ }
    if (!window.confirm(sharePrivacy)) return;
    try {
      const frag = await encodeShareFragment(map, shareOpts);
      const url = `${window.location.pathname}${window.location.search}${SHARE_HASH_PREFIX}${frag}`;
      const full = new URL(url, window.location.href).href;
      let copied = false;
      try { await navigator.clipboard.writeText(full); copied = true; } catch { /* show in panel text */ }
      setIoText(full);
      // ADR 0093 Decision 3: remember this link on this device only.
      try {
        const { recordCreatedShareLink } = await import("@/lib/share-list");
        const { shareExpiryFromDays } = await import("@/lib/share-link");
        const expiresAt = shareExpiryFromDays(shareExpiryDays, shareOpts.createdAt) ?? undefined;
        recordCreatedShareLink({ title: mapTitle(map), createdAt: shareOpts.createdAt, ...(expiresAt ? { expiresAt } : {}), url: full });
        setShareListVersion((v) => v + 1);
      } catch { /* storage unavailable: link still copied/shown */ }
      ioFeedback(copied ? shareCopied : shareCopyFailed, !copied);
    } catch (e) {
      if (e instanceof ShareLinkError && e.code === "too-large") ioFeedback(shareTooLarge.replace("{max}", String(SHARE_MAX_CHARS)), true);
      else ioFeedback(e instanceof Error ? e.message : String(e), true);
    }
  };
  return { createShareLink };
}
