# Kế hoạch tiềm năng Chrome Extension cho Kwanmind (PLAN ONLY)

> Phạm vi: chỉ nghiên cứu/kế hoạch — không code, không ADR, không thay đổi hành vi app.
> Nguồn chính: tài liệu Chrome Extensions chính thức (Manifest V3) và source của repo này.
> Ngày điều tra: trên `origin/main` tại thời điểm branch `research/chrome-extension-plan` được tạo.

## Tóm tắt khuyến nghị

Extension **đáng làm ở mức MVP hẹp**: một extension Manifest V3 nhỏ, quyền tối thiểu (`activeTab` + `scripting` + `sidePanel` + `storage`, `host_permissions` dạng optional), làm đúng một việc — trích văn bản trang/selection đang xem, dựng sẵn một `MindmapFile`/OPML hoặc `#map=` share-link, rồi đưa người dùng về Kwanmind bằng **nhận thức trước-rồi-lưu** mà app đã có (ADR 0037, ADR 0067). Extension không nên là bản sao thứ hai của studio, không giữ kho bản đồ riêng lâu dài, và không cần server mới ở MVP.

Ba phát hiện quan trọng nhất:

1. **Kênh nhập đã có sẵn và an toàn** — File JSON (`MindmapFile`, ADR 0003), OPML (ADR 0029) và `#map=` (ADR 0037) đều import qua đường "xem trước rồi Lưu vào Thư viện"; extension chỉ cần sản xuất đúng các định dạng đó, không phát minh định dạng mới.
2. **Giới hạn cứng của `#map=` là 8.000 ký tự** (`SHARE_MAX_CHARS`, `src/lib/share-link.ts:10`) — trang web dài sẽ vượt ngưỡng này; MVP phải có đường file (JSON/OPML download hoặc mở tab Kwanmind kèm dữ liệu tạm), không ép mọi capture vào URL.
3. **Mô hình MV3 service worker ephemeral** (Chrome tự terminate sau ~30 giây idle — https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle) buộc extension giữ state trong `chrome.storage`/IndexedDB, không giữ trong biến toàn cục; điều này khớp với triết lý local-first hiện tại nhưng khác kho lưu của web app (localStorage/IndexedDB riêng origin), nên đồng bộ hai chiều cần một giao thức chuyển giao tường minh.

---

## 1. Capability map — extension làm được gì, dựa trên interface có sẵn nào

### 1.1 Các kênh nhập hiện có của Kwanmind (extension tái sử dụng, không sửa)

| Kênh | Định dạng / điểm vào | Giới hạn đã biết | Nguồn trong repo |
|---|---|---|---|
| File bản đồ JSON | `MindmapFile { title, source, langs, root }`, topic `{ t, d?, l?, c?, i?, u?, s? }`; validate toàn cây một lần bằng `parseMindmapDetailed` | Không có version field trong File (ADR 0003); cross-link/checkbox/position không thuộc File v1 | `docs/adr/0003-lesson-mindmap-json-format.md`; `src/lib/mindmap.ts:78` (`MindmapFile`), `:1829` (`parseMindmapDetailed`) |
| Share link `#map=` | `#map=<base64url(deflate(JSON))>`, payload text-only (title/langs/nodes/links), không progress/voice/app-keys | Cap `SHARE_MAX_CHARS = 8000` (`src/lib/share-link.ts:10`); vượt cap phải gợi ý export file (`src/lib/share-link.ts:112`); không expiry/revocation (ADR 0037) | `src/lib/share-link.ts:1-11,30-45,116-128`; `docs/adr/0037-readonly-map-share-link-in-url-fragment.md` |
| OPML | `buildOpml`/`parseOpml`, export/import trong Cloud/IO panel | Lossy: chỉ giữ phân cấp + text + Định nghĩa; mất checkbox/icon/link chéo/image/attachment; cap 2 MB / 5.000 outline / sâu 32 / text 10.000 ký tự | `src/lib/opml.ts:1-16`; `src/components/mindmap-studio.tsx:3254-3309` |
| External-AI prompt/skill | SKILL.md + prompt VI/EN ở `public/prompts/`; dán JSON trả về → xem trước → Lưu vào Thư viện | Prompt tự ràng ≤60 nút, sâu ≤3 mức (ADR 0067); model yếu vẫn xuất JSON hỏng — app báo lỗi theo vị trí parser | `docs/adr/0067-external-ai-prompt-and-skill-import.md`; `src/components/studio/JsonPanel.tsx:347-407`; `src/components/mindmap-studio.tsx:1628` (`saveExternalAi`) |
| External URL trên node | `normalizeExternalUrl` dùng cho `Topic.url` (cả File import lẫn share-link) | Chỉ URL ngoài hợp lệ (<https://>); hành vi sanitize nằm ở app, extension không tự chế | `src/lib/mindmap.ts:1164,1921`; `src/lib/share-link.ts:67` |

Điểm mấu chốt (ADR 0067, quyết định 1): **AI ngoài không được hứa "dán link là import 1-click"** vì `#map=` cần deflate+base64url và cap 8.000 ký tự. Với extension thì khác — extension chạy code thật, deflate được bằng `CompressionStream` (cùng API share-link đang dùng, `src/lib/share-link.ts:98-105`) — nhưng cap 8.000 vẫn là giới hạn vật lý của URL, không phải của khả năng mã hoá.

### 1.2 Năng lực MV3 liên quan (nguồn chính thức Chrome)

- **Manifest V3 là định dạng duy nhất được hỗ trợ** — `"manifest_version": 3`, kèm `name`/`version` bắt buộc, `description`/`icons` bắt buộc cho Web Store (https://developer.chrome.com/docs/extensions/reference/manifest).
- **Background là service worker** (`"background": { "service_worker": ... }`), xử lý event; Chrome terminate worker sau 30 giây không có hoạt động, request quá 5 phút, hoặc `fetch()` quá 30 giây — phải thiết kế chịu được termination bất ngờ, persist bằng `chrome.storage`/IndexedDB thay vì biến toàn cục (https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle).
- **Content scripts** chạy trong isolated world, đọc DOM trang và gửi message về extension; chỉ truy cập trực tiếp được một tập API hẹp (`storage`, `runtime`, `i18n`, `dom`…), các quyền khác phải qua message tới service worker (https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts). Tiêm bằng 3 cách: khai báo tĩnh trong manifest (match patterns), đăng ký động, hoặc tiêm chương trình bằng `scripting.executeScript` — cách sau cần host permission hoặc `activeTab` tạm thời.
- **Side Panel API** (Chrome 114+): `"side_panel": { "default_path": ... }` + quyền `sidePanel`; panel sống cùng trang, có thể đặt theo tab/site bằng `setOptions`, mở bằng `setPanelBehavior({ openPanelOnActionClick: true })` hoặc `sidePanel.open()` chỉ trong phản hồi tương tác người dùng (https://developer.chrome.com/docs/extensions/reference/api/sidePanel).
- **Commands API**: khoá tắt tuỳ người dùng đặt trong `chrome://extensions` qua khoá `"commands"` trong manifest (liệt kê ở https://developer.chrome.com/docs/extensions/reference/manifest).
- **Storage API**: `chrome.storage.local/session/sync/managed` lưu JSON theo key, không bị xoá khi clear web cache; service worker không có Web Storage API nên đây là đường persist chuẩn (giới thiệu trong trang lifecycle ở trên).
- **Downloads / tabs APIs**: có trong mục lục manifest/API tham chiếu (https://developer.chrome.com/docs/extensions/reference/manifest) — dùng để tải file JSON/OPML xuống máy hoặc mở tab Kwanmind mới.

### 1.3 Capability cụ thể cho Kwanmind

#### A. Capture trang/PDF → một node nguồn (MVP cốt lõi)

- **Trang web**: content script (tiêm theo yêu cầu bằng `activeTab`+`scripting`, không khai báo tĩnh chạy mọi trang) trích: tiêu đề trang (root title), URL (node `u` qua `normalizeExternalUrl` phía app), các heading H1–H3 thành cấu trúc cây, đoạn văn chính thành `d` (Định nghĩa) hoặc node con. Đây là dạng map "outline của trang"?
- **PDF**: Chrome hiển thị PDF bằng PDF viewer tích hợp — content script **không** đọc được DOM đó một cách tin cậy. Đường khả thi: (i) tải bytes PDF qua service worker `fetch` (cần host permission cho origin đó) rồi parse text phía extension bằng bộ parse thuần JS đóng gói trong extension (không tải code từ xa — xem §3), hoặc (ii) MVP chỉ hỗ trợ PDF qua file/local: người dùng chọn file PDF từ máy, extension đọc text rồi dựng map. Chi tiết ở §5, quyết định mở Q2/Q3.

#### B. Clip selection → node / topic mới

- Lấy `window.getSelection()` trong content script (isolated world vẫn đọc được DOM/selection của trang — https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts), gửi text + URL trang + tiêu đề về side panel.
- Từ side panel, người dùng chọn: tạo map mới chứa node đó (root = tiêu đề trang, node con = selection, `u` = URL) hoặc chèn vào map hiện có — đường "chèn vào map hiện có" phụ thuộc quyết định kiến trúc ở §2 (xem phương án A/B).

#### C. One-click import vào Kwanmind (đường chuyển giao)

Ba mức giảm dần theo độ dài nội dung:

1. **Nhỏ (≤ ~8.000 ký tự đã encode)**: extension tự encode bằng đúng thuật toán của `src/lib/share-link.ts` (`CompressionStream("deflate")` → base64url, `src/lib/share-link.ts:98-114`) rồi mở tab `https://<domain-kwanmind>/#map=...`. App nhận ở read-only view, người dùng bấm "Lưu bản vào Thư viện" — đúng mô hình ADR 0037 (mở link **không** tự ghi Thư viện). Ưu điểm: không cần sửa app, không cần server, không cần quyền truy cập kho của app.
2. **Vừa/lớn**: extension tải xuống file `.json` (MindmapFile — qua `chrome.downloads`) hoặc `.opml`, người dùng kéo/chọn file vào panel File/OPML có sẵn của app. Đường này đã chạy, validation nằm ở `parseMindmapDetailed`/OPML parser.
3. **Liền mạch hơn (v2)**: mở tab Kwanmind kèm một "hộp thư tạm" — extension gửi `runtime.sendMessage` tới một phần app đã được `externally_connectable` cho phép, hoặc ghi vào một store trung gian mà app đọc khi mở. Cả hai đều cần sửa app + quyết định bảo mật riêng (xem §2 phương án B/C, §5 Q1). **Không thuộc MVP.**

#### D. "Save page as source node" trong map đang mở

Chỉ khả thi thật sự với phương án C (extension nói chuyện trực tiếp với trang/app đang mở). Với phương án A (chỉ xuất file/link), "source node" được hiện thực hoá gián tiếp: node gốc mang `u` = URL trang nguồn, người dùng mở file/link import vào là có cây nối tới nguồn. Tránh hứa quá mức trong store listing.

### 1.4 Việc extension KHÔNG nên hứa ở MVP

- Đồng bộ hai chiều theo thời gian thực với Thư viện của người dùng (kho web app thuộc origin của Kwanmind; extension không đọc được localStorage của origin đó — mỗi origin/extension là một store riêng).
- Tự động lưu vào Thư viện không qua bước xem trước (trái precedent ADR 0037 + ADR 0067 quyết định 3).
- Đọc mọi trang kể cả trang bị đăng nhập/Chrome Web Store/`chrome://` — content script bị giới hạn theo match pattern và trang đặc biệt của Chrome (https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts).
- Gọi AI từ trong extension ở MVP (tốn key, phát sinh vấn đề gửi nội dung trang ra ngoài trái tinh thần privacy của ADR 0067 quyết định 6 — app không gửi gì đi). MVP để người dùng tự dán vào AI ngoài theo luồng prompt hiện có nếu muốn.

---

## 2. Kiến trúc: các phương án so với triển khai static hiện tại

### Bối cảnh hiện tại (đã kiểm chứng trong repo)

- App là Next.js thuần client-side: mặc định build standalone cho Vercel, và bản mirror GitHub Pages là static export (`output: 'export'`, `basePath: '/kwanmind'`) khi `GITHUB_PAGES=true` — "app needs no server at runtime — it is client-rendered with localStorage, a service worker and public assets" (`docs/adr/0019-github-pages-static-mirror.md`; `next.config.ts`).
- Dữ liệu người dùng nằm trong browser của chính origin app bằng localStorage + IndexedDB (ví dụ `src/lib/cloud-link.ts:63-67`, `src/lib/node-image.ts:18`). Extension chạy origin khác (`chrome-extension://<id>`) nên **về mặt kỹ thuật không chạm được** dữ liệu đó.
- Repo không có thư mục extension; thêm extension là một artifact đóng gói riêng (zip + manifest), publish qua Chrome Web Store, độc lập với Vercel/Pages deploy.

### Phương án A — "Cầu xuất file/link" (khuyến nghị MVP)

Extension: MV3, side panel UI tối giản (chọn kiểu capture, xem trước cây sẽ tạo), service worker điều phối, content script tiêm theo yêu cầu. Xuất ra: `#map=` link (nhỏ), file JSON/OPML (lớn), hoặc file `.md`/text thuần để dán vào AI ngoài. Không sửa app/không server.

- Ưu: độ rủi ro thấp nhất; tương thích 100% với ADR 0003/0029/0037/0067; không xin quyền host rộng; review store dễ giải trình (extension không thu thập dữ liệu về máy chủ nào).
- Nhược: thêm một bước tay (bấm Lưu vào Thư viện / chọn file); không "chèn vào map đang mở" thật.

### Phương án B — "Trang Kwanmind nhúng bridge"

Thêm vào web app một cầu nối nhỏ: trang app khai báo sẵn để extension được phép gửi message (`externally_connectable` phía extension + listener `runtime.onMessageExternal` phía app), rồi dùng lại đúng parser/preview hiện có. Cần sửa app (một điểm nhận message có kiểm tra origin/extension-id chặt chẽ, vẫn qua xem trước).

- Ưu: trải nghiệm 1-click thật (capture xong mở app là thấy preview); tái sử dụng validation sẵn có.
- Nhược: bề mặt tấn công mới phải review (bất kỳ trang/extension được phép nào cũng cố gửi payload — app phải validate như import file, giới hạn kích thước như OPML parser); hai phía phải version hoá giao thức message; sửa app trái tinh thần "chỉ research" của đợt này — để phase sau.

### Phương án C — "Extension chứa mini-studio"

Extension tự chứa một editor thu gọn trong side panel, lưu map trong `chrome.storage.local`/IndexedDB của extension, đồng bộ lên bằng file xuất về app khi cần.

- Nhược (chặn): nhân đôi UI/logic của studio trong một codebase thứ hai; chi phí bảo trì cao; lệch tinh thần local-first một-nguồn-sự-thật của app. Chỉ nên cân nhắc nếu sau này có nhu cầu offline-capture queue lớn (ghi chú ở v2, §4).

### Kết luận kiến trúc

MVP = **Phương án A**. Phương án B là nâng cấp tự nhiên khi MVP có người dùng thật và đã chốt giao thức message (câu hỏi mở Q1, §5). Cắt C khỏi lộ trình trừ khi có bằng chứng nhu cầu queue offline.

Manifest phác thảo cho MVP (tham chiếu các khoá trong https://developer.chrome.com/docs/extensions/reference/manifest):

```jsonc
{
  "manifest_version": 3,
  "name": "Kwanmind – Clip to mind map",
  "version": "0.1.0",
  "description": "Clip a web page or selection into a Kwanmind mind map file or share link.",
  "icons": { "48": "icons/icon48.png", "128": "icons/icon128.png" },
  "permissions": ["activeTab", "scripting", "sidePanel", "storage", "contextMenus", "downloads"],
  "optional_host_permissions": ["http://*/*", "https://*/*"],
  "optional_permissions": ["tabs"],
  "background": { "service_worker": "service-worker.js" },
  "action": { "default_title": "Kwanmind clip" },
  "side_panel": { "default_path": "sidepanel.html" },
  "commands": {
    "clip-selection": { "suggested_key": { "default": "Alt+Shift+K" }, "description": "Clip selection to Kwanmind" }
  }
}
```

Nguyên tắc quyền: mặc định chỉ `activeTab` (quyền tạm thời cho tab đang xem khi người dùng bấm extension — https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts, mục programmatic injection), host permissions rộng để dạng **optional** và xin tại thời điểm dùng (https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions — "Consider using optional permissions wherever the functionality permits"). Không khai báo content script tĩnh chạy trên mọi trang ở MVP.

---

## 3. Ràng buộc MV3, permissions/privacy, rủi ro Web Store review

### 3.1 Ràng buộc kỹ thuật

- **Service worker ephemeral**: terminate sau 30 giây idle / 5 phút một request / 30 giây chờ `fetch` — trạng thái đang làm phải nằm trong `chrome.storage` hoặc IndexedDB, biến toàn cục sẽ mất (https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle). Capture trang lớn phải chia bước (extract → lưu tạm storage → encode) và chịu được worker chết giữa chừng.
- **Không remotely-hosted code** và CSP chặt: content script chỉ chạy code đóng gói; không `eval` trên nội dung trang; trang đích là dữ liệu không tin cậy — parse bằng `JSON.parse`/DOM API an toàn, không chèn HTML thô của trang vào UI extension (https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts, mục Content Security Policy và Stay secure).
- **Isolated world**: content script không thấy biến JS của trang và ngược lại; giao tiếp qua message/DOM dùng chung phải tự lọc (nguồn trang là không tin cậy) (https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts).
- **Trang đặc biệt**: không tiêm được vào `chrome://`, Chrome Web Store, và một số trang hệ thống; PDF viewer của Chrome cũng không phải DOM web thông thường — capture PDF cần đường riêng (§1.3A, Q2).
- **Side panel**: cần Chrome 114+; panel là trang của extension nên truy cập đủ Chrome APIs, và phải mở từ tương tác người dùng (`setPanelBehavior`/`open()` sau user gesture) (https://developer.chrome.com/docs/extensions/reference/api/sidePanel).
- **Kho lưu giới hạn**: `chrome.storage.local` tính bằng MB theo quota từng vùng (chi tiết quota nằm ở Storage API reference; MVP nên giữ "hộp thư tạm" nhỏ và dọn sau khi xuất, không biến extension thành kho ảnh/tài liệu lâu dài).

### 3.2 Permissions & privacy (điểm review trực tiếp nhìn vào)

- Mỗi permission đều sinh cảnh báo khi cài nếu nhạy cảm; càng ít cảnh báo càng dễ được tin — tài liệu chính thức khuyến khích optional permissions và giải thích rõ từng quyền (https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions, mục Permissions with warnings).
- Đề xuất quyền tối thiểu cho MVP và lý do công khai từng quyền trong listing:
  - `activeTab` + `scripting`: trích nội dung **tab đang xem khi người dùng chủ động bấm**, không chạy nền trên mọi trang.
  - `sidePanel`: UI cạnh trang.
  - `storage`: giữ capture đang làm cho tới khi xuất xong.
  - `contextMenus`: mục "Clip to Kwanmind" khi bôi đen (nằm trong vòng đời service worker, tạo ở `runtime.onInstalled` — mẫu chính thức ở https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle).
  - `downloads`: chỉ khi xuất file JSON/OPML.
  - `optional_host_permissions` (`http://*/*`, `https://*/*`): chỉ xin khi user bấm capture trên trang hiện tại; từ chối thì tính năng tắt, không suy giảm phần còn lại.
- Dữ liệu: MVP **không gửi nội dung trang đi bất cứ đâu** — xử lý cục bộ, xuất file/link do user tự thao tác. Khai báo này phải khớp hành vi thật (kiểm chứng bằng cách không có endpoint nào trong code) vì nó là điểm mạnh privacy nhất quán với ADR 0067 ("app không gửi gì đi" — `docs/adr/0067-external-ai-prompt-and-skill-import.md`, quyết định 6) và với ADR 0037 (payload share-link không chứa app keys/cloud links — `src/lib/share-link.ts:1-4`).
- Bất kỳ tính năng AI-trong-extension nào về sau đều đảo ngược tuyên bố trên, buộc khai báo thu thập dữ liệu riêng trong Web Store và quyết định sản phẩm riêng (Q4).

### 3.3 Rủi ro review (Web Store)

- **Quyền host rộng ở install-time** là nguyên nhân bị hỏi nhiều nhất: giảm bằng optional host permissions + `activeTab` (chính sách quyền của Chrome khuyến khích mô hình này — https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions).
- **Mục đích sử dụng phải khớp tính năng**: listing phải nói rõ "trích văn bản trang người dùng chủ động clip → file/link Kwanmind", kèm ảnh chụp màn hình các luồng thật; tránh chữ "đồng bộ tự động với Kwanmind" khi MVP không làm việc đó.
- **Remote code / obfuscation**: mọi JS phải đóng gói trong zip; thư viện parse PDF (nếu có) phải bundle tĩnh, không tải script từ CDN lúc runtime.
- **Nhãn hiệu tương tự**: tên extension chứa "Kwanmind" — cần quyền dùng thương hiệu của chính dự án (nội bộ thì tự quyết; nêu ở Q5).
- **Thời gian review** cho quyền nhạy cảm/thay đổi quyền sau khi đã publish: thay đổi quyền ở bản cập nhật sinh cảnh báo mới cho user hiện hữu — giữ bề mặt quyền ổn định từ MVP.

---

## 4. Lộ trình xây dựng MVP → v2 (effort/risk)

Effort ước lượng theo người-ngày một lập trình viên quen MV3; rủi ro gồm cả kỹ thuật lẫn review/phê duyệt.

| Phase | Nội dung | Xong khi | Effort | Rủi ro / ghi chú |
|---|---|---|---|---|
| **0 — Spike trích xuất (1–2 ngày)** | Prototype content-script trích heading/đoạn chính từ 3 mẫu trang thật (bài báo tĩnh, docs dài, trang JS-heavy); đo độ dài text và tỉ lệ encode `#map=` vượt cap 8.000 | Báo cáo ngắn + mẫu JSON sinh ra vượt/liệt qua `parseMindmapDetailed` | 1–2 | Thấp. Đây là bước rẻ nhất để giết giả định sai sớm nhất: heading hierarchy của web thật không sạch như fixture |
| **1 — MVP Phương án A (4–7 ngày)** | MV3 extension: side panel (xem trước cây), clip trang + clip selection, encoder `#map=` + xuất JSON/OPML, `activeTab`/`optional_host_permissions`, context menu + 1 command; đóng gói + nộp Web Store (private/beta trước) | Người dùng clip trang → mở link/file trong Kwanmind → Lưu vào Thư viện chạy end-to-end | 4–7 | Trung bình: rủi ro review thấp nếu quyền tối thiểu; rủi ro kỹ thuật chính là service-worker termination giữa capture dài và text rác từ DOM (nav/footer/cookie banner) — cần bộ lọc readability tự viết gọn, không nhồi thư viện lớn |
| **2 — PDF + dọn capture (3–5 ngày)** | Capture từ file PDF người dùng chọn (parse text đóng gói trong extension) hoặc từ tab PDF nếu spike chứng minh khả thi; nút "tiếp tục từ hộp thư tạm" trong `chrome.storage.session/local` | PDF chọn tay → map xem trước được; resume được sau khi worker chết | 3–5 | Trung bình–cao: chất lượng text PDF (cột, bảng, OCR) kém ổn định; không hứa OCR ở phase này |
| **3 — Cầu nối 1-click vào app (Phương án B, 5–8 ngày gồm sửa app)** | `externally_connectable` song phía, message có schema + giới hạn kích thước, tái sử dụng preview/import của app; ADR mới cho giao thức này là bắt buộc trước khi code | Clip xong → tab Kwanmind mở sẵn preview, bấm Lưu là xong; payload lạ bị từ chối an toàn | 5–8 + review bảo mật | Cao nhất: bề mặt tấn công mới, version hoá giao thức hai đầu, phải có test payload độc hại (quá khổ, nesting sâu, URL nguy hiểm — nơi `normalizeExternalUrl` ở app là hàng rào cuối) |
| **4 — v2 tuỳ chọn** | Hàng đợi capture offline trong side panel; clip ảnh chọn vùng → node ảnh (chỉ khi đã chốt chuyện media store của app, ADR 0038/0042); mẫu template clip theo site (docs/bài báo) | Chỉ bắt đầu khi có số liệu dùng thật từ phase 1–2 | Mở | Cao nếu làm sớm: dễ biến extension thành studio thứ hai (Phương án C) |

Điểm dừng hợp lý: **sau Phase 1**, đánh giá bằng số lần clip/thành công import thật trước khi đầu tư Phase 3. Phase 2 có thể đảo thứ tự với 3 nếu PDF là nhu cầu trội — quyết định ở Q2.

---

## 5. Câu hỏi mở cần quyết định sản phẩm

- **Q1 — Mức liền mạch**: MVP dừng ở Phương án A (file/link + bấm Lưu trong app) hay đã cam kết Phương án B (extension gửi thẳng vào tab app, cần ADR + sửa app)? Đây là quyết định phạm vi lớn nhất; khuyến nghị A trước.
- **Q2 — Ưu tiên nguồn**: web page trước, selection trước, hay PDF trước? PDF có chất lượng parse thấp nhất và đường kỹ thuật riêng; nếu người học chủ yếu clip PDF thì thứ tự phase phải đổi.
- **Q3 — Dạng cây sinh ra**: heading→node/đoạn→`d` (Định nghĩa) như mặc định ở §1.3A, hay để user sửa cây trong side panel trước khi xuất? Sửa trong panel tăng giá trị nhưng tăng scope UI; giữ preview-chỉ-xem ở MVP và sửa trong app sau import là lựa chọn rẻ hơn.
- **Q4 — AI trong extension**: có cho phép gửi text đã clip tới một AI provider (với API key của user) để sinh cấu trúc map không? Việc này đảo tuyên bố privacy "không gửi gì đi" (ADR 0067), phát sinh khai báo Web Store về dữ liệu, và chi phí. Mặc định khuyến nghị: không, ở mọi phase ≤2.
- **Q5 — Kênh phát hành & thương hiệu**: publish public trên Chrome Web Store dưới tên có "Kwanmind", hay phân phối nội bộ (unpacked/enterprise) trước? Public giúp người dùng cài 1-click nhưng phải qua review và giữ quyền ổn định; cũng cần tài khoản nhà phát triển và khẳng định quyền dùng tên.
- **Q6 — Trình duyệt đích**: chỉ Chrome, hay cả Edge/Brave (cùng mã MV3 phần lớn, nhưng sidePanel/scripting có khác biệt tiến hoá theo phiên bản)? Side Panel cần Chrome 114+ (https://developer.chrome.com/docs/extensions/reference/api/sidePanel) — đặt `minimum_chrome_version` tường minh nếu hỗ trợ rộng.
- **Q7 — Xử lý nội dung vượt cap**: mặc định cắt cây theo độ sâu/độ dài để vừa `#map=`, hay tự động rơi xuống file JSON? (Mặc định khuyến nghị: rơi xuống file, kèm cảnh báo ngắn — nhất quán với thông điệp vượt cap sẵn có ở `src/lib/share-link.ts:112`.)

---

## Phụ lục — nguồn đã kiểm chứng

Chrome (chỉ developer.chrome.com):

- Manifest: https://developer.chrome.com/docs/extensions/reference/manifest
- Service worker lifecycle: https://developer.chrome.com/docs/extensions/develop/concepts/service-workers/lifecycle
- Content scripts: https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
- Declare permissions: https://developer.chrome.com/docs/extensions/develop/concepts/declare-permissions
- Side Panel API: https://developer.chrome.com/docs/extensions/reference/api/sidePanel

Kwanmind trong repo:

- `docs/adr/0003-lesson-mindmap-json-format.md`, `docs/adr/0019-github-pages-static-mirror.md`, `docs/adr/0037-readonly-map-share-link-in-url-fragment.md`, `docs/adr/0067-external-ai-prompt-and-skill-import.md`
- `src/lib/share-link.ts:10,30-45,98-114,116-128` · `src/lib/opml.ts:1-16` · `src/lib/mindmap.ts:78,1164,1829` · `src/components/mindmap-studio.tsx:1628,3254-3309` · `src/components/studio/JsonPanel.tsx:347-407` · `next.config.ts` (static export khi `GITHUB_PAGES=true`)

Lưu ý trung thực: trang manifest cũ theo đường `/concepts/manifest` trả 404 tại thời điểm tra cứu; bản kế thừa là `/docs/extensions/reference/manifest` ở trên — mọi khẳng định về khoá manifest trong tài liệu này bám theo bản đó.
