# Outline inline editing is core, sharing the canvas commit path

Status: accepted, implemented (feat/outline-inline-edit); Enter sentence superseded by ADR 0143

The outline (`src/components/studio/OutlineView.tsx`) is a core view rendered inline in the studio shell, not an optional package, so inline editing there is **core** — not a lazy package under ADR 0027. ADR 0027 packages are off by default and load only when enabled; outline editing must work for every user who opens the outline and needs no new host port: it reuses the existing pure operations `setText`, `addSibling`, `addTopic`, `moveTopic`, `reorderTopic` in `src/lib/mindmap.ts` through the same `commit()` path the canvas uses, so the editing lock gate (`mindmap-studio.tsx`, `isCollapsedOnlyChange`) applies unchanged. No lazy chunk, no manifest, no registry entry.

## Interaction contract (PO chốt)

| Hành vi | Chốt | Ghi chú / xung đột xử lý |
|---|---|---|
| Vào sửa | Desktop: **double-click** vào chữ hoặc F2 / Enter khi hàng đang chọn. **Single-click = chọn hàng + đồng bộ chọn trên canvas, không rời panel.** Nhảy tới node giữ qua nút ⤢ trên hàng | Click đơn không còn nhảy như trước. Đánh đổi có chủ đích — nhảy vẫn 1 chạm qua ⤢ |
| Text edit | Ô `<input>` inline trong Dàn ý, commit qua `setText(state,id,curLang,value)` trong `commit()` | Host (`mindmap-studio.tsx`) nối callbacks vào `commit()`; OutlineView thuần, không tự ghi state |
| Enter (đang sửa) | Commit draft → `addSibling` → sửa ngay node mới cùng cấp | **Khác quán tính text-editor**: hint dưới ô sửa "Enter=dòng mới · Esc/Ctrl+Enter=xong …" |
| Tab (đang sửa) | Commit draft → làm con của anh/chị em liền trước (`outlineIndentParentId` + `moveTopic`); không có anh trước → không làm gì | Tab ở outline nghĩa là "thụt cấp", không phải thêm con vào chính node |
| Shift+Tab (đang sửa) | Commit draft → `moveTopic(id, parent-of-parent)` (`outlineOutdentParentId`); con của root là no-op | **Đã thống nhất với canvas theo ADR 0072** (trước đây canvas Shift+Tab = tách chủ đề; tách nay ở Alt+Enter, chỉ Map) |
| Esc / Ctrl(⌘)+Enter | Huỷ draft (Esc) / commit và thoát sửa (Ctrl+Enter). Blur = commit | Dòng "Giống canvas" cũ đã sai: canvas Esc trước đây commit. ADR 0072 sửa canvas thành Esc = huỷ draft trên cả hai bề mặt |
| Kéo thả sắp xếp | Grip handle (⋮⋮): thả lên hàng cùng cha = `reorderTopic`; khác cha = `moveTopic` + `reorderTopic` (`applyOutlineDrop`). Desktop HTML5 DnD; mobile pointer events trên grip. Root không kéo/thả | Grip-only để không xung đột cuộn cảm ứng |
| Thêm con/cùng cấp không bàn phím | Nút `＋` (con) / `⊕` (cùng cấp) + `▶`/`◀` thụt/lùi + `⤢` nhảy trên hàng đang chọn/đang sửa | Lối vào mobile + người không thuộc phím tắt |
| Xoá | **Không** thêm Delete-trong-outline đợt này | Xoá qua floatbar/palette/canvas |
| Lock (`active.locked`) | Không render ô sửa/grip/nút sửa; host callbacks tự chặn + `commit()` hiện lock hint nếu cố ý | Một cổng Lock dùng chung |
| IME tiếng Việt | Guard `isImeComposing(e.nativeEvent) || composingRef` — composing thì Enter/Tab không kích hoạt; Tab chỉ `preventDefault` | Thiếu sẽ cắt từ tiếng Việt đang gõ dở |
| Tìm kiếm / lọc | Search phẳng và onlyUnfinished: **chỉ nhảy, không sửa/không kéo**, banner "Đang lọc — tắt lọc để sửa trong Dàn ý". Lọc màu (soft-dim, ADR 0041) vẫn sửa được | Hàng hiển thị không phải hàng kề thật |
| Mobile | Tap = chọn; tap lần 2 vào chữ trong <400ms = sửa; nút trên hàng thay Tab/Shift+Tab; grip kéo bằng pointer events | Ô sửa tối thiểu 40px |
| Hoàn tác | Mọi thao tác qua `commit()` → undo/redo như canvas | Không nhánh undo riêng |

## Phạm vi đợt đầu (core tối thiểu)

Sửa inline + Enter thêm cùng cấp + Tab/Shift+Tab thụt/lùi cấp + grip kéo thả + guard Lock/IME + tắt sửa khi search/onlyUnfinished + nút thay thế trên mobile. Ngoài phạm vi: Delete trong outline, chuột phải/long-press menu, sửa inline trong kết quả tìm kiếm.

## Hệ quả

- `OutlineView` nhận callbacks (`onRename`, `onAddSibling`, `onAddChild`, `onIndent`, `onOutdent`, `onMove`, `locked`, `selectedId`) do host nối vào `commit()`.
- `Shortcuts.tsx` tách mục theo bề mặt: nay theo ADR 0072, các hàng đang sửa render từ bảng hợp đồng phím dùng chung (`src/lib/key-contract.ts`); canvas Shift+Tab=lùi cấp, Alt+Enter=tách chủ đề (chỉ Map).
- Pure helpers `outlineIndentParentId`/`outlineOutdentParentId`/`applyOutlineDrop` trong `src/lib/mindmap.ts` có unit test.
