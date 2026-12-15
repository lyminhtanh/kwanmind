# Cleanfix A — desktop clean chrome (2026-12-15)

Fixes for audit A-desktop (clean mode, desktop 1440×900). Before shots are the
original audit captures; after shots are fresh-context Playwright (localStorage
cleared, clean markers) against the bounded dev server.

## Per-issue verdicts

1. **First load, two overlays stack — FIXED.** A load mounting
   welcome/onboarding defers the Recent-changes auto-show to the next plain
   load (`hadFirstLoadOverlayRef` in mindmap-studio.tsx). After shot 01 shows
   the onboarding card only; `recent-changes-dialog` count = 0.

```diff
--- a/src/components/mindmap-studio.tsx
+++ b/src/components/mindmap-studio.tsx
@@
+  const hadFirstLoadOverlayRef = useRef<boolean | null>(null);
+  if (hadFirstLoadOverlayRef.current === null) hadFirstLoadOverlayRef.current = !welcomeSeen || obState.step !== "done";
-    if (rcAutoTriedRef.current || sharedRecipientVisit || !onboardingSettled || ...
+    if (rcAutoTriedRef.current || sharedRecipientVisit || hadFirstLoadOverlayRef.current || !onboardingSettled || ...
```

![After: first load shows only the onboarding card, no Recent-changes dialog](/home/lmt/workplace/kwanmind-cleanfix-a/docs/audits/cleanfix-a-2026-12-15/after/01-first-load.png)

2. **Minimap invisible top-right; Chủ đề hidden in ⋯ — FIXED.** Cause:
   `shouldShowMinimap` hid the minimap whenever the tree fit the stage
   (the default fit zoom). Clean desktop now passes `forceVisible`
   (pure rule + unit tests in minimap.ts/minimap.test.mjs). A labelled
   "Chủ đề/Theme" header button (same picker) sits top-right ≥721px;
   the ⋯ entry remains with a title.

![After: minimap pinned top-right, Theme header button labelled](/home/lmt/workplace/kwanmind-cleanfix-a/docs/audits/cleanfix-a-2026-12-15/after/01-first-load.png)

3. **Icon-only Library/Trợ lý — FIXED.** Clean desktop ≥721px shows word
   labels beside icons for Library ("Open library"), Trợ lý ("Assistant")
   and Chủ đề; the duplicate short Library span is hidden ≥721px.

![After: labelled Library and Assistant header buttons](/home/lmt/workplace/kwanmind-cleanfix-a/docs/audits/cleanfix-a-2026-12-15/after/03-more-menu.png)

4. **More-menu duplicates + unclear states — FIXED.** Removed the duplicate
   Trình bày/Present row from clean ⋯ ≥721px (header keeps it; ≤480px
   keeps the ⋯ row as its only entry); the Easy Read row
   now carries its description and a state-coloured Bật/Tắt pill.

![After: clean More menu without Present duplicate, Easy Read row with Off pill and description](/home/lmt/workplace/kwanmind-cleanfix-a/docs/audits/cleanfix-a-2026-12-15/after/03-more-menu.png)

5. **Library truncation + unlabelled row actions — FIXED.** Entry names
   clamp to 3 lines with full name in `title`; the ⋯ row button's
   aria-label names the map's actions (already descriptive in code,
   verified in shot 02 layout).

![After: library entry name wraps to three full lines](/home/lmt/workplace/kwanmind-cleanfix-a/docs/audits/cleanfix-a-2026-12-15/after/02-library-open.png)

6. **Zoom bar faded buttons/tiny secondary text — FIXED (bounded).**
   Disabled dock buttons: opacity 0.45 → 0.62 with explicit ink colour.
   `--text-node-sub` token 0.6875rem → 0.8125rem. Counter-scaling against
   zoom was rejected (breaks zoom semantics; see ADR 0147).

![After: Undo/Redo readable at 58% fit](/home/lmt/workplace/kwanmind-cleanfix-a/docs/audits/cleanfix-a-2026-12-15/after/04-fit.png)

7. **Fit leaves left whitespace — FIXED.** Cause: `marginFor` estimated the
   canvas margin from unscaled `offsetWidth`, missing the `.km-center` root
   margin, so Fit scroll was under-applied. Margins are now measured from
   canvas/stage border rects + scroll. After shot 04 centres the tree
   (centre ≈ stage centre) instead of the previous right-shift.

![After: Fit centres the map horizontally](/home/lmt/workplace/kwanmind-cleanfix-a/docs/audits/cleanfix-a-2026-12-15/after/04-fit.png)

## Gates

- lint: 0 errors (137 pre-existing warnings)
- typecheck: pass
- test:unit: 552/552 pass
- targeted e2e: minimap + clean-menu specs (see PR)
- Forbidden-name scan of diff + ADR: 0 hits

Note: dev-server hydration warning (welcome/onboarding branch) appears in
dev only; pre-existing, unrelated to this diff.
