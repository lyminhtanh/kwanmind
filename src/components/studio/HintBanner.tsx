"use client";

// ADR 0097 L7 slice 3: hint banner JSX extracted from mindmap-studio.
// Text selection, visibility condition inputs and dismiss behaviour are
// passed in by the studio and unchanged; hint logic stays in useHints/studio.

import type { HintId } from "./useHints";
import type { StudioStrings } from "./strings";

export interface HintBannerArgs {
  activeHint: { id: HintId; sig: string } | null;
  candidateSig: string | null;
  focusMode: boolean;
  suppressForSampleChild: boolean;
  t: StudioStrings;
  onDismiss: (id: HintId) => void;
}

export function HintBanner({ activeHint, candidateSig, focusMode, suppressForSampleChild, t, onDismiss }: HintBannerArgs) {
  if (!activeHint || candidateSig !== activeHint.sig || focusMode || suppressForSampleChild) return null;
  // Reaudit r3 #1: the Outline keyboard hint duplicates the in-flow keys-hint
  // line inside the Dàn ý panel and, as a fixed bubble, covered rows/dock/
  // Export. Never render it as a bubble (hidden on coarse pointers too).
  if (activeHint.id === "outline") return null;
  return (
    <div className="km-smartchip" data-hint-id={activeHint.id} role="status">
      <span>
        {activeHint.id === "edit"
          ? t.hintEdit
          : activeHint.id === "crosslink"
            ? t.hintLink
            : activeHint.id === "child"
              ? t.hintChild
              : activeHint.id === "auto"
                ? t.hintAutoMode
                : activeHint.id === "topdown"
                  ? t.hintTopdownMode
                  : activeHint.id === "balanced"
                    ? t.hintBalancedMode
                  : activeHint.id === "radial"
                    ? t.hintRadialMode
                  : activeHint.id === "free"
                  ? t.hintFreeMode
                  : activeHint.id === "level"
                    ? t.hintLevel
                    : activeHint.id === "lock"
                      ? t.lockHint
                      : activeHint.id === "longpress"
                        ? t.hintLongPress
                        : activeHint.id === "doubletap"
                          ? t.hintDoubleTap
                          : activeHint.id === "grip"
                            ? t.hintGrip
                            : t.hintOutline}
      </span>
      <button aria-label={t.dismissHint} onClick={() => onDismiss(activeHint.id)}>
        {"×"}
      </button>
    </div>
  );
}
