# 0142 — Dàn ý: nhãn cấp SR, hiện Định nghĩa rút gọn, biểu tượng nội dung phụ, thu/mở Nhánh trong Dàn ý

Status: Accepted (2026-12-15, issue 555, PO-O1/O3/O5/O6/O7; owner ruling accepts all PO items, drops PO verdicts)

## Decision
Amends ADR 0048/0049 scope for Dàn ý rows only (no keyboard-edit or export change here):
- PO-O1: SR label "Mức {level}, Chủ đề {path}: {text}" (+ Việc done/undone + Hạn + extras) via pure `outlinePositionPath` in `src/lib/mindmap.ts`.
- PO-O3: "Hiện Định nghĩa trong Dàn ý" toggle, default OFF, per-device `kwanmind.outlineShowDefs.v1`; one-line truncated Định nghĩa preview. No File change.
- PO-O6: consistent extras (Định nghĩa/Ảnh/File đính kèm/Liên kết ngoài) via pure `outlineExtraKinds`; text labels on selected row + SR text; missing blob still shows indicator.
- PO-O7: visible Thu gọn/Mở rộng Nhánh button (≥48px) in Dàn ý reusing map `collapsed` via host `commit(setCollapsed(...))`.
- PO-O5 verified only: "Chỉ việc chưa xong" label/behaviour unchanged.

Portable core: path/extras rules pure in mindmap.ts; adapters = OutlineView (web) + host wiring in mindmap-studio. Default view stays Bản đồ. Agent B/C items (keyboard split/merge, images-inline, export) are separate batches.
