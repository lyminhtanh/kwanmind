// ADR 0097 L6: node drag window listeners extracted from mindmap-studio.
// The host passes the pointer-down snapshot (map/displayMap/mode/zoom/
// maxLevel) explicitly plus the setSession callback; listener registration
// order and stale-snapshot semantics are unchanged (values captured at
// pointer-down, exactly as the former closure captured them).

import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import {childrenOf, getTopic} from "@/lib/tree";
import type { MapState } from "@/lib/types";
import {type LayoutMode} from "@/lib/layout-mode";
import { applyDrop, type SessionState } from "@/lib/studio";
import type { HintId } from "@/components/studio/useHints";

export interface DragState {
  ids: number[];
  startX: number;
  startY: number;
  dx: number;
  dy: number;
  moved: boolean;
}

export interface NodeDragOptions {
  start: DragState;
  zoomLevel: number;
  mode: LayoutMode;
  map: MapState;
  displayMap: MapState;
  maxLevel: number;
  dragRef: MutableRefObject<DragState | null>;
  dragAbortRef: MutableRefObject<(() => void) | null>;
  setDrag: Dispatch<SetStateAction<DragState | null>>;
  setSession: Dispatch<SetStateAction<SessionState>>;
  learnHint: (id: HintId) => void;
  showMoveToast: () => void;
  requestReparentConfirm?: (req: { ids: number[]; targetId: number; dx: number; dy: number; free: boolean; reorderBeforeId: number | null }) => boolean;
}

export function startNodeDrag(opts: NodeDragOptions): void {
  const { zoomLevel, mode, map, displayMap, maxLevel, dragRef, dragAbortRef, setDrag, setSession, learnHint, showMoveToast, requestReparentConfirm } = opts;
  dragRef.current = opts.start;
  setDrag(opts.start);

  let dropEl: HTMLElement | null = null;
  const onMove = (ev: PointerEvent) => {
    const cur = dragRef.current;
    if (!cur) return;
    if (Math.hypot(ev.clientX - cur.startX, ev.clientY - cur.startY) > 6) {
      const hit = (document.elementsFromPoint(ev.clientX, ev.clientY) as HTMLElement[]).map((el) => el.closest("[data-node-id]") as HTMLElement | null).find((el) => el && !cur.ids.includes(Number(el.dataset.nodeId))) ?? null;
      if (hit !== dropEl) { dropEl?.classList.remove("km-drop-target"); dropEl = hit && cur.ids.length === 1 && Number(hit.dataset.nodeId) !== cur.ids[0] ? hit : null; dropEl?.classList.add("km-drop-target"); }
    }
    const dx = (ev.clientX - cur.startX) / zoomLevel;
    const dy = (ev.clientY - cur.startY) / zoomLevel;
    const moved = cur.moved || Math.hypot(dx, dy) > 6;
    const next = { ...cur, dx: moved ? dx : 0, dy: moved ? dy : 0, moved };
    dragRef.current = next;
    setDrag(next);
  };
  const abortDrag = () => {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    if (dragAbortRef.current === abortDrag) dragAbortRef.current = null;
    dragRef.current = null;
    setDrag(null);
    dropEl?.classList.remove("km-drop-target");
  };
  const onUp = (ev: PointerEvent) => {
    if (dragAbortRef.current === abortDrag) dragAbortRef.current = null;
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    const cur = dragRef.current;
    dragRef.current = null;
    setDrag(null);
    dropEl?.classList.remove("km-drop-target");
    if (!cur || !cur.moved) return;
    const targetEl = (document.elementsFromPoint(ev.clientX, ev.clientY) as HTMLElement[]).map((el) => el.closest("[data-node-id]") as HTMLElement | null).find((el) => el && !cur.ids.includes(Number(el.dataset.nodeId))) ?? null;
    const targetId = Number(targetEl?.getAttribute("data-node-id"));
    let reorderBeforeId: number | null = null;
    if (mode !== "free" && mode !== "radial" && cur.ids.length === 1 && cur.ids[0] !== 1) {
      const draggedId = cur.ids[0];
      const topic = getTopic(map, draggedId);
      const shown = getTopic(displayMap, draggedId);
      if (topic && shown) {
        const sibs = childrenOf(displayMap, topic.parent)
          .filter((c) => c.id !== draggedId && c.level <= maxLevel);
        const below = mode === "topdown"
          ? sibs.find((c) => c.x > shown.x + cur.dx)
          : sibs.find((c) => c.y > shown.y + cur.dy);
        reorderBeforeId = below ? below.id : null;
      }
    }
    if (targetId) {
      // Reparent = a top dragged topic whose current parent is not the drop
      // target, and the target is not inside a dragged branch (applyDrop
      // would refuse that cycle anyway). Sibling reorder drops (no target)
      // and free moves on empty space never reach here.
      const draggedSet = new Set(cur.ids);
      let ancestor: number | undefined = getTopic(map, targetId)?.parent;
      let targetInsideDragged = draggedSet.has(targetId);
      while (!targetInsideDragged && ancestor) { if (draggedSet.has(ancestor)) targetInsideDragged = true; ancestor = getTopic(map, ancestor)?.parent; }
      const reparented = !targetInsideDragged && cur.ids.some((id) => {
        const before = getTopic(map, id);
        return before && !draggedSet.has(before.parent) && before.parent !== targetId && before.id !== targetId;
      });
      if (reparented) learnHint(mode === "free" ? "free" : "auto");
      if (reparented && requestReparentConfirm?.({ ids: cur.ids, targetId, dx: cur.dx, dy: cur.dy, free: mode === "free", reorderBeforeId })) return;
    }
    showMoveToast();
    setSession((s) =>
      applyDrop(s, {
        ids: cur.ids,
        targetId: targetId || null,
        dx: cur.dx,
        dy: cur.dy,
        free: mode === "free",
        reorderBeforeId,
      }),
    );
  };
  dragAbortRef.current = abortDrag;
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", onUp);
}
