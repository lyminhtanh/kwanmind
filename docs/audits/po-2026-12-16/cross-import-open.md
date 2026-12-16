# PO ảo người dùng chuyển từ ứng dụng sơ đồ tư duy quen thuộc — Mở/nhập Bản đồ có sẵn & điều hướng Bản đồ ↔ Dàn ý

- Ngày: 2026-12-16 · Bản kiểm: worktree `/home/lmt/workplace/kwanmind-po2-cross`, nhánh `docs/po2-cross-import` @ `4b4edbd`
- Đối tượng: live `https://kwanmind.pages.dev/` (ngôn ngữ trình duyệt EN nên nhãn trên ảnh là EN; thuật ngữ trong báo cáo dùng từ khoá đã khoá: Bản đồ, Chủ đề, Dàn ý, Thư viện, File bản đồ)
- Thiết bị: tablet 768×1024 chính, mobile 390 điểm kiểm phụ · Chụp bằng Chromium headless qua Playwright trên trang live
- Personas: người dùng hằng ngày của ứng dụng sơ đồ tư duy quen thuộc, mang sang thói quen tay: mở file từ danh sách/thư viện, nhập file/kéo-thả file vào cửa sổ, chuyển Bản đồ ↔ Dàn ý bằng một nút chuyển chế độ xem cố định trên header, đọc tài liệu nhiều Chủ đề từ Chủ đề gốc xuống
- Phạm vi duy nhất: mở/nhập một Bản đồ có sẵn → điều hướng Bản đồ ↔ Dàn ý của tài liệu nhiều Chủ đề. Báo cáo này READ-ONLY: không sửa code, không tạo/sửa Bản đồ nào; lần nhập thử dừng ở hộp xác nhận, chưa áp dụng.
- Cách đi đã thử: mở trang → bỏ qua onboarding → Thư viện → ⋯ (Thêm) → Xuất → hàng Cloud → bật Chế độ dễ đọc → Dàn ý → Panel File bản đồ → nhập lại chính File bản đồ vừa tải xuống để xem hộp xác nhận.

Điểm đúng thói quen (giữ nguyên): hàng Bản đồ trong Thư viện bấm là mở, có nhãn “Open now”; Panel File bản đồ có tab riêng cho File và dán JSON / Trao đổi định dạng (OPML) / Chia sẻ và xuất bản; hộp xác nhận nhập nói rõ Thay thế hay Thêm như bản đồ mới và nhắc Lịch sử thay đổi; trong Dàn ý đã có nút “⤢ Tới Bản đồ” nhảy về đúng Chủ đề; nút Vừa khung (Fit) có sẵn ở dock dưới.

## 1. [Chặn chuyển đổi] Thư viện không có lối “Mở/Nhập file” — nhập bị giấu sau ⋯, ở Chế độ gọn chỉ tới được bằng cửa sau hàng Cloud

![Thư viện tablet: chỉ Tìm, + Bản đồ mới, + Thư mục, không có nút mở/nhập file](shots/02-tablet-library.png)

Ảnh: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/02-tablet-library.png` (mobile tương tự: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/11-mobile-library.png`)

- Thói quen kỳ vọng: từ danh sách file/thư viện, bấm “Mở…” / “Nhập file…” (thường cạnh nút tạo mới) rồi chọn file trên máy; file nhập vào thành một Bản đồ mới trong Thư viện.
- Thực tế: Thư viện chỉ có ô tìm, nút tạo Bản đồ mới và tạo Thư mục. Menu ⋯ ở Chế độ gọn (mặc định) chỉ có Chia sẻ, Xuất, Chế độ dễ đọc, Trình bày, Chủ đề (theme), Khoá sửa, Cloud — không có hàng Nhập/Xuất File bản đồ. Hộp Xuất cũng chỉ toàn lệnh xuất. Muốn nhập phải bấm hàng “Cloud — Chưa liên kết file mây”, Panel File bản đồ mở ra ở tab Đồng bộ mây rồi mới tự chuyển tab “File & paste JSON”. Người chuyển đổi kết luận quanh một vòng: “app này không mở được file”.

![Menu ⋯ ở Chế độ gọn không có hàng nhập File bản đồ](shots/03-tablet-more-clean.png)

Ảnh: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/03-tablet-more-clean.png`

![Hộp Xuất chỉ có lệnh xuất](shots/13-tablet-export-dialog-clean.png)

Ảnh: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/13-tablet-export-dialog-clean.png`

![Bấm hàng Cloud mới mở Panel File bản đồ, lại mở ở tab Đồng bộ mây](shots/14-tablet-cloud-row-panel.png)

Ảnh: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/14-tablet-cloud-row-panel.png`

- Đề xuất: thêm nút “Mở file… / Nhập File bản đồ…” ngay dưới “+ Bản đồ mới” trong Thư viện (cả hai chế độ), mở thẳng tab File của Panel File bản đồ hoặc bộ chọn file rồi qua hộp xác nhận ở mục 5; giữ hàng tương ứng trong ⋯ ở Chế độ gọn. Đây là thay đổi phạm vi Chế độ gọn đã khoá — cần ADR sửa đổi kèm PR.
- File: `/home/lmt/workplace/kwanmind-po2-cross/src/components/studio/LibraryPanel.tsx:812` (nhóm nút tạo mới), `/home/lmt/workplace/kwanmind-po2-cross/src/components/mindmap-studio.tsx:4307` (menu ⋯ Chế độ gọn), `/home/lmt/workplace/kwanmind-po2-cross/src/components/mindmap-studio.tsx:3763` (lệnh File bản đồ chỉ nằm ở menu đầy đủ)

## 2. [Chặn chuyển đổi] Chế độ gọn mặc định giấu hẳn nút chuyển Bản đồ ↔ Dàn ý — phải bật Chế độ dễ đọc mới đọc được tài liệu dài theo Dàn ý

![Mở đầu ở tablet: header không có cụm chuyển Bản đồ/Dàn ý, nhiều nhánh tràn khỏi khung phải](shots/01-tablet-map-initial.png)

Ảnh: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/01-tablet-map-initial.png`

- Thói quen kỳ vọng: khi mở một tài liệu nhiều Chủ đề, nút chuyển Bản đồ ↔ Dàn ý nằm cố định trên header để đọc tuyến tính những phần bản đồ vẽ không vừa màn hình.
- Thực tế: mặc định (Chế độ dễ đọc tắt = Chế độ gọn) header không có cụm chuyển chế độ xem và app còn ép mọi đường về Bản đồ. Chỉ sau khi bật Chế độ dễ đọc — một tuỳ chọn chữ to/nút to, không liên quan cấu trúc tài liệu — cụm Bản đồ/Dàn ý mới xuất hiện. Người dùng quen app kia sẽ tìm nút chuyển xem như động tác đầu tiên và bỏ cuộc trước khi kịp đoán phải đổi chế độ chữ.
- Đề xuất: giữ cụm chuyển Bản đồ/Dàn ý ở mọi chế độ (hoặc tối thiểu một hàng “Dàn ý” trong ⋯ nhóm Xem màn hình ở Chế độ gọn), tách khỏi cờ Chế độ dễ đọc; cần ADR sửa đổi Chế độ gọn.
- File: `/home/lmt/workplace/kwanmind-po2-cross/src/lib/layout-mode.ts:161` (`showViewSeg: !clean`), `/home/lmt/workplace/kwanmind-po2-cross/src/components/mindmap-studio.tsx:310` (ép về Bản đồ khi gọn), `/home/lmt/workplace/kwanmind-po2-cross/src/components/mindmap-studio.tsx:3993`

## 3. Mở Bản đồ nhiều Chủ đề không vừa khung ở tablet: nhánh tràn ra ngoài phải, tên Bản đồ bị nút header đè, thẻ chào che mất Chủ đề

![Tablet lúc mở: Chủ đề gốc ở mép trái giữa, các nhánh phải nằm ngoài màn hình, tiêu đề header bị nút Side panel đè, thẻ chào đen che Chủ đề giữa](shots/01-tablet-map-initial.png)

Ảnh: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/01-tablet-map-initial.png` (ở mobile 390 ảnh mở đầu vừa khung hơn: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/10-mobile-map-initial.png`)

- Thói quen kỳ vọng: mở một Bản đồ có sẵn là thấy toàn cảnh (hoặc ít nhất Chủ đề gốc giữa màn hình và các nhánh cấp 1 còn trong khung), rồi mới phóng to.
- Thực tế: tablet mở ở Zoom 100%, Chủ đề gốc dính mép trái và hàng loạt Chủ đề con nằm ngoài khung phải — cảm giác file bị cắt/mất nội dung, phải tự bấm Vừa khung hoặc kéo. Tiêu đề Bản đồ trên header bị nút “Side panel” đè chữ; chú thích Bản đồ thu nhỏ bị cắt (“tap or drag to g…”); thẻ chào lần đầu màu đen che đúng vùng Chủ đề giữa.
- Đề xuất: áp dụng Vừa khung khi mở Bản đồ lần đầu trên thiết bị (khi chưa có view đã lưu cho Bản đồ đó) ở cả tablet; giới hạn độ rộng tiêu đề header ở khoảng 768px và cho nút kề tiêu đề xuống hàng/tràn có kiểm soát thay vì đè chữ; thẻ chào không phủ vùng Chủ đề (neo góc trống hoặc thu gọn).
- File: `/home/lmt/workplace/kwanmind-po2-cross/src/components/mindmap-studio.tsx:1702` (khung vừa-khi-mở-đầu trên 480px theo chú thích), `/home/lmt/workplace/kwanmind-po2-cross/src/components/mindmap-studio.tsx:2129` (`fitZoom`), `/home/lmt/workplace/kwanmind-po2-cross/src/components/mindmap-studio.tsx:3971` (nút tiêu đề Bản đồ), `/home/lmt/workplace/kwanmind-po2-cross/src/components/mindmap-studio.tsx:5056` (chú thích Bản đồ thu nhỏ)

## 4. Trong Panel File bản đồ, nút chính “Nhập” lại nhập từ ô văn bản; nút chọn file nằm hàng hai nhỏ

![Panel File bản đồ: hàng nút Nhập/Tải file/Xuất ra ô/Sao chép ở trên, “or choose a file” nằm dưới](shots/19-tablet-file-panel.png)

Ảnh: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/19-tablet-file-panel.png`

- Thói quen kỳ vọng: vào mục nhập là thấy một nút lớn “Mở file…” ở đầu, bấm mở bộ chọn file hệ điều hành.
- Thực tế: nút đầu tiên mang nhãn Nhập thực chất nhập từ ô dán JSON (ô này đóng mặc định phía dưới), còn bộ chọn file là nút phụ “or choose a file” ở hàng sau. Bấm nút Nhập trước khi dán gì sẽ rơi vào ô trống và báo lỗi khó hiểu; người quen app kia tưởng nút hỏng. Đặt cạnh nhau Import / Download / Export to box / Copy cũng khiến “nhập” và “xuất” lẫn nhau lần đầu dùng.
- Đề xuất: đưa “Mở File bản đồ…” thành nút chính đầu tiên của tab File; đổi nhãn nút từ-ô thành “Nhập từ ô đã dán” và chỉ bật khi ô có nội dung; tách nhóm nhập/xuất bằng nhãn nhóm nhỏ.
- File: `/home/lmt/workplace/kwanmind-po2-cross/src/components/studio/JsonPanel.tsx:365`, `/home/lmt/workplace/kwanmind-po2-cross/src/components/studio/JsonPanel.tsx:370`, `/home/lmt/workplace/kwanmind-po2-cross/src/components/studio/strings-export.ts:26`

## 5. Hộp xác nhận sau khi chọn file: không xem trước cây Chủ đề, nút Thay thế sơn màu nguy hiểm, nhắc phím tắt ⌘Z trên tablet

![Hộp xác nhận nhập: chỉ có tên + số Chủ đề, ba nút Huỷ/Thêm như bản đồ mới/Thay bản đồ hiện tại màu hồng](shots/22-tablet-import-confirm.png)

Ảnh: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/22-tablet-import-confirm.png`

- Thói quen kỳ vọng: nhập file xong được xem trước vài dòng đầu của tài liệu và chọn “Thêm vào Thư viện” là mặc định (nhập không bao giờ ghi đè tài liệu đang mở nếu chưa hiểu rõ).
- Thực tế: hộp xác nhận chỉ có một câu dài (tên file, số Chủ đề, chữ “thay bản đồ hiện tại …”?), nút Thay thế sơn đỏ-hồng như hành động phá huỷ dù bản cũ vẫn khôi phục được qua Lịch sử thay đổi, và câu chữ nhắc “một lần Hoàn tác (⌘Z)” trên thiết bị cảm ứng không bàn phím. Không có xem trước cây Chủ đề như tab nhập từ AI ngoài đã làm được.
- Đề xuất: thêm xem trước tối đa 20 Chủ đề đầu (dùng lại TreePreview sẵn có), đặt “Thêm như bản đồ mới trong Thư viện” làm lựa chọn nổi bật/mặc định, bỏ màu nguy hiểm khỏi Thay thế sau khi đã xem trước, và viết “Hoàn tác” thuần chữ thay vì phím tắt trên cảm ứng.
- File: `/home/lmt/workplace/kwanmind-po2-cross/src/components/mindmap-studio.tsx:5706`, `/home/lmt/workplace/kwanmind-po2-cross/src/components/studio/strings-export.ts:43`, `/home/lmt/workplace/kwanmind-po2-cross/src/components/studio/JsonPanel.tsx:632` (xem trước đã có ở luồng AI ngoài)

## 6. Không kéo-thả được file vào cửa sổ/Thư viện — thói quen tay phổ biến nhất khi chuyển file từ app kia bị rơi im lặng

![Panel File bản đồ ở Chế độ dễ đọc: cách nhập duy nhất là bấm nút chọn file trong panel](shots/19-tablet-file-panel.png)

Ảnh: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/19-tablet-file-panel.png`

- Thói quen kỳ vọng: kéo File bản đồ (hoặc file OPML) từ ứng dụng Tệp thả vào cửa sổ app (hoặc vào Thư viện) là mở hộp xác nhận nhập.
- Thực tế: không có lối thả file nào — thả xuống canvas hay Thư viện đều không có phản hồi. Trong code, điểm nhận file chỉ nằm ở hai bộ chọn file trong panel; các handler kéo-thả còn lại là kéo Chủ đề nội bộ.
- Đề xuất: thêm vùng thả toàn cửa sổ (kéo file vào hiện lớp phủ “Thả để nhập như Bản đồ mới”), phân loại theo đuôi file rồi đi qua đúng hộp xác nhận ở mục 5; Thư viện nhận thả file thì nhập thẳng vào Thư viện.
- File: `/home/lmt/workplace/kwanmind-po2-cross/src/components/mindmap-studio.tsx:3388` (`onIoFile` — điểm vào sẵn có để dùng lại), `/home/lmt/workplace/kwanmind-po2-cross/src/components/studio/JsonPanel.tsx:370`, `/home/lmt/workplace/kwanmind-po2-cross/src/components/studio/JsonPanel.tsx:522`

## 7. Vào được Dàn ý rồi mới gặp ba trở lực đọc tài liệu dài: cụm chuyển xem bị pill Chế độ dễ đọc đè ở 768px, gần nửa màn hình đầu là bộ lọc/xuất PDF, hàng đang chọn phình to đẩy nội dung

![Header khi bật Chế độ dễ đọc ở tablet: cụm Bản đồ/Dàn ý bị pill Easy read đè mất một phần](shots/15-tablet-easy-on.png)

Ảnh: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/15-tablet-easy-on.png`

![Dàn ý: khoảng 40% đầu màn hình là ô tìm + bộ lọc + xuất PDF, Chủ đề gốc mới bắt đầu ở nửa dưới](shots/16-tablet-outline.png)

Ảnh: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/16-tablet-outline.png`

- Thói quen kỳ vọng: mở Dàn ý của tài liệu nhiều Chủ đề là vào ngay Chủ đề gốc ở đầu danh sách, cuộn dọc đọc tiếp; nút quay lại Bản đồ luôn nhìn thấy; bộ lọc/xuất là thứ phụ, đóng mặc định.
- Thực tế: (a) ở 768px khi Chế độ dễ đọc bật, pill “Easy read On” đè lên cụm Bản đồ/Dàn ý khiến nút chuyển xem khó bấm/đọc — đúng lúc người dùng cần chuyển qua lại nhất; (b) khu bộ lọc và xuất PDF Dàn ý mở sẵn trên tablet, chiếm khoảng 40% màn hình đầu, phải cuộn mới tới Chủ đề gốc; (c) hàng Chủ đề đang chọn nở ra một khối nút dài làm toàn danh sách xô xuống. Danh sách đánh số đường dẫn (1.1.1.1…) cũng tạo cảm giác “mục lục chương” hơn là cây Chủ đề, dù nút nhảy ⤢ Tới Bản đồ đã có sẵn trên hàng chọn.
- Đề xuất: ở dải tablet cho cụm chuyển xem xuống hàng hai hoặc rút gọn pill Chế độ dễ đọc khi cụm xem xuất hiện; đóng mặc định nhóm bộ lọc/xuất Dàn ý ở mọi bề rộng (nhớ lựa chọn theo máy); hàng đang chọn chỉ hiện nút theo hàng gọn một dòng. Giữ nguyên nút ⤢ Tới Bản đồ.
- File: `/home/lmt/workplace/kwanmind-po2-cross/src/components/mindmap-studio.tsx:3993` (cụm chuyển xem), `/home/lmt/workplace/kwanmind-po2-cross/src/components/mindmap-studio.tsx:4003` (nút Chế độ dễ đọc), `/home/lmt/workplace/kwanmind-po2-cross/src/components/studio/OutlineView.tsx:233` (nhóm lọc/xuất mở mặc định trên 720px), `/home/lmt/workplace/kwanmind-po2-cross/src/components/mindmap-studio.tsx:4453` (thanh công cụ Dàn ý)

## Điểm kiểm mobile 390

Thư viện và Panel File bản đồ qua hàng Cloud hoạt động cùng cấu trúc như tablet, không thêm lối nhập nào; hàng Bản đồ trong Thư viện bấm mở bình thường. Ảnh: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/11-mobile-library.png`, `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/21-mobile-cloud-panel.png` (đường dẫn đầy đủ: `/home/lmt/workplace/kwanmind-po2-cross/docs/audits/po-2026-12-16/shots/21-mobile-cloud-panel.png`).

## Kết luận một dòng

Người chuyển đổi bị chặn ở cửa ngõ quen thuộc nhất: không có “Mở/Nhập file” trong Thư viện và ở Chế độ gọn mặc định cũng không có nút chuyển Bản đồ ↔ Dàn ý — hai thói quen tay đầu tiên khi mở một Bản đồ có sẵn đều không có chỗ bấm.
