# ADR 0148: tapfix — overview tap is pick-only; double-tap opens edit synchronously

Status: Accepted (grill 2026-12-16, tapfix screenshots 08:03/08:08)

## Decision

1. **Overview-zoom tap (amends ADR 0071 slice):** a single tap at overview
   zoom is pick/select only — no jump-to-branch, no branch-focus entry, no
   zoom change. Branch focus remains via the floatbar focus button and
   search/outline jumps. Pinch zoom untouched.
2. **Edit-open timing (ADR 0146 double-tap shortcut):** touch double-tap
   opens the editor synchronously on the second tap's pointerdown, with
   the synthetic click suppressed (600–800ms) and a <500ms mount-blur
   guard in `NodeEditField` (refocus instead of finish). The Sửa button
   stays the primary touch edit path (ADR 0146 unchanged).

Portable core: both rules are platform-agnostic interaction contracts.
