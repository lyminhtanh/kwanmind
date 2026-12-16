import { useRef } from "react";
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
  /** Canvas zoom: below 0.3 the 2-column grid would make each button
   *  <48px wide on screen, so the actions stack in 1 column. */
  zoom?: number;
};

export function NodeEditField({ nodeId, ariaLabel, editText, labels, onDraftChange, onFinish, onCancel, onSplit, onCommitSibling, onCommitChild, onIndent, onOutdent, onLearnEdit, registerRef, zoom = 1 }: Props) {
  const composingRef = useRef(false);
  // eslint-disable-next-line react-hooks/purity -- event timestamp, not render output
  const mountedAtRef = useRef(performance.now());
  // ADR 0146: above 100% zoom the editor counter-scales (1/zoom at natural
  // 100% width) so screen size stays constant instead of ballooning/clipping.
  const counter = zoom > 1 ? { transform: `scale(${1 / zoom})`, transformOrigin: "0 0" } : undefined;
  return (
    <>
      <textarea
        ref={registerRef}
        className="edit"
        style={counter}
        rows={1}
        autoFocus
        value={editText}
        aria-label={ariaLabel}
        onChange={(e) => onDraftChange(e.target.value, e.currentTarget)}
        onBlur={(e) => {
          // tapfix 2026-12-16: ignore an early blur (<500ms after mount)
          // caused by the synthesized click of the opening double-tap,
          // not a deliberate user focus move — refocus instead of finish.
          // ADR 0153: with the modal centred, that synthesized click can
          // land ON a modal button (relatedTarget = button) — the button
          // exception must not finish here either; a deliberate button tap
          // still dispatches its click after pointerup.
          if (performance.now() - mountedAtRef.current < 500 && e.isTrusted) {
            e.preventDefault();
            e.currentTarget.focus();
            return;
          }
          onFinish();
        }}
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
      <span style={counter} className={zoom > 0 && zoom < 0.3 ? "km-edit-actions km-edit-actions-stack" : "km-edit-actions"}>
        <button type="button" className="km-edit-btn km-edit-btn-child" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); onLearnEdit(); onCommitChild(); }}>{labels.addChild}</button>
        {nodeId !== 1 ? <button type="button" className="km-edit-btn km-edit-btn-sibling" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); onLearnEdit(); onCommitSibling(); }}>{labels.addSibling}</button> : null}
        <button type="button" className="km-edit-btn km-edit-btn-done" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); onLearnEdit(); onFinish(); }}>{labels.done}</button>
        <button type="button" className="km-edit-btn km-edit-btn-cancel" onPointerDown={(e) => { e.preventDefault(); e.stopPropagation(); }} onClick={(e) => { e.stopPropagation(); onLearnEdit(); onCancel(); }}>{labels.cancel}</button>
      </span>
    </>
  );
}
