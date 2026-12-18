# 0154 — Mobile audit: readable first load, 48px targets and one bottom owner

- Status: Accepted (mobile audit at 360×844 and 390×844, 2026-12-18)
- Amends: ADR 0104 CTA-1, ADR 0138 §4, ADR 0148 and the mobile layering rules in ADR 0153.

## Decision

1. **Readable phone first load.** At ≤480px the first map view keeps the readable root anchor at zoom 1 instead of automatically fitting the whole tree into a tiny overview. 481–899px frames the root and its direct children. “Vừa khung” remains the explicit fit-all command. Canvas controls use `--control-min` (48px); collapse, checkbox and link hit areas counter-scale with `--km-inv-zoom` when the canvas is zoomed out.
2. **One primary touch action.** The floatbar's single dark primary pill is “Sửa chữ”, consistent with ADR 0148. “Thêm Chủ đề con” remains available as a secondary action, in the editor and in Menu ngữ cảnh. At ≤480px Clean mode the floatbar stays on one row: only the primary keeps its visible word label; other controls keep their icons, accessible names and 48px targets.
3. **No stacked mobile surfaces.** Menu ngữ cảnh is anchored above the dock with internal scrolling, so every command including “Xoá” is reachable without covering the dock. The floatbar yields to the first-run Welcome card. Smart hints sit below the header rather than over the canvas centre. The touch editor is exactly centred with symmetric token padding.
4. **Pinned first-run actions.** Onboarding keeps its ≤30dvh low-sheet bound. Choice content scrolls in `.km-ob-body`; step actions and navigation stay pinned and visible. Welcome text scrolls in `.km-welcome-body`; its actions stay pinned in `.km-welcome-actions`. The floatbar does not cover those actions.
5. **Long-press release is gesture-safe.** Releasing after any hold duration starts a fresh synthetic-click suppression window, so a slow release cannot dismiss the Menu ngữ cảnh that the hold opened.
6. **Hydration-safe storage and viewport state.** Welcome/onboarding/coarse-pointer state starts from server defaults and re-applies device state after mount. Initial viewport/media-query synchronization is deferred one tick so the mount batch cannot drop it. `chromePlan` consumes the hydration-safe `vw` state rather than reading `window.innerWidth` during render. Persistence keys off `session.map` and reads the latest Library through a ref, preventing selection-only renders and the effect's own storage write from becoming a save loop. Stored Undo history likewise starts from the server session and is re-applied after mount without overwriting newer edits. No console suppression is used.
7. **Tokens and copy.** Mobile chrome, menus and Library controls use `--control-min` and the project text/spacing tokens. Dock icons use `--icon-size`/`--icon-stroke`; the Hide icon is a downward chevron and Guide is a question mark. The onboarding Easy Read label reads “Chữ lớn, dễ đọc”.

## Verification

Playwright coverage in `e2e/mobile-audit-fixes.spec.ts` measures both phone widths, all chrome targets, one-row floatbar/dock geometry, slow long-press release, delete reachability, exact editor centring, readable first-load zoom, pinned onboarding/Welcome actions and hydration errors.
