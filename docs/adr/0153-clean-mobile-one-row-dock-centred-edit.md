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

## Addendum — PO-T1/T2 centred-modal opening-tap click (2026-12-16)

Centring the modal puts it under the opening double-tap point, so the tap's
synthesized click can land on a modal button and flash-close the editor.
Decisions: the opening pointerdown calls `preventDefault()` (kills the ghost
click at source); stage click suppression beats the `.km-editmodal`
exemption inside the shared 800ms `suppressUntil` window (exempt only
after), with a one-shot scrim swallow that a deliberate pointerdown on a
modal button disarms; the editor blur guard keys off that same shared
deadline (passed as a prop), not mount age; action-button clicks without a
preceding deliberate pointerdown are swallowed inside the window.
`touch-action: manipulation` on the edit scrim/modal (canvas/nodes already
declare `touch-action: none` for custom pan/drag — a superset).

## Evidence

Reaudit2-B production measurements (Pixel 7 descriptor, coarse pointer
asserted in-page, fresh contexts at 360/390): before the fix the dock wrapped
to two rows, the floatbar overlapped the dock, the edit modal was top-anchored
and onboarding covered the canvas centre; long-press already opened the
context menu (audit claim was an artifact of tap-based probing).
