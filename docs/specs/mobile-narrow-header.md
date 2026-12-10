# Spec — mobile ≤480px: visible entries, input font, touch targets (ADR 0056)

## Acceptance (measured at 360px, touch emulation)

- Header: Thư viện button visible with text label, ≥48×48px; ⋯ Thêm visible with text label; no horizontal scroll of the header.
- Trợ lý: exactly one visible entry — FAB ≥48×48px whose bounding box does not intersect the dock bounding box (2-row dock + safe-area anchor).
- Locked: lock chip with text visible on header. Cloud dirty/saving/failed/relogin: attention dot visible on header; full status + action in ⋯ menu (also contains Lock toggle and Focus).
- Inputs: every editable `input`/`textarea`/`select` computes `font-size ≥16px` under `pointer: coarse`; Easy Read stays larger. No `maximum-scale` change.
- Canvas/outline: node height ≥44px (≤899px), ≥48px Easy Read; outline action buttons and edit field ≥48×48; drag grip touch height ≥48px; `.cb` hit area 48px via `::after` (drawn ring stays 16px).

## Out of scope

Dock covering canvas and the node ⋯ menu length (PO errors 4–5) — separate decision.
