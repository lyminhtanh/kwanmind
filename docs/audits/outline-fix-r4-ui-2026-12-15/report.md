# Outline fix R4-UI — 2026-12-15

Source: bounded local server port 3138 (worktree `/home/lmt/workplace/kwanmind-fix-r4a`, branch `fix/outline-r4-ui`), Playwright Chromium desktop 1440x900 (fine pointer). Prior verdicts: final reaudit desktop 8.5/10, mobile 9.5/10.

## Blocker 1 — desktop hint chip fixed overlay: PASS

The outline smart hint no longer mounts at the end of `<main>` as a toast. `HintBanner` returns null for the `outline` id; the studio passes the same chip (`.km-smartchip.km-smartchip-outline`, `data-hint-id="outline"`, same dismiss behaviour) into `OutlineView`'s new `outlineHint` prop, rendered in-flow between the keys-hint line and the selected line in both the normal and search branches. CSS resets all fixed-toast geometry (`position: static`, `inset: auto`, no transform/shadow) so it reserves layout space and cannot overlay rows or buttons on any pointer; the existing `(pointer: coarse)` rule keeps it hidden on coarse pointers. DOM measured: `position: static`, 560x60, inside the panel above the first row.

![Definitions off: hint chip in-flow inside the panel, no row covered](/home/lmt/workplace/kwanmind-fix-r4a/docs/audits/outline-fix-r4-ui-2026-12-15/shots/D1-definitions-off.png)

## Blocker 2 — oversized done-check icons: PASS

Row checkboxes in Dàn ý kept a 48px native box whose checked state rendered as a ~40px black square. They now use `appearance: none` with a 20px `::before` box (border when unchecked, accent fill when checked) and a 20px `::after` ✓ glyph — the input itself remains 48x48px, so the hit area is unchanged. Measured on 4 sampled checkboxes (2 checked): box 48x48px, `::before` 20x20px in both definitions on and off states.

![Definitions on: done rows show a small green check, row rhythm intact](/home/lmt/workplace/kwanmind-fix-r4a/docs/audits/outline-fix-r4-ui-2026-12-15/shots/D2-definitions-on.png)

## Gates

- `npm run lint`: 0 errors (134 pre-existing warnings).
- `npm run typecheck`: clean.
- `npm run test:unit`: 550/550 pass.
- `npm test` (e2e) not run locally (bounded time); CI `test` check governs the merge.

## Files

- `/home/lmt/workplace/kwanmind-fix-r4a/src/components/studio/HintBanner.tsx`
- `/home/lmt/workplace/kwanmind-fix-r4a/src/components/studio/OutlineView.tsx`
- `/home/lmt/workplace/kwanmind-fix-r4a/src/components/mindmap-studio.tsx`
- `/home/lmt/workplace/kwanmind-fix-r4a/src/app/globals.css`
- this audit folder (`report.md` + `shots/`)
