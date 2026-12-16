# 0153 — Clean mobile dock one row; centred touch edit; low onboarding sheets

- Status: Accepted (reaudit2-B, 2026-12-15)
- Amends the mobile parts of ADR 0104 / ADR 0132 for clean (Easy Read OFF) mode.

## Decision

Platform-agnostic rules (no Next/React detail):

1. On narrow phones the clean dock is exactly **one row** (Undo / Redo /
   zoom −/Fit/+ / Assistant / Hide — ADR 0138 keeps the zoom segment).
   The row fits 360px by keeping every cell at `--control-min` (48px) with
   tightened gaps and icon-only Assistant/Hide labels ≤480px (aria-labels
   stay); labels yield before targets do, except the dock-restore pill,
   which always shows its word label. Centring the edit modal (rule 3)
   means the opening double-tap's synthesized click can land on a modal
   button: clicks inside the edit scrim are swallowed while the opening
   tap's suppression window is active, and the editor's early-blur guard
   covers button focus moves too (a deliberate button tap still clicks).
2. The node-action floatbar must never overlap the dock: its bottom edge sits
   above the one-row dock with a token gap.
3. Touch topic edit is a modal **centred in the visual viewport** (keyboard
   shrinks the viewport; centring follows it), unaffected by canvas zoom, with
   hint chips hidden while it is open. Input font ≥16px.
4. First-run onboarding / welcome cards are low sheets above the dock
   (≤30dvh, scrollable), never covering the canvas centre.
5. Long-press on a node opens the node context menu (including
   "Mở Ngăn chi tiết" / Open details) — verified behaviour, kept.

## Evidence

Reaudit2-B production measurements (Pixel 7 descriptor, coarse pointer
asserted in-page, fresh contexts at 360/390): before the fix the dock wrapped
to two rows, the floatbar overlapped the dock, the edit modal was top-anchored
and onboarding covered the canvas centre; long-press already opened the
context menu (audit claim was an artifact of tap-based probing).
