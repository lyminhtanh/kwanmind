# 0129 — PO-M3/M4/M5 mobile surface: ⋯ carries everything, display cap, kept conflicts

Context: PO-M3/M4/M5 (`mobile-pom345`) require at ≤480px that every
"Xem thêm" entry (Hiển thị, Tìm lệnh, Trình bày, Đang khóa, Tập trung,
Trợ giúp, File bản đồ, Đồng bộ mây, Xuất PNG/PDF, Chia sẻ, plus the
Học và tập trung signpost) lives only inside ⋯ with full word labels,
that the Hiển thị sub-page keeps the `min(100dvh-120px, 640px)` ceiling
(GLOSSARY "Trang con trong ⋯") with a ≥48px back button, that study
toggles and WebMCP/AI entries never appear as toggles in ⋯, and that at
360px the never-shrink header set stays whole with no horizontal scroll.

Measured at 360×740 (Playwright, fresh build): the ⋯ menu already
carried every M3 entry with full labels, none leaked to header/dock,
the study signpost and no-pomodoro/due-toggle rule already held, and
the header never overflowed. One real deviation: `.km-displaypop`
used `calc(100dvh - control-min - 2xl)` and measured 644px tall —
above the locked 640px ceiling. Fixed to
`min(calc(100dvh - 120px), 640px)`; the back button was already ≥48px.

Conflicts with already-locked decisions — kept, not silently relaxed:
- M4 says Giọng đọc has no toggle in ⋯, but ADR 0077 (direct entries)
  deliberately put the read-aloud entry in ⋯, locked by
  `e2e/direct-entries.spec.ts` and `e2e/adr0104-cta3-toggle-rows.spec.ts`.
  The direct entry stays; M4's "no toggle in ⋯" holds for Hẹn giờ tập
  trung and Nhắc hạn Việc, which have no ⋯ toggle.
- M4 says Minimap hides ≤480px, but ADR 0104 slice 5 superseded
  ADR 0094's ≤480px hide (minimap stays visible ≤560px, shrunk).
  The ADR 0104 behaviour stays; GLOSSARY's "hidden ≤480px" line is stale.
- M5 lists Dễ đọc as never-shrink on the header, but ADR 0123's mobile
  surface hides the pill ≤480px and carries the toggle as a ⋯ narrow
  entry (`km-menu-narrowonly`). That stays.

Decision: lock the conforming behaviour with `e2e/mobile-pom345.spec.ts`
and fix only the display-pop ceiling. No new surface, no backend,
offline-first unchanged.
