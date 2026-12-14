# 0140 — Easy Read final polish: minimap OFF right edge, onboarding yield, one-row present bar

Status: Accepted (final audit `audit-easyread-layout-2026-12-14/final`: A-desktop §5, B-mobile issue 1, C-surfaces §3). Amends ADR 0139 §E3 (minimap anchor applies in both modes), ADR 0138 §2 (onboarding yield scope), ADR 0137 §2 (present bar actually one row). No state, token, canvas or presentation-step change.

## Evidence

- Minimap OFF at deep zoom (1440×900): card DOM right 1567 > viewport 1440. The OFF rule set CSS `right: var(--space-md)` while JS also set inline `left`; with both offsets on an absolutely positioned box the card stretched between them (parent = zoomed canvas surface, wider than viewport). ON had no such rule (ADR 0139 JS left anchor only).
- Onboarding at 390 ON could still show its edge behind the ⋯ menu: the JS yield gate existed but peer popovers opened from other paths (shape pop, dock zoom pop, display page) were not all in it, and there was no CSS-level yield like the rail/zoompop `:has()` rules.
- Present bar measured 121.7px OFF / 126.3px ON: buttons were column (icon over word), labels wrapped to two lines, controls wrapped under a nowrap meta, exit button extra tall — despite ADR 0137 §2 intending one compact row.

## Decision

1. **Minimap (E3 extension):** OFF desktop rule becomes `right: auto`; the card carries explicit inline `width` from the same JS cardW calculation (model + chrome + hint, ADR 0139), `box-sizing: border-box`. Right edge = left + cardW ≤ viewport − padding at desktop and mobile. Gating/pan unchanged.
2. **Onboarding yield:** JS gate adds `shapePopOpen`, `dockZoomOpen`, `recentChangesOpen`; CSS `:has(.km-displaypop/.km-pop/.km-recentchanges)` hides `.km-ob-card`/`.km-ob-bar` under any peer popover, mirroring the existing rail/zoompop yield. Closing the layer renders onboarding again untouched.
3. **Present bar:** one row — controls `flex-direction: row`, `white-space: nowrap`, no wrap; meta single-line with ellipsis (mobile: map name + scope hidden, step kept); exit button same height as siblings; progress hairline stays full-width below via flex-basis with tight padding. Target ≤ ~64px (48px controls + hairline/padding) unless the Notes panel is open. Steps, dimming and button behaviour unchanged.

## Invariants

Canvas, nodes, zoom, minimap gating/model, presentation steps/dimming unchanged; no new tokens or colours.
