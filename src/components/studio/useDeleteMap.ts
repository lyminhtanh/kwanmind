"use client";

import type { Dispatch, RefObject, SetStateAction } from "react";
import type { MapState } from "@/lib/types";
import { trashEntry } from "@/lib/library-flush";
import { TRASH_RETENTION_MS, type LibraryState } from "@/lib/library";

/** Trash (soft-delete) a library map behind the synchronous window.confirm
 *  (ADR 0053), keeping ≥1 live map by opening a fresh blank when needed.
 *  The blank-entry factory stays with the host (it needs newMapId/blankState). */
export function useDeleteMap(args: {
  lib: LibraryState;
  map: MapState;
  activeId: string;
  activeUpdatedAt: number;
  locale: string;
  deleteMapConfirm: string;
  makeBlank: (now: number) => { id: string; name: string; updatedAt: number; state: MapState; folderId: null };
  setLibEdited: Dispatch<SetStateAction<LibraryState | null>>;
  setTrashToast: Dispatch<SetStateAction<{ id: string; name: string } | null>>;
  trashToastTimerRef: RefObject<number | null>;
}) {
  const { lib, map, activeId, activeUpdatedAt, locale, deleteMapConfirm, makeBlank, setLibEdited, setTrashToast, trashToastTimerRef } = args;

  const deleteMap = (id: string) => {
    const entry = lib.entries.find((e) => e.id === id);
    if (!entry || entry.trashedAt) return;
    if (!window.confirm(deleteMapConfirm.replace("{name}", entry.name).replace("{expiry}", new Date(Date.now() + TRASH_RETENTION_MS).toLocaleDateString(locale)))) return;
    const now = Date.now();
    // Floor (ADR 0053 #9) lives in the seam: keep ≥1 live Bản đồ.
    const next = trashEntry({ lib, map, activeUpdatedAt }, id, now, makeBlank);
    setLibEdited(next);
    setTrashToast({ id, name: entry.name });
    if (trashToastTimerRef.current !== null) window.clearTimeout(trashToastTimerRef.current);
    trashToastTimerRef.current = window.setTimeout(() => setTrashToast(null), 8000);
  };
  return { deleteMap };
}
