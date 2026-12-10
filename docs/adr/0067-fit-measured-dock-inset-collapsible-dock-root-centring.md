# 0067 — Fit uses measured dock height; user-collapsible dock pill; “Về gốc” centres root at current zoom

Status: accepted (PO decision; amends ADR 0055 invariant and ADR 0060 decision 1). Nguồn: PO khiếu nại Fit Mode đối chiếu origin/main@fe84581 (ảnh desktop 141%: dock đè node đáy “Ý mới”; “Về gốc” đặt mép trái root cách 20px, dùng zoomLevel stale).

## Decision

1. **Fit inset from measured dock**: ResizeObserver on `.km-dockw` supplies the real dock height; `fitView` bottom inset = dockH + 16px at every width (desktop 1 row and ≤480px 2 rows). The fixed `FIT_INSETS.bottom = 72` no longer governs the dock edge. `canvasBottomPad = dockH + 16` (+64px at ≤480px for the docked mobile floatbar above the dock, ADR 0060) replaces the hard-coded 80/190px, so the lowest node can always be scrolled clear of the dock and after Fit its bounding box does not intersect `.km-dockw`.
2. **User-collapsible dock, never auto-hide**: a ≥48px chevron (“Ẩn thanh công cụ”/“Hide toolbar”) collapses the dock to a minimal pill keeping Hoàn tác/Làm lại visible plus a “Hiện thanh công cụ”/“Show toolbar” expand button. No timed auto-hide. This is the sole exception to ADR 0055/0060 “never hidden/folded”: collapse is an explicit user action and Undo/Redo stay visible. Focus mode behaviour is unchanged (mini dock); the collapse control is shared across modes.
3. **“Về gốc” = pan to root at current zoom, centred on both axes**: scrolls so the root node's centre lands at the viewport centre horizontally and vertically, using `zoomRef` (not stale `zoomLevel` state), keeping the current zoom. Distinct from “Vừa khung” (fit whole tree, changes zoom). When the root is already near centre (<48px), the button is `disabled` with the reason “Chủ đề gốc đã ở giữa màn hình”/“Root topic is already centred” (ADR 0060 disabled-reason pattern). Tooltip: “Cuộn tới Chủ đề gốc (giữ mức zoom hiện tại)”/“Scroll to root topic (keeps current zoom)”.

## Consequences

- E2e (`e2e/fit-dock.spec.ts`): at 360px and 1200px, after Fit the lowest visible node bbox does not intersect `.km-dockw`; collapsing the dock keeps Undo/Redo clickable and expanding restores the full dock; “Về gốc” from a deep leaf centres root at unchanged zoom; it is disabled with reason when root is already centred.
- No map data/format change.
