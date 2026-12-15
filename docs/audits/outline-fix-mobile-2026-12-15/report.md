# Mobile outline fix — verification (2026-12-15)

Screenshots (bounded local server, touch emulation, DSF 2, inline edit open):
- ![360x740](outline-360x740.png)
- ![390x844](outline-390x844.png)

## Per-blocker verdicts

1. Filter/colour/PDF panel burying first row — FIXED: tools now behind a "Filter and export outline PDF" disclosure (VI+EN), collapsed by default at ≤720px; first row + Edit actions visible at 360x740 without scrolling.
2. Dock covering rows — FIXED: `--km-dock-clear` token added to `.km-ol` padding-bottom and scroll-padding-bottom, so last rows/focus scroll clear of the dock.
3. Keyboard-shortcut help on touch — FIXED: `@media (pointer: coarse)` hides `.km-ol-keyshint` (verified `display:none`); fine pointers keep it.
4. Checkbox hit area — FIXED: row Việc checkboxes and PDF option labels are ≥48px (`--control-min`); export labels are full-height inline-flex targets.
5. Thumbnails — VERIFIED, no design change: rows with Ảnh already render `img.km-ol-thumb` when a media URL exists (`OutlineView.imageThumb`), with a missing-blob chip otherwise; the sample map has no images (sample-data artifact, not a code gap). Existing unit coverage: `outlineImageState` in `outline-export.test.mjs`.
6. Clipped inline-edit title — FIXED: edit wrap/input now `width:100%; min-width:0` within the row; measured edit input scrollWidth ≤ clientWidth at both widths.
7. Header full map name at 360px — FIXED: name wraps to 2 lines at ≤480px (measured 2 lines, full text); full name also in `title`/`aria-label` already.

Note: a first-open smart-hint chip may temporarily overlay rows on a fresh profile; it is dismissible and unrelated to the dock clearance.

No behaviour-contract change -> no new ADR (disclosure default is presentation only).
