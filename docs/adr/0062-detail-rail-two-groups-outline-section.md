# ADR 0062: Ngăn chi tiết — hai nhóm Style/Media & Links, tooltip Mức, switch Việc, Outline tách section

Status: accepted (PO redesign panel; implemented). Nguồn: PO redesign Ngăn chi tiết đối chiếu `NotePanel.tsx` thật trên `origin/main@4a08960`. Amend ADR 0050 (gom nhóm theo tần suất) + ADR 0051 (nhãn liệt kê mục bên trong); không supersede. File tên phân biệt với `0050-canvas-empty-context-menu.md` trùng số.

## Context

Thứ tự thật trước amend: Breadcrumb + TTS + Đóng → Định nghĩa EN/VI → Mức + dòng `hintLevel` luôn hiện → Hạn/Task → khối "Mở rộng thêm" một nút liệt kê đủ 6 thuộc tính (PR86+PR89) → Dàn ý luôn mở cuối panel. Phàn nàn gốc: khối chữ xám liệt kê dài, dòng giải thích chiếm chiều cao thường trực, Dàn ý chiếm chỗ khi đang viết Định nghĩa.

## Decision

1. **Thứ tự nửa trên:** Header (Breadcrumb + Đọc + Đóng) → Định nghĩa + segmented EN/VI tại chỗ → Mức (1–3) → khối Task/Hạn một khối hai trạng thái → hai nhóm thuộc tính nâng cao → Dàn ý section riêng dưới cùng. Định nghĩa và nhãn trường (`level`, `dueLabel`, 6 nhãn thuộc tính) giữ nguyên văn (đã khoá glossary).
2. **`hintLevel` → tooltip (i):** bỏ dòng luôn-hiện dưới ô Mức; nút (i) cạnh nhãn Mức (≥48px) mở popover khi tap (mobile không hover), `title`/`aria-label` giữ nguyên văn "Mức chi tiết đổi số Chủ đề hiện trên Bản đồ, không đổi nội dung Bản đồ." — nội dung giữ nguyên vì đây là dòng chống nhầm lẫn thật (khác `levelDetailNote` ở Dock, ngoài phạm vi, không đụng).
3. **Hai nhóm thay disclosure đơn (sửa ADR 0051):** nút "Kiểu hiện/Style" chứa Biểu tượng → Hình dạng → Nhãn màu; nút "Ảnh & liên kết/Media & links" chứa Ảnh trong node → File đính kèm → Liên kết ngoài. Nhãn đóng không còn liệt kê 6 mục (lý do amend 0051: liệt kê đầy đủ gây khối chữ xám dài; thay bằng tên nhóm + `Đã có: …` gắn đúng nhóm có dữ liệu, giữ cơ chế ADR 0050/0051 là không tự mở rộng). Mỗi nhóm là disclosure riêng ≥48px, nhớ trạng thái mở/đóng theo máy qua key mới `kwanmind.railGroups` (thay `kwanmind.railMore`), không ghi vào file Bản đồ. Mở nhóm hiện 1 dòng trấn-an rút ngắn `moreHint`: "Chỉ đổi cách hiện — không xoá Chủ đề." (bỏ vế "trạng thái được nhớ trên máy này" khỏi panel). Picker con không đổi; root không có Biểu tượng → nhóm Style vẫn hiện.
4. **Task/Hạn một khối hai trạng thái:** là Việc → nhãn Hạn + `dueExplainer` rút ngắn luôn-hiện ("App nhắc khi đến ngày — chỉ khi mở app." / "Reminds when the day comes — only when you open the app.") + quick-pick + "Chọn ngày khác…" (cơ chế ADR 0052 giữ nguyên). Chưa là Việc → 1 dòng "Chuyển thành Việc để đặt hạn" + switch `role=switch` ≥48px (thay câu dài `dueNonTaskNote` cũ + nút `dueMakeTask`; bật = `onMakeTask`, khối Hạn xuất hiện thay dòng này). Nếu đã có hạn lẻ: cảnh báo ngắn luôn-hiện ngay trên switch: "Hạn {due} chỉ lưu khi là Việc — bật công tắc để giữ." (chống mất hạn, không giấu vào tooltip).
5. **Outline tách section:** header là nút ≥48px "Dàn ý · {n} chủ đề con"/"Outline · {n} sub-topics" (`aria-expanded`), mặc định đóng; bấm mở danh sách tap-to-jump (giữ nguyên), hàng đang chọn vẫn highlight. Khi người dùng focus/chỉnh Định nghĩa, Outline tự đóng. Không làm tab ngang Inspector|Outline (tab giấu breadcrumb/Định nghĩa và phá thói quen scroll).

## Ngoài phạm vi

Không đổi picker con, không đổi data model/file format, `levelDetailNote` ở Dock không đụng, PR112/118 (Lịch sử) không liên quan. Persistence key mới là device-local, không vào `MapState`.
