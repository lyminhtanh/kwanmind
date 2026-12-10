# Phân biệt nhãn cùng chữ ở điểm dùng: Mức sâu hiển thị vs Chi tiết tối đa; Xóa (vào Thùng rác) vs Xóa hẳn; ghi chú hệ quả dưới nút lưu/xuất (amends ADR 0048, ADR 0064, ADR 0043/0044)

## Context
Synthesis #16 (PO): same words collide at point of use — rail "Mức" (a topic's depth) vs dock "Mức chi tiết" (view cap); Library "Xóa" does not separate soft-delete to Trash from permanent "Xóa hẳn"; the two cloud-save buttons (Lưu lên mây / Lưu vào Google Drive của tôi) do not say their difference; the two HTML exports (read-only share page vs static publish) look alike and the read-only one lacks the privacy warning publish already has.

## Decision (amend ADR 0048 §names-locked, ADR 0064 share card, ADR 0043/0044)
1. Dock view cap renamed "Mức chi tiết" → **"Chi tiết tối đa"** / EN "Maximum detail" (`detailLevel`, aria group + palette commands + hintLevel). Rail topic-depth label renamed "Mức" → **"Mức sâu hiển thị"** / EN "Shown depth" (`level`, `levelSelectLabel` spells out the difference). GLOSSARY updated; behaviour (Gọn/Chi tiết/Đầy đủ, caps) unchanged.
2. Library soft-delete button renamed "Xóa" → **"Xóa (vào Thùng rác)"** / EN "Delete (move to Trash)" (`deleteMap`); "Xóa hẳn" / "Delete forever" unchanged. Canvas topic delete ("Xóa", undoable) unchanged.
3. Each cloud-save button gets a one-line consequence note directly under it (`cloudSaveNote`: overwrites the linked cloud file, on-device map unchanged; `cloudDriveNote`: copy into Drive, no linked file for later saves).
4. Read-only HTML export gets its own one-line privacy note directly under the button (`sharePagePrivacy`: file holds all map text; anyone with the file can read it), same position as `publishPrivacy` under publish. Both export buttons keep distinct names.

## Consequences
Strings VI+EN only; no behaviour, format or storage change. E2E names updated (dock group, rail hint, library delete menuitem).
