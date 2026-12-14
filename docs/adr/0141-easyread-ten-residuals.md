# ADR 0141: Easy-read layout — final 10/10 residuals (minimap gap, mobile present bar, present framing bottom reserve)

Status: Accepted (2026-12-14, supersedes the three residual deductions in
`audit-easyread-layout-2026-12-14/verify/A-B-points.md` and `verify/C-present.md`;
builds on ADR 0139/0140 layout work, does not change them otherwise).

## Context

After ADR 0140 the audit scored 9.5/10 desktop-OFF, 9.5/10 mobile and 9/10
present surface. Three residuals remained:

1. Minimap right edge sat flush at the viewport edge (r = 1440 = innerWidth,
   0px gap) at deep zoom, ON and OFF — no longer clipped, but below the 16px
   gap the ON layout held in the previous round (r1424).
2. Mobile present bar was 140.1px in three rows: meta row, a squeezed control
   row, and the Exit button on its own full-width row.
3. Desktop present zoom steps framed the lowest step nodes flush with the
   viewport bottom, so the 66px bar covered their lower 47–50px.

## Decisions

1. **Minimap 16px right gap.** The minimap card's `left` is computed as
   `stageRight - cardW - 16` (clamped to the stage left on very narrow
   stages), both Easy Read ON and OFF. The rendered right edge is therefore
   ≤ viewport − 16 at every zoom; content is never clipped.
2. **Mobile present bar in two rows.** At ≤640px the step meta and the
   progress line share the first row, and all five controls — Trước /
   Nhánh tiếp theo / Ghi chú / Sau / Thoát trình bày — share one second row:
   `flex: 1 1 0`, `min-width/min-height: var(--control-min)` (48px), labels
   wrap inside the button instead of pushing Exit onto its own row. Desktop
   keeps the ADR 0140 single 66px row unchanged.
3. **Present framing reserves the bar strip.** `framePresentationStep` adds
   the measured occupied strip (stage bottom − present-bar top + 12px) to
   the fit bottom inset, so step bounds are centred and fitted inside the
   area above the bar. This applies only to presentation framing (enter /
   step / overview); manual pan/zoom and ordinary fit-to-screen are unchanged.

## Consequences

- Minimap no longer touches the viewport edge at any zoom, ON or OFF.
- Mobile present bar drops from three rows (~140px) to two rows (~84px);
  Exit is always visible on the control row.
- Present steps never place their framed nodes under the bar on desktop or
  mobile; the framing zoom may drop slightly to honour the reserve.
