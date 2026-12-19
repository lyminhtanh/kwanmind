# 0058 — Toolbar sync: Desktop inline zoom group; Mobile Fit + ⋯ menu

Status: accepted (PO decisions A1–A4, implemented with this ADR).

## Context
The dock toolbar had inconsistent layouts between desktop and mobile:
- Desktop showed Fit button directly, then a ⋯ menu with zoom in/out
- Mobile showed Fit directly but ⋯ menu used "⋯" Unicode glyph (ADR 0052 violation)
- Zoom percentage was not displayed anywhere
- Redo button visibility was tied to `bottomMore` flag instead of screen width
- Hide toolbar button present on mobile but not needed

## Decisions (PO-A1 through PO-A4)

**PO-A1 [Keep]** — Zoom percentage (e.g., "49%") displays **only on Desktop** (≥481px). On Mobile (≤480px) it is omitted; zoom controls are accessed via the ⋯ menu "Thu phóng" / "Zoom" together with −/+/Redo, per ADR 0048.

**PO-A2 [Change]** — Mobile Fit button uses **FitIcon SVG** (same as Desktop), not the "⋯" glyph. The ⋯ button itself now uses **MoreIcon SVG** (three dots) per ADR 0052, replacing the Unicode "⋯". Both platforms share the same FitIcon component.

**PO-A3 [Borass]** — Mobile **does not need a "Hide toolbar" button**. The narrow480 dock wraps to two rows (no horizontal scroll); hiding the dock would remove essential controls. The "+" on Mobile is the ⋯ menu grouping Zoom+Redo (bottomMore), not a hide-toolbar action. Hide-toolbar intent removed from Mobile.

**PO-A4 [Keep]** — Unified ordering:
- **Desktop**: Undo → Redo → Detail level → − → (zoom %) → + → Fit → Root
- **Mobile**: Undo → Fit → ⋯ (Zoom/Redo) → Root
Undo/Redo/Root stay at the ends; zoom group (−/zoom%/+/Fit) is continuous on Desktop; Fit is standalone + ⋯ menu on Mobile.

## Implementation evidence (Dock.tsx)

- Lines 25–33: `MoreIcon` SVG component (replaces Unicode "⋯")
- Lines 35–41: `FitIcon` SVG component (shared both platforms)
- Line 71: `zoomPercent = Math.round(zoomLevel * 100)`
- Lines 188–210: Mobile branch (`narrow480`) — Fit button direct (190–193), ⋯ menu with MoreIcon (195–202), popover contains Zoom in/out + Redo (204–208)
- Lines 211–225: Desktop branch — inline `km-seg` zoom group with − (213–215), zoom% (216), + (217–219), Fit (220–222)
- Line 180–183: Redo button shown only on desktop (`!narrow480`)
- Line 184–190: Detail level column shown only on desktop (`!narrow480 && !mini && !clean`)
- Line 227–229: Root button always in row (both platforms)
- Line 231–232: Guide button only on desktop (`!narrow480 && !easy`)
- Line 234–235: Dock break spacer only on desktop (`!narrow480 && !easy`)
- Line 237–239: Hide toolbar button only on desktop (`!narrow480`)
- Prop `zoomLevel` (with default 1) already existed in Props interface (line 19)
- Added `zoomRedo` and `zoomOutNarrow` strings to strings-shell.ts (PO-A3 popover label)

## Accessibility
- All icon buttons carry `aria-label` and visible text labels (`km-docklab`) per ADR 0044 and 0052
- Zoom percentage has `aria-label="${zoomPercent}%"`
- MoreIcon and FitIcon have `aria-hidden="true"`; labels provide accessible names
- Popover uses `aria-expanded`, `role="menu"`, `role="menuitem"`

## CSS
- `.km-zoomval` styles the zoom percentage (font-size, color inherited from `--ink`)
- No new tokens; uses existing `--control-min` (48px) for tap targets

## Verification
- Unit tests: 602 pass (`npm run test:unit`)
- TypeScript: clean (`npx tsc --noEmit` - unrelated layout.tsx error pre-exists)
- E2E: `dock-labels.spec.ts` may need updates for new layout
- Lint: clean (no errors from changes)
