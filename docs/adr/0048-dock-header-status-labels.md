# 0048 — Dock/header status labels always visible; Detail-level footnote

Status: accepted (PO feedback round 2, implemented with this ADR).

The dock `⋯` button always shows its text under the glyph — "Thu phóng" /
"Zoom", and on narrow (≤480px) screens "Thu phóng và Làm lại" / "Zoom and
redo", because the popover then also holds Redo (ADR 0013 narrow grouping
kept; the label says so up front instead of moving Redo out).

Header cloud and lock buttons show their *state* as visible text at all
widths/modes, not only the action: cloud shows "Mây: Đã lưu" / "Cloud: Saved",
"Mây: Chưa lưu", "Mây: Chưa liên kết", "Đang lưu lên mây…", "Lỗi lưu lên mây",
"Cần đăng nhập lại Google" (EN equivalents in strings.ts); lock shows
"Khóa sửa" when unlocked and "Đang khóa" when locked. aria-label/title keep
the action ("Mở khóa" when locked) so screen readers announce what will
happen. This extends ADR 0044 (labels visible by default): a state icon alone
does not tell a new user whether the local copy is safe on the cloud or
whether editing is locked.

"Mức chi tiết" / "Detail level" keeps its locked glossary names
Gọn/Chi tiết/Đầy đủ. Under the segmented control a one-line on-screen note
states what it does — "Ẩn bớt Chủ đề ở cấp sâu hơn. Không xóa gì — chỉ đổi số
Chủ đề đang hiện." — and each button carries a full tooltip in VI+EN. No
glossary rename: the note is a direct consequence of the existing locked
definition.

Label colour stays `inherit` (`--ink`): contrast against `--bg`/`--chip` is
≥7:1 in light (`#0b0b0b` on `#efefed`/`#ffffff`) and dark (`#f5f5f4` on
`#1f1f1d`/`#0a0a0a`) tokens — verified numerically in the PR.
