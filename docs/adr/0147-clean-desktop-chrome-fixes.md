# ADR 0147 — Clean desktop chrome fixes (A-desktop audit 2026-12-15)

Platform-agnostic rules only; Next/React wiring stays in the studio component.

1. **One first-load overlay.** A load that mounts the welcome/onboarding card
   defers the once-per-version "Recent changes" auto-show to the next plain
   load — overlays never chain on the same first load.
2. **Minimap pinned on clean desktop.** `shouldShowMinimap` gains
   `forceVisible`: in clean mode ≥721px the minimap shows top-right even when
   the whole tree fits the stage (presenting/editing still hide it).
3. **Word labels on clean desktop header.** Library, Trợ lý and Chủ đề carry
   visible word labels beside their icons ≥721px; mobile keeps icon forms.
   Chủ đề also gets a direct header entry (same picker as the ⋯ entry).
4. **More-menu dedupe.** Clean ⋯ no longer duplicates Trình bày where the header
   shows it (≥721px; ≤480px the header hides it, so the ⋯ row stays
   there as its only entry); the Easy Read toggle row shows its description and a
   state-coloured pill (on/off), matching the display-page toggle.
5. **Fit centring.** Canvas margins are measured from border rects
   (canvas vs stage + scroll) so flex/root margins are included exactly;
   Fit scroll is no longer under-applied, removing the left whitespace.
6. **Legibility tokens.** Node secondary text token raised 0.6875rem →
   0.8125rem; disabled dock buttons keep readable ink at 0.62 opacity with
   an explicit ink colour instead of washing out.
7. **Library names** clamp to 3 lines (full name stays in `title`); row ⋯
   buttons keep their descriptive aria-labels naming the map.

Rejected: counter-scaling node text against zoom (breaks zoom semantics —
the token raise is the bounded fix).
