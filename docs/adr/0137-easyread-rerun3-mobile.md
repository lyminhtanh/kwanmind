# 0137 — Mobile rerun 3: icon-only OFF fit, onboarding yields to sheet/menu, collapsed bar above dock, hydration-safe onboarding state

Status: Accepted (audit `audit-easyread-layout-2026-12-14/rerun3/B-mobile/report.md`
items 1–4, on origin/main 9bb6267). Amends ADR 0135 §1 (OFF zoom words) and
extends ADR 0134/0135 layer yield to user-opened layers.

## Decision

1. **OFF ≤480px: the fit button is icon-only too.** ADR 0135 §1 kept the word
   "Vừa khung" on the middle zoom button while hiding the −/＋ words; at
   360/390px the word overflowed its equal-flex 48px cell and overlapped both
   neighbours. The fit button (`.km-zoomfit`) now hides its visible label in
   OFF ≤480px exactly like `.km-zoomstep`; `aria-label`/`title` keep
   "Vừa khung", the cell stays ≥48px, and the row never overflows at 360px.
   ON keeps its word labels (ADR 0132).
2. **Onboarding yields under any user-opened layer.** If the user opens the
   Ngăn chi tiết sheet, the ⋯ menu, Thư viện, palette, IO, guide or a node
   menu while the onboarding card/bar is still active, the card is not
   rendered (not destroyed): the opened layer is immediately tappable, and
   onboarding returns untouched when the layer closes. This is the React-level
   guarantee behind ADR 0134 §1's CSS yield (extends ADR 0135's startup queue:
   the queue already sequences auto-layers; this covers layers the user opens
   by hand mid-onboarding).
3. **Collapsed onboarding bar sits above the dock and wraps.** At ≤899px
   `.km-ob-bar` bottoms at `control-min*3 + space-lg` + safe-area (clear of
   the one/two-row dock), wraps text inside `100vw − space-sm*2`, and keeps
   ≥48px height — the explanation text is never clipped by the viewport edge
   or covered by dock buttons.
4. **Onboarding/welcome state hydrates after mount, never in the initializer.**
   `welcomeSeen`, `obState` and `obCollapsed` previously read localStorage in
   `useState` initializers: the server rendered defaults while a returning
   client rendered the stored step → React hydration text mismatch (#418) on
   every reload once `kwanmind.onboarding.v1` existed. They now start from
   the server snapshot (not-seen / `initialOnboarding("vi")` idle / expanded)
   and load the stored value in a mount-once effect (welcome absorption
   included); the onboarding START effect waits for that hydration. No console
   suppression anywhere.

## Invariants

Canvas unchanged (ADR 0131); ON labels unchanged; every target ≥48px; no new
colours outside existing tokens; no horizontal overflow at 360px.
