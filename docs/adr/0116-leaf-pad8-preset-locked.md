# ADR 0116: Lá dài theo nhãn +8px (leafPad8) — thuộc tính khoá theo preset (amend ADR 0108)

Status: Accepted (thay phần "lá theo nhãn +8px" còn thiếu của spec bất đối xứng ADR 0108; audit 2026-12-12 C-royal-steamboat ghi THIẾU)

Amend: ADR 0108 (nhánh bất đối xứng, §2/§5) sau các amend 0114 (taper/jitter) và 0115 (toy/HQ). ADR 0102 giữ nguyên: cờ này là thuộc tính khoá cứng của từng preset trong `BranchStyle` (`branch-geometry.ts`), không vào File bản đồ, không có nút chỉnh lẻ.

## Quyết định (portable rule)

1. **Lá nào được +8px**: node **không có con trong toàn bộ tập Chủ đề** (cùng phép kiểm lá `childrenOf(state, id).length === 0` mà `isLabelOnLine` dùng). Cha đã thu gọn (collapsed) nhưng còn con thì **không** phải lá — không được pad. Gốc có con cháu cũng không pad (không có con mới là lá).
2. **Preset nào**: chỉ 6 preset designer ADR 0107 (`meadow-wind, lantern-night, toy-room, headquarters, royal-twilight, steamboat-ink`) bật `leafPad8: true`. 10 preset gốc ADR 0102 không có cờ → mặc định tắt, hành vi giữ nguyên byte-for-byte.
3. **Tính từ đâu**: `LEAF_PAD_W = 8` trong `node-size.ts`; `nodeSizeFor` cộng đúng 8px **sau** clamp bề rộng tự động `[200, 320]` (lá chạm trần vẫn +8). Wrap dòng và chiều cao đo trên bề rộng **chưa** pad, nên pad không đổi số dòng/chiều cao — chỉ nới bề rộng hộp lá theo nhãn.
4. **Seed**: không dùng seed/hash. "+8px" là hằng số cố định cho mọi lá của preset bật cờ (khác jitter ±20%/±8° của ADR 0108 §3 theo `${presetId}:${topicId}`) — cùng file, cùng preset, mọi máy đều ra đúng +8px.

## Tương tác chống chồng lấn (điểm mâu thuẫn tiềm ẩn với ADR 0108 §3/§4)

ADR 0108 chốt jitter/độ dày không đổi layout. leafPad8 **có** đổi bề rộng lá, nhưng không phá slotting vì pad nằm **trong** `nodeSizeFor` — nguồn cỡ duy nhất mà mọi layout đọc:

- auto/balanced/topdown/radial/stack: `sizeOf` truyền `leafPad` (từ `AutoLayoutOptions extends NodeSizeOptions`) + `isLeaf`; cột/rosette tính trên cỡ đã pad nên khoảng cách cha–con tự giãn, không chồng.
- Studio: `layoutOpts` (bố cục thường + presentation) và `sizeOf` của renderer truyền cùng cờ → div node vẽ đúng cỡ đã pad.
- Export PNG/PDF: `exportNodeSizes` đọc `branchStyle.leafPad8` từ `ExportOptions`; `pdfPageBounds` nhận thêm `branchStyle` để trang PDF giãn đúng như PNG/màn hình. Preview = export giữ nguyên.
- **Bố cục tự do (free) ngoại lệ có chủ đích**: `topicSize` mode free giữ `NODE_W` cố định, không pad — vị trí do người dùng đặt tay, nới hộp sẽ đè node kề. Lá ở free giữ nguyên cỡ cũ.

## Kiểm chứng

- Unit: lá +8px đúng bằng, node có con không đổi, tắt cờ không đổi, chạm trần 320 vẫn +8, chiều cao không đổi (`node-size.test.mjs`); layout auto có pad không chồng rect và cột lá dịch phải (`auto-layout.test.mjs`). Các test layout/export hiện có phải xanh.
