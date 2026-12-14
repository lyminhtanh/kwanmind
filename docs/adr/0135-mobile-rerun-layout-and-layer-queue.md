# 0135 — Mobile rerun fixes: OFF zoom/scrim/Library size, ON title width, one startup-layer owner

- Status: Accepted
- Amends: ADR 0131 (OFF Library button 40px icon-only) and ADR 0134 §2 (layer deferral scope).
  Audit: `audit-easyread-layout-2026-12-14/rerun/B-mobile/report.md` items 1-5 and
  `rerun/C-surfaces/report.md` items 1-2 (re-checked on origin/main: ADR 0131-0134 present).

## Decision

1. **OFF zoom steppers are symbol-only at ≤480px.** The − / ＋ buttons hide their
   word labels (`.km-zoomstep .km-docklab`, aria-label/title keep the full command);
   "Vừa khung" keeps its word. No adjacent labels can overlap at 360/390px.
2. **Library scrim is a full-viewport fixed layer in both modes.** The OFF 40px
   icon-button sizing rule excluded `.km-drawerscrim` (it had shrunk the scrim
   `<button>` to a 40×40 box); `.km-drawerscrim` also carries an explicit
   `width/height: auto` guard. The scrim covers the whole strip including the topbar.
3. **OFF Library toggle is ≥48px** (`--control-min`), icon-only as before — amends
   ADR 0131's 40px OFF size to meet the ≥48px touch-target rule (ADR 0130/0132).
4. **ON ≤480px hides the header save cluster**; save state stays visible via the
   floating saved chip. The freed width goes to the document title ellipsis.
5. **⋯ menu ceiling raised** on mobile (topbar + 2 control rows instead of 5) with
   internal scroll, `scroll-padding-bottom` and bottom padding on `.km-menucol`,
   so the last row is never half-clipped on first open.
6. **One startup layer at a time (extends ADR 0134 §2).** Recent-changes auto-show
   now also defers while Welcome is unseen or Guide/Library/palette/find-replace is
   open (queue: onboarding → Welcome → Recent changes). Welcome yields to the
   detail sheet (`railShown` + existing CSS `:has(.km-wrap.rail-open)` hide) and is
   not rendered under Recent changes; the sheet opens and is operable while Welcome
   would otherwise show, and Welcome remains one-tap dismissible (×).

## Invariants

Canvas, nodes, connectors, colours and zoom behaviour unchanged (ADR 0131);
no new state or colours outside existing tokens; desktop layout unchanged except
the OFF Library button growing 40px → 48px.
