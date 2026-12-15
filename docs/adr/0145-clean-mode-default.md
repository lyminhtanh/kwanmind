# ADR 0145 — Chế độ gọn: mặc định khi tắt Dễ đọc — không Dàn ý, luôn Đầy đủ, khung Apple Design theo thiết bị

Status: Accepted (grill 2026-12-15). Supersedes parts of ADR 0011 (Easy Read
off = previous compact face), ADR 0066 (header shortcut/pill placement stays,
but its off-state face is now defined here), and ADR 0102 (settings sections
unchanged; the Easy Read row semantics gain a named off-state). All other
clauses of those ADRs stand.

## Portable core (platform-agnostic)

- Two faces of one per-device display preference: **Chế độ dễ đọc** (ON,
  unchanged layout) and **Chế độ gọn / Clean mode** (OFF, the default).
- The choice is remembered per device (existing persisted key), never stored
  in the map file. Default OFF.
- In Clean mode: view is pinned to Bản đồ (no Dàn ý switch at all — hidden,
  not disabled), and the shown-depth cap ("Chi tiết tối đa") is pinned to
  Đầy đủ everywhere the cap applies: canvas, search results, and
  PDF/outline export. The user's stored cap is preserved untouched and
  resumes when Easy Read is turned back ON; turning Easy Read ON restores
  the Dàn ý switch and the Gọn/Chi tiết/Đầy đủ control immediately.
- Pure rule: `effectiveMaxLevel(stored, {clean}) = clean ? 3 : stored`
  (`src/lib/max-level.ts`), unit-tested. Pure cap rules in `mindmap.ts`
  are unchanged.
- Canvas, Chủ đề and map data are untouched; only the frame changes.
- Onboarding's existing one-tap larger-text choice wires to Easy Read ON.

## Platform adapters (this app)

- Header: leaner in Clean mode, hooks `.km-clean-mode` on the root and
  `.km-top-clean[data-mode="clean"]` on the header for follow-up panel work.
- Form factors (Apple Design language): phone — panels as bottom sheets;
  tablet — floating panels; desktop — slim top bar with docked-left Library.
  Panel/menu trimming lands in sibling changes attaching to these hooks.
- Touch targets ≥44px in Clean mode header controls.
- Tokens only (CSS variables from `globals.css`); VI+EN strings together
  (`cleanMode`, `cleanModeDesc`).

## Consequences

Easy Read ON is now the opt-in "elder" layout; OFF is a first-class face,
not the absence of a mode. Migrating the core (cap pinning + preference)
to Flutter/Swift needs only the portable section above.
