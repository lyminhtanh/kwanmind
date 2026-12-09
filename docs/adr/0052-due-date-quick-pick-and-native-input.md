# Hạn quick-pick buttons above the native date input (extends ADR 0045)

Status: accepted (PO decision; implemented with this ADR) — extends ADR 0045, does not supersede it. The `due` data format, `isValidDueDate` validation, badges and reminders of ADR 0045 are unchanged; only how a person enters a Hạn changes.

## Context

Round-6 end-user feedback: the browser's own date spinner/stepper is hard to use with unsteady hands, and it was one of the three worst friction points. The one element praised was "Xoá hạn" at 48px. On `main` the only control was a bare `<input type=date>` committing silently on blur — an invalid or partial value could silently drop the previous hạn.

Most Việc hạn are today/tomorrow/soon, so one-tap buttons cover the common case; arbitrary days still need a real date input.

## Decision

1. **Both controls, in this order:** a row of quick-pick buttons first, then the native `<input type=date>` below for arbitrary days. No hand-typed `YYYY-MM-DD` text field in v1 (typing 10 characters with leading zeros and dashes is the hardest pattern for unsteady hands / low vision, and adds a silent-error surface; the native input takes day/month/year segments per locale and is IME-safe). The `YYYY-MM-DD` validation of ADR 0045 stays at the data layer (File/import), it is not a UI typing surface.
2. **Four quick picks:** Hôm nay · Ngày mai · +7 ngày · Cuối tuần, each labelled with its concrete day, e.g. `Ngày mai (10/12)`, `+7 ngày (16/12)`. **Cuối tuần** = the nearest Saturday counting today if today is Saturday; if today is Sunday, the Saturday 6 days ahead. (VI/EN strings in `strings.ts`: `dueTomorrow`, `duePlus7`, `dueWeekend`.)
3. **Size:** every control (quick picks, date input, Xoá hạn) is ≥48px tall via `--control-min` (ADR 0044), gaps ≥8px, quick picks in a 2×2 grid on narrow screens. No icon-only buttons.
4. **Applying:** tapping a quick pick applies immediately (no blur wait). Tapping the already-selected pick changes nothing — it is not a toggle-off; clearing is only the separate Xoá hạn button, which clears immediately (undo exists at map level).
5. **Selected state is never colour alone:** the selected pick also shows the text `(đang chọn)` / `(selected)` and `aria-pressed=true`. If the current hạn matches no quick pick, all four are `aria-pressed=false` and the native input shows the value.
6. **Invalid input:** a value from the native input that fails `isValidDueDate` shows a text error line (`dueInvalid`) and keeps the previous hạn — never a silent save or silent drop (this replaces the old commit-on-blur behaviour).
7. **Keyboard/screen reader:** Tab reaches each button (Enter/Space selects), then the labelled date input (`<label>Hạn</label>`), then Xoá hạn. No new shortcuts, no focus trap.

## Rejected

- Native-input-only (status quo): exactly the round-6 friction.
- Hand-built month calendar: month/year navigation errors and new a11y surface for a need that is mostly "today/soon".
- Hand-typed `YYYY-MM-DD` in v1. Reopen condition: parse both `dd/mm/yyyy` (VI habit) and `YYYY-MM-DD`, report errors in words (e.g. "Ngày chưa đúng — ví dụ 09/12/2026"), never silently clear a hạn; Vietnamese IME (Telex) can corrupt naive numeric parsing, which the native input avoids.

## Consequences

- `dueQuickPicks` / `addDueDays` / `nextSaturdayISO` in `src/lib/mindmap.ts` (pure, unit-tested at month/year edges: 31/12 +7 → 07/01 next year; Saturday/Sunday rule). `setDue` unchanged.
- New VI/EN strings in `strings.ts`; 2×2 grid keeps the rail narrow.
- No change to the File format, badge, or reminder behaviour (ADR 0045).
