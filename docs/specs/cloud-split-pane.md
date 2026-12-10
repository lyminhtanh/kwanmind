# Spec: Cloud split-pane modal (amend ADR 0064)

Nguồn yêu cầu: PO đối chiếu demo (file demo đính kèm là mockup toàn app, không chứa modal Cloud).
Vỏ: header (tiêu đề + badge tên Bản đồ + đóng) → rail trái `--io-rail` / pill strip <720px → detail cuộn độc lập từng tab → footer (status trái, Đóng, primary lặp của tab).
Không đổi: thứ tự/nhãn 4 luồng, mọi cảnh báo nguyên văn đúng tab, paste collapsible tự mở, Reset 2 bước inline, logic 3 trạng thái Cloud, nhãn nút hiện có.
A11y: role=dialog/aria-modal, scrim `--scrim-strong`, `--z-help`, focus-trap, Esc một lớp qua handler ioOpen, trả focus về nút mở.
Token: chỉ CSS variables repo (`--space-*`, `--radius-*`, `--chip/--line/--accent/--muted`); không hex/Tailwind/font của demo.
