# ADR 0128 — Steamboat ink spec-exact (Style 6, bộ cuối đợt 6 stylesheet)

Date: 2026-12-13. Builds on PR-0 schema (ADR 0118) and Meadow/Toy/Lantern/Royal/HQ pattern (0122/0124/0125/0126/0127). Scope: `steamboat-ink` only. PR #515 (parallel session, mindmap-studio) not merged at branch cut; conflicts left to merge step.

## Decision (PO-confirmed, đợt này)

- **Tilt bằng HÌNH HỌC cho cả 3 renderer** (PO-S3 + quyết định người dùng đợt này): quay **cả khung node** (rect + bóng + icon/checkbox + mọi dòng chữ) quanh tâm node ở screen/PNG/PDF. Layout rect bất biến — hitbox/drag/connector anchors giữ nguyên rect chưa quay, chỉ vẽ quay. PDF bỏ `rotate` từng dòng (gây xoè đa dòng), thay bằng quay điểm gốc từng dòng quanh tâm node + cùng góc (khối chữ nguyên vẹn, song song).
- Hex spec là chuẩn; cặp fail R7 sửa nhỏ nhất + ghi ở bảng dưới.

## Paint

- Canvas `#F4EFE1`. Root rect r3 fill `#111111`, text `#F4EFE1`, border 2.5px `#111111`, hard shadow `3px 3px 0 #111111`, tilt **−1°**.
- Palette fill/text cấp 1 (spec nguyên xi, bỏ tối-hoá cũ `#ac1e18/#6f5402` + text trắng trên vàng): `#D7261E/#FFFFFF`, `#F2B705/#111111`, `#2A4B7C/#FFFFFF`, `#6E5F4A/#FFFFFF`. Border mọi node hộp = `#111111` (2.5px d1/root, 2px d2) qua `fixedLine` — fill vàng không bao giờ làm viền.
- **D1:** rect r3 fill đặc palette, border 2.5px `#111111`, shadow `3px 3px 0 #111111`, tilt vòng **[−1.5, +1.2, −1]°** seed theo node id (không bao giờ ~0).
- **D2:** tương tự nhưng border 2px, shadow `2px 2px 0 #111111` — **cùng cỡ D1** (không có scale 90% trong hệ thống; sizing không đụng).
- **Leaf:** không hộp (label-on-line như cũ), text `#111111` trên canvas, underline **2px `#111111`** dài text+8px (`shelfByDepth` pad 16 trong rect), ngang tuyệt đối. Không tilt.
- **Branch mực `#111111`:** primary (d1) 2.5px, secondary (d2) 2.2px, tertiary (d3+) 2px theo cấp edge (`edgeWidthByDepth`, hết width theo descendant).
- **Wobble (C11 sửa đúng nhịp):** quadratic segments mỗi **~14px** dọc cubic, control offset vuông góc **±1.5px xen kẽ**, dấu khởi đầu seed theo node id; endpoints cố định.
- **Subtitle:** nền sáng (leaf trên giấy) `#4A4A4A`; trên fill đặc = màu title **@90%** hợp thành trên fill (`subTitle90` → `subOnFillColor`, dùng chung screen/PNG/PDF qua `nodePaint`/inline screen).
- **Selection:** double ring — vòng trong 2px trắng, vòng ngoài 2px `#111111` (`selectionColor #FFFFFF` + `selectionRing{width:2, doubleRing, outerColor}`; screen dùng outerColor thay nodeBg cũ).

## Tilt hình học — cơ chế 3 renderer

- Nguồn góc duy nhất: `labelTiltFor` (`branch-geometry.ts`) — root −1° khi `geometricTilt`; d1/d2 vòng [−1.5, +1.2, −1] seed `preset:id:tilt`; d3+/leaf = 0; node done/image/attachment giữ guard cũ (không tilt, trừ root). Tập cũ 5 giá trị cho `level1Tilt`-only được giữ làm nhánh legacy.
- **Screen:** `transform: rotate(deg)` + `transform-origin: center` trên chính node div (bỏ rotate trên `.tx`); đang edit thì không quay (giữ nguyên hành vi cũ).
- **PNG:** toàn bộ SVG của node bọc `<g transform="rotate(deg cx cy)">`; bỏ `transform` riêng trên `<text>` dòng chính; dòng phụ nay cũng quay theo khối.
- **PDF:** `rotatePathPdfCoords` quay mọi cặp toạ độ path (rect/bóng/checkbox/icon) quanh tâm ở hệ PDF (góc phủ định); điểm gốc từng dòng chữ (chính + phụ + glyph expander) quay quanh tâm + `rotate: degrees(-tilt)` đồng nhất → không xoè; progress bar vẽ path đã quay. Image nodes bị guard loại khỏi tilt nên không cần quay ảnh — nếu sau này bỏ guard thì ảnh là phần phải quay thêm.

## R7 contrast (đo bằng công thức WCAG trong repo, `contrastRatio`)

| Cặp | Số đo | Kết luận |
|---|---|---|
| Text trắng/#D7261E | 5.02 | PASS ≥4.5 |
| Text #111/#F2B705 | 10.39 | PASS |
| Text trắng/#2A4B7C | 8.76 | PASS |
| Text trắng/#6E5F4A | 6.18 | PASS |
| Sub title@90% trên đỏ (hợp `#FBE9E8`/#D7261E) | **4.28 FAIL** | **Sửa nhỏ nhất: title@100% trên fill đỏ** (=5.02) — `subOnFillColor` tự rơi xuống 100% khi composite <4.5; các fill khác @90% pass (vàng 8.71, xanh 7.47, nâu 5.38) nên giữ @90% |
| Root text #F4EFE1/#111 | 16.44 | PASS |
| Sub leaf #4A4A4A/giấy | 7.71 | PASS |
| Border/vòng ngoài selection #111/giấy | 16.44 | PASS ≥3 |
| Vòng trong selection trắng/giấy | 1.15 | **không đạt 3:1 so với giấy** — chấp nhận có ghi: vòng trắng nằm giữa border đen của node và vòng ngoài đen 16.44:1, đọc được nhờ kẹp đen hai phía chứ không phải nhờ tương phản với giấy. Đây là đúng spec double-ring; không sửa hex. |
| Fill vàng #F2B705/giấy | 1.58 | Không phải cặp R7: cạnh đọc được nhờ border #111 2.5px bao ngoài (16.44); fill vàng không bao giờ vẽ làm viền/shelf/line (shelf+line+border đều mực #111). Gate `styleSheetPassesContrast` cho nhánh solid-specExact nay kiểm text-trên-fill ≥4.5 thay vì fill-vs-canvas ≥3 (ghi trong code). |

## FALLBACK declarations

- MATCH: palette/border/shadow/radii theo depth, wobble ~14px ±1.5, tilt hình học cả khung, sub theo nền, double-ring selection — screen, PNG, PDF cùng nguồn `labelTiltFor`/`connectorGeometry`/`nodePaint`.
- FALLBACK: (a) node done/image/attachment (d1/d2) không tilt ở cả 3 renderer (guard cũ giữ nguyên có chủ đích — khung chứa widget tương tác/ảnh); (b) đang edit trên screen bỏ tilt để field thẳng (export không có khái niệm edit); (c) selection chỉ có trên screen (export không vẽ selection) như các preset spec-exact trước; (d) PDF: ảnh trong node không quay được bằng translate-path hiện có nên nằm trong (a) — node có ảnh không tilt. Không có fallback "chỉ nghiêng chữ" ở renderer nào trong đợt này.

## Gates

Báo thật trong PR body (kể cả fail tiền lệ nếu gặp, phân biệt bằng main sạch).
