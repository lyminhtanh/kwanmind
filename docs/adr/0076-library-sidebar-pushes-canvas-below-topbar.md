# 0076 — Thư viện là sidebar đẩy canvas dưới topbar; Fit tính lại khi đổi layout thư viện

- Ngày: 2026-12-10
- Trạng thái: Chấp nhận
- Liên quan: ADR 0049 (welcome/drawer), ADR 0067 (Fit theo dock), ADR 0071 (fit min zoom), audit A-desktop #2/#3/#5

## Quyết định

1. Ở màn rộng ≥901px, Thư viện là sidebar nằm dưới topbar (top = chiều cao topbar đo bằng ResizeObserver qua `--km-top-h`), đẩy canvas sang phải thay vì phủ topbar và canvas. Scrim chỉ phủ phần canvas còn lại; dock căn giữa theo phần canvas đã đẩy. Ở màn hẹp (<901px) drawer vẫn phủ canvas nhưng vẫn nằm dưới topbar — topbar không bao giờ bị che.
2. Tên Bản đồ trong Thư viện hiển thị tối đa 2 dòng (line-clamp) kèm `title` đầy đủ.
3. Khi mở/đóng Thư viện ở màn rộng, nếu zoom hiện tại vẫn bằng zoom của lần Fit gần nhất thì Fit chạy lại với padding 24px (`FIT_INSETS`) theo bề ngang stage mới. View đã zoom/pan thủ công giữ nguyên; resize viewport thuần giữ hành vi giữ-tâm-hình cũ (PO-CV4, không re-fit).
4. Menu ⋯ có separator giữa mọi nhóm (Xem màn hình / Làm với Bản đồ này / Lưu và xuất file). Hàng `aria-disabled` trong menu giữ opacity 0.75 và lý do-in-hàng bằng màu ink (không còn xám mờ trên xám mờ).

## Hệ quả

- Mở thư viện không còn cắt tên Bản đồ trên topbar và không che mất nhánh trái của canvas.
- Đổi layout thư viện kích hoạt tính lại Fit đúng một lần khi đang ở trạng thái Fit; người đã zoom tay không bị kéo về.
- `--km-top-h` là biến đo từ DOM, không phải hằng số CSS.
