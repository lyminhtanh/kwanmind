# Spec — Fit measured dock inset, collapsible dock, centred root (ADR 0067)

- Fit: bottom inset = measured `.km-dockw` height + 16px at every width; `canvasBottomPad` likewise. After Fit, lowest node bbox ∩ `.km-dockw` = ∅ (360px & 1200px e2e).
- Collapse: btn “Ẩn thanh công cụ”/“Hide toolbar” (≥48px) → pill with Hoàn tác/Làm lại + “Hiện thanh công cụ”/“Show toolbar”; no auto-hide; Focus mode unchanged.
- Về gốc: pan root centre to viewport centre both axes at current zoom via `zoomRef`; disabled+reason when already centred; distinct from Vừa khung.
