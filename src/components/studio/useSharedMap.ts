"use client";

import { useEffect, useState, type Dispatch, type SetStateAction } from "react";
import {mapTitle} from "@/lib/sample";
import type { MapState } from "@/lib/types";
import { addLibraryEntry, withActiveState } from "@/lib/mindmap";
import { setActiveLibraryEntry } from "@/lib/library";
import {type LibraryState} from "@/lib/library";

export function useSharedMap(args: {
  lib: LibraryState;
  map: MapState;
  activeUpdatedAt: number;
  setLibEdited: Dispatch<SetStateAction<LibraryState | null>>;
  setIoOpen: Dispatch<SetStateAction<boolean>>;
  setIoText: Dispatch<SetStateAction<string>>;
  setIoErr: Dispatch<SetStateAction<boolean>>;
  setIoMsg: Dispatch<SetStateAction<string>>;
  shareSaved: string;
  onCopySaved?: () => void;
}) {
  const { lib, map, activeUpdatedAt, setLibEdited, onCopySaved } = args;
  // ADR 0037: shared-map read-only view decoded from `#map=`; never touches the library until explicit save.
  const [sharedMap, setSharedMap] = useState<MapState | null>(null);
  const [sharedCreatedAt, setSharedCreatedAt] = useState<number | undefined>(undefined);
  const [sharedError, setSharedError] = useState(false);
  const [sharedExpired, setSharedExpired] = useState(false);
  // ADR 0093 Decision 1: sender-chosen share-link expiry; 0 = never (default,
  // so links created before this choice behave exactly as before).
  const [shareExpiryDays, setShareExpiryDays] = useState<0 | 1 | 7 | 30>(0);
  useEffect(() => {
    // Lazy (ADR 0045): share-link chunk loads only when a #map= link is opened.
    if (!window.location.hash.startsWith("#map=")) return;
    let cancelled = false;
    void (async () => {
      const { shareFragmentFromHash, decodeShareFragmentMeta } = await import("@/lib/share-link");
      const frag = shareFragmentFromHash(window.location.hash);
      if (!frag) return;
      try { const { state: s, createdAt } = await decodeShareFragmentMeta(frag); if (!cancelled) { setSharedMap(s); setSharedCreatedAt(createdAt); } }
      catch (e) {
        if (cancelled) return;
        if (e && typeof e === "object" && "code" in e && e.code === "expired") setSharedExpired(true);
        else setSharedError(true);
      }
    })();
    return () => { cancelled = true; };
  }, []);
  const saveSharedCopy = () => {
    if (!sharedMap) return;
    const entryId = globalThis.crypto?.randomUUID?.() ?? `map-${Date.now()}`;
    const flushed = withActiveState(lib, map, activeUpdatedAt);
    setLibEdited(addLibraryEntry(flushed, { id: entryId, name: mapTitle(sharedMap), updatedAt: Date.now(), state: sharedMap, folderId: null }));
    // Open the saved copy (queued after the add above), not the Files/sync dialog.
    setLibEdited((prev) => (prev ? setActiveLibraryEntry(prev, entryId) : prev));
    setSharedMap(null);
    history.replaceState(null, "", window.location.pathname + window.location.search);
    onCopySaved?.();
  };
  return {
    sharedMap, setSharedMap, sharedCreatedAt, setSharedCreatedAt,
    sharedError, setSharedError, sharedExpired, setSharedExpired,
    shareExpiryDays, setShareExpiryDays, saveSharedCopy,
  };
}
