# 0056 — Narrow (≤480px) header keeps visible entries; touch inputs ≥16px; 48px touch targets

Status: accepted (PO chốt mobile ≤480px, implemented with this ADR). Amends ADR 0048-dock-header-status-labels for narrow widths (see §3); extends ADR 0044-cta-labels-default-48px to nodes/outline rows. Evidence: PO review on `origin/main@618b334` — `globals.css` hid Thư viện/Focus/Trợ lý/Khoá/Cloud at ≤480px, inputs used `--text-control` 14px, nodes were 38px high, outline actions 40px, FAB fixed at 84px over the dock.

## Decisions

1. **Header ≤480px — tiered entries.** Thư viện stays visible on the header (icon + "Mở Thư viện" label, ≥48×48px): it is the only entry to other maps/templates/trash, so it wins the 360px budget (map name truncates harder). Trợ lý has exactly one visible entry: the FAB, now anchored above the real two-row dock (`bottom: calc(158px + safe-area)`) and 48×48px — the header Trợ lý button stays hidden ≤480px only because the FAB is correctly placed. Khoá: the action lives in the ⋯ header menu (labelled); the locked state shows permanently as a small chip on the header (`t.narrowLocked`). Cloud: full status/action in the ⋯ menu; on the header only an attention dot when dirty/saving/failed/relogin. ⋯ Thêm stays visible with its text label and holds Cloud/List full status, Lock, Focus and the remaining header actions (already present in the more menu). Focus may hide into ⋯.
2. **Input font ≥16px on touch.** Every editable `input`/`textarea`/`select` (all types except checkbox/radio/range/file/submit/button/hidden) is ≥16px under `pointer: coarse`, overriding `--text-control` (14px) for inputs only — no `maximum-scale=1` viewport trick. Easy Read keeps its larger size.
3. **Touch targets.** Node min-height 44px at ≤899px (48px Easy Read); collapse `.cb` keeps the 16px drawn ring with the existing 48px `::after` hit area (ADR 0044); outline row actions and edit field 48×48px (`--control-min`); outline drag grip gets ≥12px vertical padding. Dock (ADR 0055) unchanged.

## Amendment to ADR 0048

ADR 0048 stated Cloud/Khoá status text shows at every width. At ≤480px that is amended: status is reduced to the lock chip / cloud attention dot on the header with the full text inside the ⋯ menu. ADR 0044's 48px standard is retained and extended, not weakened.

## Consequences

- Header budget at 360px: sprout + truncated map name + segmented view + Thư viện + ⋯ (+status chip/dot when active). No horizontal scroll.
- E2E acceptance at 360px (measured): Thư viện and ⋯ labelled, visible, ≥48×48; FAB box does not intersect dock box; all editable inputs ≥16px under touch emulation; node ≥44px; outline actions/grip ≥48px touch; `.cb` hit-area 48px; lock chip / cloud dot present when locked/dirty.
