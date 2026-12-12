# ADR 0109: Thang độ dày Meadow brush taper — chốt trong trần ~4px, chỉ cấp gốc→L1 (amend ADR 0108 §1/§4/§5)

Status: Accepted (PO/docs-only — phiên này chỉ chốt quyết định, không sửa product code, không làm lát D)

Amend: ADR 0108 §1 (hàng Meadow wind), §4 (công thức độ dày + câu chặn
"`wMax` không vượt độ dày viền node") và §5 lát D (điều kiện mở). Mọi phần
khác của ADR 0108 giữ nguyên: công thức `branchWidth` chung, jitter §3,
nhãn-trên-đường §2, thứ tự lát A–C, và nguyên tắc preset khoá cứng (ADR 0102).

Căn cứ đã kiểm chứng trên `origin/main` lúc viết (532b4bd):

- ADR 0108 §4 chốt `w = clamp(wMin, wBase + step*log2(1+n), wMax)`, `step`
  dùng chung (code: `BRANCH_WIDTH_STEP = 0.35`, `src/lib/branch-geometry.ts`);
  Meadow khoá `{wMin:2, wBase:2, wMax:3.4}` ở `src/lib/builtin-stylesheets.ts:111`.
  Vậy nét Meadow hiện tại nằm trong 2.0–3.4px, không có taper.
- Bản designer gợi ý filled path **12px ở gốc → 2px ở ngọn**. Số 12px phá
  trần §4 gấp ~3.5 lần và gấp 6 lần độ dày viền node 2px đang vẽ ở màn hình
  (`borderWidth: 2`, `src/components/mindmap-studio.tsx:4074-4076`) — lưu ý
  trung thực: chính `wMax` 3.4 hiện tại cũng đã vượt viền 2px đó, nên câu
  chặn của §4 là nguyên tắc định tính ("nét không to hơn hộp một cách vô
  lý"), không phải bất đẳng thức đang đúng tuyệt đối trong code.
- Khảo sát lát D (báo cáo ngoài repo, đối chiếu code A/B/C) kết luận taper
  khả thi cả 3 renderer, nhưng tự-giao polygon ở nhánh ngắn/cong gắt và
  parity PDF là rủi ro thật; đồng thời khuyến nghị dừng ở lát C cho tới khi
  sửa thang §4 — ADR này là quyết định sửa đó.

## 1. Quyết định: không có thang riêng 12px — taper nằm trong trần ~4px

- **Bác bỏ thang designer 12px→2px** cho Meadow. 12px ở gốc không được làm
  thang riêng vượt `wMax`: đó là độ dày một nét chính của cả nhánh, không
  phải điểm cục bộ, và sẽ (a) nuốt khoảng nhịp dọc/cột quanh gốc, (b) tràn đè
  nhãn kề — đúng điều kiện dừng §4 của ADR 0108, (c) tự-giao ở mọi nhánh
  ngắn trong layout radial/topdown.
- **Thay bằng tapered filled path có trần gốc 4.0px**, chỉ tại điểm gốc của
  nhánh cấp 1 (xem §2): đầu ngọn giữ nguyên `w` của công thức §4 hiện tại
  (2.0–3.4px tuỳ số con cháu hiển thị), đầu gốc = `w + 1.2px` nhưng **không
  vượt 4.0px**. Độ taper thấy được bằng mắt (gốc to hơn ngọn ~1.2px trên nét
  2–3.4px, tức tương phản 35–60% theo chiều dài nhánh) mà không cần thang
  ngoài nào. Trần 4.0px = `wMax` 3.4 + 0.6, chỉ đúng tại một điểm đầu nhánh
  và giảm tuyến tính về ngọn — không phải stroke 4px chạy suốt nhánh.
- `wMax` của mọi preset (kể cả Meadow cho nhánh không taper) **không đổi**:
  Meadow vẫn 3.4, Royal 2.1, Headquarters 2.4, Steamboat 3.4 như code hiện
  tại. ADR này chỉ cho phép điểm gốc taper của Meadow vượt `wMax` tối đa
  0.6px trong trần 4.0px tuyệt đối; không preset nào khác được ngoại lệ này.
- Nếu ảnh audit lát D cho thấy 4.0px vẫn tràn đè chữ nhãn kề ở gốc: giảm
  trần xuống (không tăng) bằng PR kèm ảnh, không sửa layout — đúng quy tắc
  §4 sẵn có.

## 2. Quyết định: taper chỉ ở cấp gốc→L1, công thức theo descendantCount

- **Chỉ nhánh cha là gốc, con ở độ sâu 1 (depth = 1, tính bằng `treeDepths`
  sẵn có trong `branch-geometry.ts`) mới taper.** Mọi cấp sâu hơn giữ stroke
  thường với độ dày `branchWidth` §4 như hiện tại. Lý do: (a) hình designer
  chỉ vẽ nhánh to-dần rõ ở các tay chính từ gốc; (b) từ depth ≥2 Meadow đã có
  nhãn-trên-đường (`labelMinDepth: 2`) — filled path ở đó chồng lên shelf/chữ
  và là nơi mật độ lá cao nhất; (c) nhánh sâu ngắn, polygon dễ tự giao nhất.
- Công thức chốt (implementer không invent thêm):

  ```
  wTip  = branchWidth(style, n)                 // §4 hiện tại, n = số con cháu hiển thị
  wRoot = min(4.0, wTip + 1.2)                  // chỉ khi depth(con) == 1 và đủ điều kiện §3
  w(t)  = wRoot + (wTip - wRoot) * t            // t: 0 ở gốc → 1 ở ngọn, tuyến tính theo tham số cubic
  ```

  `w(t)` đơn điệu giảm theo cấu tạo; không dùng smoothstep/easing tự chế ở
  lát đầu — tuyến tính theo `t` là thứ test khoá được và khớp cách lấy mẫu
  `cubicPoint` sẵn có.
- Điều kiện fallback về stroke thường (khi một trong các điều kiện sau đúng,
  nhánh đó vẽ như hôm nay, không taper): độ dài đường cubic ước lượng
  < 40px (polygon dễ tự giao, taper không đọc được bằng mắt); nhánh bị giao
  nhau của polygon mẫu hoá (kiểm ở mức điểm mẫu, xem §3); depth ≠ 1. Số
  40px là hằng geometry khoá bằng test như `BRANCH_WIDTH_STEP`, không phải
  token người dùng.

## 3. Quyết định: parity PNG/PDF/screen bằng một hàm thuần filled path

- Một hàm thuần mới trong module geometry dùng chung (đề xuất tên
  `taperOutline(g, wRoot, wTip)`): lấy mẫu cubic tại số điểm cố định (cùng cỡ
  mẫu PDF đang dùng, 24 điểm), offset hai phía theo pháp tuyến tại mỗi điểm
  với `±w(t)/2`, nối thành một path SVG khép kín duy nhất. Trả cả outline
  points lẫn chuỗi `d` để ba renderer không tự suy diễn.
- Ba renderer vẽ **cùng một filled path**: màn hình `<path fill=line
  stroke="none" opacity=.7>` thay `<path class="km-line">` cho nhánh đủ điều
  kiện; PNG dùng cùng `d` trong `buildMapSvg`; PDF dùng
  `page.drawSvgPath(d, {color, opacity})` — API đã có sẵn và đang dùng trong
  `export-pdf.ts` (hull, node, sao HQ) — **không** dùng polyline mẫu hoá của
  stroke cho nhánh taper, và không thêm thư viện.
- Điều kiện đúng bắt buộc của lát D phần này (thiếu một cái thì giữ fallback
  độ dày theo cấp như ADR 0108 §5, không ship nửa vời): (1) test đơn vị —
  điểm đầu/cuối outline trùng hai mép neo p0/p3 theo pháp tuyến, `w(t)` đơn
  điệu, polygon cùng một input cho ra cùng output; (2) test tự-giao — outline
  của bộ ca cong gắt (radial ngắn, topdown ngắn) hoặc rơi về stroke qua đúng
  đường fallback §2, có test riêng cho đường rơi đó; (3) ảnh parity — cùng
  một Bản đồ demo, chụp màn hình + PNG + PDF ở cả 4 mode
  (auto/topdown/radial/balanced), nhánh taper giống nhau từng nét, layout
  không đổi một pixel; (4) ảnh audit mật độ lá cao + mobile/desktop như quy
  ước ADR 0104 §4, kiểm gốc 4px không đè nhãn kề.

## 4. Quyết định: Royal curl/diamond để lại — điều kiện mở lại

- Chưa làm Royal scroll curl **và** chưa tách diamond ra làm riêng trong đợt
  taper này. Diamond về kỹ thuật rẻ (ornament tại t≈0.5 như bead/star đã có),
  nhưng gộp mở một nửa sẽ tạo tiền lệ trang trí Royal không có bằng chứng;
  ADR 0108 §1 đã xếp Royal là rủi ro rối/đụng nhãn cao nhất trong 6 họ.
- Điều kiện mở lại (đủ cả ba, bằng ảnh chứ không bằng cảm giác): (1) lát D
  phần Meadow taper đã merge xanh kèm ảnh audit đạt theo §3; (2) có ảnh audit
  Royal ở mật độ lá cao (mobile + desktop) cho thấy còn khoảng trống dọc nét
  mà curl/diamond không đè chữ — chụp trên prototype thử trước khi code thật;
  (3) PO duyệt ảnh prototype đó. Thiếu bất kỳ điều kiện nào: Royal giữ nét
  mảnh 1.2px hiện tại, ghi "để lại" như §1 của ADR 0108, không invent.
- Thứ tự khi mở lại vẫn như ADR 0108 §5: Steamboat wobble (stroke thường,
  rẻ) trước Royal curl nếu cả hai cùng mở.

## Hệ quả

- Sửa đúng 3 chỗ trong ADR 0108: hàng Meadow ở §1 (bỏ "12px" khỏi gợi ý,
  thay bằng trần §1 của ADR này), câu chặn `wMax` ở §4 (thêm ngoại lệ điểm
  gốc taper tối đa 4.0px cho Meadow depth 1), và lát D ở §5 (Meadow taper mở
  được khi đủ điều kiện §3 của ADR này; Royal theo §4). Không đổi công thức
  `branchWidth`, không field mới trong File bản đồ, không nút chỉnh lẻ nào.
- Chi phí còn lại của lát D là đúng như khảo sát đã nêu: hàm outline thuần +
  test tự-giao/parity + ảnh audit 4 mode — không còn chi phí tranh luận thang
  độ dày. Nếu ảnh audit bác trần 4.0px, hạ trần là thay đổi một hằng trong
  geometry, không phải viết lại ADR.
