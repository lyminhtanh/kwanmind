# ADR 0113: Dialog "Thay đổi gần đây" — dữ liệu từ CHANGELOG, hiện một lần theo phiên bản

- Trạng thái: Accepted (2026-12-12)
- Số ADR: 0113 — đổi từ 0110 khi chốt merge PR #473 vì 0110 đã thuộc shapes (PR #477 vào main), 0111 thuộc PR #482 (onboarding) và 0112 thuộc PR #484 (left-library), cả hai đang mở.

## Bối cảnh

KwanTalk có dialog "Thay đổi gần đây" hiện khi mở app sau bản cập nhật: tiêu đề, hai nhóm "Tính năng mới" / "Sửa lỗi", mỗi dòng `DD/MM/YYYY <mô tả ngắn>`, cuối dialog dòng phiên bản, link "Tải lại trang", nút chính "Đóng". Kwanmind chưa có mục tương đương; người dùng không biết bản mới có gì.

## Quyết định

1. **Nguồn dữ liệu**: file riêng `src/lib/recent-changes.ts` (pure, không React) gồm các mục `{date, kind: 'feature'|'fix', textVI, textEN}` seed bằng tay từ `CHANGELOG.md` trên main — mục `[1.2.0] — 2026-12-11` và các mục `[Unreleased]` đã gộp (ghi ngày 12/12/2026, ngày dialog này phát hành). Không invent tính năng không có thật trong CHANGELOG. Mỗi lần phát hành: thêm mục mới vào file này cùng lúc cập nhật CHANGELOG.
2. **Hiện một lần theo phiên bản/build**: helper thuần `shouldShowRecentChanges(stored, current)` trong cùng file. Stamp hiện tại = `recentChangesSeenStamp(version, build)`; dialog tự hiện khi chưa có last-seen hoặc stamp khác last-seen trong `localStorage` (`kwanmind.recentChanges.seen.v1`). Bấm Đóng (hoặc Esc, hoặc bấm scrim) lưu last-seen. Kiểm chứng bằng unit test: chưa xem → hiện, đã xem cùng stamp → không hiện, khác stamp → hiện lại.
3. **Phiên bản/build**: project chưa có pipeline build-sha. `version` đọc từ `package.json` qua `NEXT_PUBLIC_APP_VERSION` (khai trong `next.config.ts`); `build` chỉ có khi deploy set `NEXT_PUBLIC_BUILD_ID` (đã có sẵn trong telemetry client). Khi chưa có build sha, dòng cuối dialog hiện `Kwanmind · v{version} · {DD/MM/YYYY}` (ngày phát hành mới nhất trong dữ liệu); khi có build thì `Kwanmind · v{version} ({build}) · {ngày}`. Không bịa build sha.
4. **Entry point mở lại thủ công**: hàng "Thay đổi gần đây" trong trang Hiển thị (⋯ → Hiển thị, nơi chứa các mục Cài đặt theo máy: Gam màu, Bảng phong cách, Ngôn ngữ giao diện, Cỡ chữ... theo ADR 0102), mở cùng một dialog.
5. **Hình thức**: theo mẫu KwanTalk — sheet/trung tâm qua `.km-helpwrap`/`.km-help` sẵn có (pattern của FindReplace/CommandPalette/Hist.), màn hẹp ≤640px thành bottom sheet bo tròn trên (`--radius-sheet`), token CSS variables only (không hardcode màu), chữ ≥17px (`--text-easy`), tap target ≥48px (`--control-min`), đóng bằng nút Đóng, bấm nền ngoài (scrim) và Esc. Cả hai ngôn ngữ VI/EN qua `strings.ts`.

## Hệ quả

- Thêm một file dữ liệu phải giữ đồng bộ với CHANGELOG mỗi đợt phát hành (đã ghi trong comment đầu file).
- Người dùng ở chế độ riêng tư (localStorage bị chặn) sẽ thấy dialog mỗi lần mở — chấp nhận được, không có lỗi.
