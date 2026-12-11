# Demo giả ADR 0104 — KHÔNG PHẢI ảnh chụp app thật

Các PNG trong thư mục này là **mockup HTML/CSS do agent vẽ** (file `index.html`), chụp bằng Playwright headless. Chúng minh hoạ đề xuất của ADR 0104 (điểm neo gốc/lựa chọn/đường dẫn, minimap luôn hiện trên mobile, floatbar neo theo node không che node đã chọn và không vỡ chữ, dock một hàng) và một ảnh so sánh trước/sau. Trên từng ảnh có watermark/n nhãn "DEMO — KHÔNG PHẢI ẢNH THẬT". Không có ảnh nào là screenshot của app thật.

## File

- `index.html` — trang demo tự chứa CSS; tham chiếu token màu của app qua `../../src/app/tokens.css` (không sửa file đó hay `globals.css`). Vài giá trị `--demo-*` trong file này là demo-only, không đưa vào product CSS.
- `01-mobile-clean.png` — mobile 390×844, trạng thái thường (gốc nổi bật, minimap, dock một hàng).
- `02-mobile-selected.png` — mobile 390×844, chọn một Chủ đề: breadcrumb đường dẫn, node chọn có vòng+bóng, floatbar neo dưới node đã chọn không che tâm node, nhãn đủ chữ không vỡ dọc.
- `03-desktop.png` — desktop 1440×900.
- `04-before-after.png` — so sánh: trái = mô phỏng hiện trạng theo ảnh nguồn (node phẳng, floatbar che + vỡ chữ, dock hai hàng, không minimap/breadcrumb); phải = đề xuất ADR 0104.

## Tạo lại ảnh

```bash
python3 - <<'PY'
from playwright.sync_api import sync_playwright
import pathlib
root = pathlib.Path('.').resolve()
url = (root / 'docs/adr-0104-demo/index.html').as_uri()
shots = [('clean',390,844,'01-mobile-clean.png'), ('selected',390,844,'02-mobile-selected.png'),
         ('desktop',1440,900,'03-desktop.png'), ('before-after',1100,920,'04-before-after.png')]
with sync_playwright() as p:
    b = p.chromium.launch()  # nếu thiếu browser: playwright install chromium
    for st,w,h,name in shots:
        pg = b.new_page(viewport={'width':w,'height':h})
        pg.goto(f'{url}?state={st}'); pg.wait_for_timeout(500)
        pg.screenshot(path=f'docs/adr-0104-demo/{name}'); pg.close()
    b.close()
PY
```

Mở xem trực tiếp: mở `index.html?state=clean|selected|desktop|before-after` bằng trình duyệt.
