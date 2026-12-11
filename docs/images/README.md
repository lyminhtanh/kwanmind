# Screenshot nguồn cho README

Chụp ngày 2026-12-11 bằng Playwright (Chromium headless) từ
https://kwanmind.pages.dev (bản production trên Cloudflare Pages — app local
từ worktree không lên được trong 3 phút nên dùng bản live), trên nền commit
`d99e6be` (origin/main).

| File | Trạng thái |
| --- | --- |
| `01-canvas.png` | Màn hình chính với Bản mẫu hiện tại (Next Token Prediction). Trên main chưa có Bản mẫu Việt Nam ba miền — ADR 0103 mới ghi quyết định, chưa có code mẫu. |
| `02-outline.png` | Dàn ý (Outline) của cùng Bản đồ. |
| `03-library.png` | Thư viện với 2 Bản đồ: Bản mẫu và một Bản đồ mới tạo bằng tay qua UI (`+ New map`). |
| `04-detail.png` | Ngăn chi tiết của Chủ đề "Tokens" đã chọn. |
| `05-present.png` | Trình bày (Present), bước đang dừng ở Chủ đề "Tokens". |
| `06-mobile.png` | Bản đồ trên viewport hẹp 390px. |

Ghi chú: chip "Sample map — edit freely" ở góc dưới trái là biển hiệu thật của
app khi mở Bản mẫu, không có nút đóng, nên vẫn hiện trong ảnh thật.

Ảnh cũ ở `docs/screenshots/` (PR #151) giữ nguyên; bộ này là bản chụp lại
đầy đủ 6 trạng thái cho lần viết README tới.
