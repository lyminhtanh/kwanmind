# ADR 0067: AI ngoài xuất đúng một khối JSON MindmapFile; bộ SKILL.md + prompt dán chat; import xem trước rồi lưu

Status: accepted (PO external-AI; implemented). Nguồn: PO đối chiếu File/`#map=`/OPML/Trợ lý trên `origin/main@5b3c2d7`. Không sửa ADR 0017/0029/0037 — chỉ tham chiếu.

## Decision

1. Định dạng cho AI ngoài là **đúng một khối JSON `MindmapFile`** (nguyên mẫu `SAMPLE_FILE`), validate bằng `parseMindmapDetailed` sẵn có. `#map=` (ADR 0037) không phải đầu ra của AI ngoài: cap 8.000 ký tự và model chat thường không deflate+base64url được — không hứa "dán link là import 1-click" với model không có code execution.
2. Bộ phân phối gồm đúng hai artifact lưu ở `public/prompts/`: `kwanmind-map/SKILL.md` (frontmatter chuẩn Claude Skills, `name: kwanmind-map`) và prompt ngắn dán chat thường bản VI + EN (`prompt-vi.txt`, `prompt-en.txt`). Tải trực tiếp trong app, không nhúng nguyên văn vào bundle JS.
3. Import là **xem trước rồi lưu khi người dùng chọn** (precedent ADR 0037): dán JSON hoặc chọn file `.json` qua parser File sẵn có → hiện tiêu đề/số Chủ đề hoặc lỗi parser → nút "Lưu vào Thư viện" mới tạo Bản đồ mới. Không tự lưu, không thay Bản đồ hiện tại.
4. Giới hạn sinh do prompt tự ràng: ≤60 nút, sâu ≤3 mức, `t` ≤120 ký tự, `d` ≤600 ký tự; bài dài chia nhiều File. Cấm `im`/`at`; chỉ dùng `i/u/s/col/due` trong tập giá trị liệt kê. OPML (ADR 0029) là dự phòng thứ ba một chiều (khi model không xuất được JSON hợp lệ), ghi rõ mất `col`/icon/`due`/checkbox.
5. Guide Worker (ADR 0017) giữ nguyên phạm vi trả lời how-to; không mở endpoint sinh Bản đồ từ tài liệu người dùng.
6. Thẻ "Tạo bằng AI ngoài" đặt trong panel Import/Export (JsonPanel, sau card File, trước Cloud), kèm cảnh báo riêng tư hai chiều: app không gửi gì đi; nội dung dán cho nền tảng AI ngoài (gồm PDF/tài liệu học) nằm trên máy chủ của nền tảng đó — Kwanmind không thấy và không giữ. Không đặt trong panel Cloud/sync. Nguyên tắc nhãn (PO feedback lần 26): dòng giải thích đời thường đặt ngay trên thẻ, dưới tiêu đề “Tạo bằng AI ngoài”, trước hai nút tải/chép; thuật ngữ kỹ thuật (`SKILL.md`/`prompt`/`JSON`) chỉ xuất hiện trong ngoặc hoặc ở dòng phụ cho người rành; đổi nhãn không đổi hành vi (vẫn một khối JSON `MindmapFile`, vẫn xem trước rồi mới lưu).

## Không đổi

Schema `MindmapFile`, `parseMindmapDetailed`, share link `#map=` (ADR 0037), OPML (ADR 0029), guide Worker (ADR 0017). Không thêm server.

## Hệ quả chấp nhận

Prompt là văn bản tải về — model yếu vẫn có thể xuất JSON hỏng; app báo lỗi đúng vị trí parser chỉ ra và OPML là đường dự phòng.
