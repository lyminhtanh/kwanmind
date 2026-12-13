import { useLayoutEffect, useRef, useState } from "react";
import { isImeComposing, normalizeEditDraft } from "../../lib/studio";

type Props = {
  nodeId: number;
  ariaLabel: string;
  editText: string;
  labels: { addChild: string; addSibling: string; done: string; cancel: string };
  onDraftChange: (value: string, el: HTMLTextAreaElement) => void;
  onFinish: () => void;
  onCancel: () => void;
  onSplit: (pos: number) => void;
  onCommitSibling: () => void;
  onCommitChild: () => void;
  onIndent: () => void;
  onOutdent: () => void;
  onLearnEdit: () => void;
  registerRef: (el: HTMLTextAreaElement | null) => void;
  /** M8: canvas zoom so the action row counter-scales (>=48px on-screen)
      and can shift left inside the viewport near the right edge. */
  zoom?: number;
};

export function NodeEditField({ nodeId, ariaLabel, editText, labels, onDraftChange, onFinish, onCancel, onSplit, onCommitSibling, onCommitChild, onIndent, onOutdent, onLearnEdit, registerRef, zoom = 1 }: Props) {
  const composingRef = useRef(false);
  const invZoom = zoom > 0 ? Math.max(1, 1 / zoom) : 1;
  const actionsRef = useRef<HTMLSpanElement>(null);
  const [shift, setShift] = useState(0);
  const shiftRef = useRef(0);
  // M8: the counter-scaled row can extend past the right viewport edge when
  // the edited node sits near it; shift left (local units, pre-zoom) so the
  // row's on-screen right edge stays inside the viewport.
  useLayoutEffect(() => {
    const el = actionsRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const unshiftedRight = rect.right + shiftRef.current * zoom;
      const overflow = unshiftedRight - (document.documentElement.clientWidth - 8);
      const next = overflow > 0 && zoom > 0 ? Math.round(overflow / zoom) : 0;
      if (Math.abs(shiftRef.current - next) > 1) { shiftRef.current = next; setShift(next); }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [invZoom, zoom]);
  return (
    <>
      <textarea
        ref={registerRef}
        className="edit"
        rows={1}
        autoFocus
        value={editText}
        aria-label={ariaLabel}
        onChange={(e) => onDraftChange(e.target.value, e.currentTarget)}
        onBlur={onFinish}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        onCompositionStart={() => { composingRef.current = true; }}
        onCompositionEnd={() => { composingRef.current = false; }}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (isImeComposing(e.nativeEvent) || composingRef.current) {
            if (e.key === "Tab") e.preventDefault();
            return;
          }
          if (e.key === "F2") return;
          if (e.key === "Escape") {
            // ADR 0072: Esc discards the draft on the Map too; guardFinishing wins over onBlur.
            e.preventDefault();
            onLearnEdit();
            onCancel();
          } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            onLearnEdit();
            onFinish();
          } else if (e.key === "Enter" && e.altKey) {
            e.preventDefault();
            if (nodeId !== 1) {
              const pos = e.currentTarget.selectionStart ?? normalizeEditDraft(editText).length;
              onLearnEdit();
              onSplit(pos);
            }
          } else if (e.key === "Tab" && e.shiftKey) {
            e.preventDefault();
            onLearnEdit();
            onOutdent();
          } else if (e.key === "Enter") {
            e.preventDefault();
            onLearnEdit();
            onCommitSibling();
          } else if (e.key === "Tab") {
            e.preventDefault();
            onLearnEdit();
            onIndent();
          }
        }}
      />
      <span className="km-edit-actions" ref={actionsRef} style={{ transform: `translateX(${-shift}px) scale(${invZoom})`, transformOrigin: "top left" }}>
        <button type="button" className="km-edit-btn" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); onLearnEdit(); onCommitChild(); }}>{labels.addChild}</button>
        {nodeId !== 1 ? <button type="button" className="km-edit-btn" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); onLearnEdit(); onCommitSibling(); }}>{labels.addSibling}</button> : null}
        <button type="button" className="km-edit-btn" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); onLearnEdit(); onFinish(); }}>{labels.done}</button>
        <button type="button" className="km-edit-btn" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); onLearnEdit(); onCancel(); }}>{labels.cancel}</button>
      </span>
    </>
  );
}
