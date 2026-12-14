# 0130 — Onboarding card fit on short mobile viewports (amends ADR 0111 §5)

- Status: Accepted
- Amends: ADR 0111 Decision 5 (Display). Audit: `docs/audits/onboarding-2026-12-13/B-mobile/report.md` items 2 and 5.

## Decision

1. **Fit.** The onboarding card's `max-height` accounts for both safe-area insets
   (`100dvh - dock offset - safe-area-inset-bottom - safe-area-inset-top`),
   so the card top never goes above the top safe area at 360×740 or 390×844.
   On short viewports (`max-height: 600px` — landscape, or `dvh` shrunk by
   browser chrome) the card drops from the 264px dock offset to just above
   the bottom safe area instead of sliding off the top edge.
2. **Scroll region.** Title, worded **Đóng** (≥48px) and the footer row stay
   pinned (`flex: none` in a non-scrolling column); only the stylesheet
   preset list scrolls internally (`overflow-y: auto`, `min-height: 0`).
3. **Outside tap (unchanged from the earlier fix).** Tapping the canvas
   outside the card does not collapse or dismiss it. Collapse happens only
   via the explicit worded **Đóng** button, which leaves the labelled
   collapsed bar ("Hướng dẫn bắt đầu — chạm để mở", ≥48px, capped at the
   viewport width) as the way back; tapping the bar reopens the same step.
   The card is therefore never silently lost.

## Consequences

No step, wording, sequencing, or preset pick behaviour changes — layout and
the collapse affordance only.
