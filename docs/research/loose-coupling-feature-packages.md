# Kiến trúc loose coupling: gói tính năng tải-theo-nhu-cầu (Kwanmind + Kwantalk)

Ngày audit: 2026-12-08. Cơ sở: Kwanmind `origin/main` @268795c (merge PR #35), Kwantalk `main` @3d445ae. Mọi số dòng là của hai mốc này. Tài liệu chính thức đã đọc trực tiếp ghi ở mục 7.

**Kết luận trước:** giữ một cơ chế duy nhất — *lazy feature module đóng kèm bản build, nạp bằng `import()`/`next/dynamic` qua một registry trong app, chỉ giao tiếp với host qua các port (interface) quyền tối thiểu*. Module Federation là thừa cho hai app này. Thí điểm: gói Pomodoro ở Kwanmind.

## 1. Audit hiện trạng (bằng chứng)

### 1.1 Kwanmind

- **Một route duy nhất ôm toàn bộ app.** `src/app/page.tsx:1-5` chỉ render `MindmapStudio`; `src/app/layout.tsx:5-12` gắn manifest PWA. Route-level splitting vì thế không giúp gì bên trong trang chủ — chia chunk phải xảy ra *trong* route.
- **Một file to ôm nhiều tính năng:** `src/components/mindmap-studio.tsx` dài **2.833 dòng**. Ngoài GuidePanel, nó import eager toàn bộ panel: `Dock`, `HeaderIcon` (dòng 67-68), `CommandPalette` (dòng 89), `IconPicker`, `JsonPanel`, `LibraryPanel`, `NotePanel`, `OutlineView`, `Shortcuts`, `Unicorn`, `TopicIcon` (dòng 90-99). Đây là chỗ tính năng mới (Pomodoro) sẽ phình ra nếu đi lối cũ.
- **Lazy-load đã được chứng minh ở ba chỗ:**
  - GuidePanel: `next/dynamic` với `ssr:false` — `mindmap-studio.tsx:78-81`; chỉ render khi `guideOpen` (khoảng dòng 2712).
  - LangGraph (PR #33, đã merge): engine chỉ nạp khi flow event đầu tiên chạy — `mindmap-studio.tsx:1667` (`await import("@/lib/guide/first-map-machine")` trong `runFlow`). Module máy import `@langchain/langgraph/web` ở `src/lib/guide/first-map-machine.ts:7`, services đi qua `config.configurable` (`first-map-machine.ts:54-55`). PR #33 ghi kiểm chứng thủ công: sau build, `StateGraph` chỉ xuất hiện trong async chunk, 8 chunk first-load trong HTML đều không chứa nó.
  - PDF: nút xuất mới nạp — `mindmap-studio.tsx:1223` (`await import("@/lib/export-pdf")`); bên trong, `pdf-lib` + `@pdf-lib/fontkit` nạp song song bằng `import()` và font Be Vietnam Pro subset fetch lúc xuất — `src/lib/export-pdf.ts:137-145`, chú thích lazy ở `export-pdf.ts:3-4`.
- **Lõi thuần đã tách sẵn (điểm tựa tốt):** `src/lib/mindmap.ts` (705 dòng, "No DOM, no React… MapState in, MapState out", dòng 1-3), `src/lib/studio.ts:1-7` (session thuần, component không quyết định), `src/lib/theme.ts`, `src/lib/cloud-link.ts`, `src/lib/export-image.ts`, token 3 lớp ở `src/app/tokens.css:1-4` + test parity. Chuỗi dictionary VI/EN nay nằm ở `src/components/studio/strings.ts` (152 dòng) — lưu ý `AGENTS.md:12-13` vẫn viết dictionary nằm trong `mindmap-studio.tsx` (đã lỗi thời).
- **Port đã có tiền lệ:** `FirstMapServices` (`src/lib/guide/first-map.ts:38-42`: `apply`, `makeApplyId?`, `timeoutMs?`) và hợp đồng lệnh `PaletteCommand` (`src/components/studio/CommandPalette.tsx:7-15`), được host dựng danh sách tại `mindmap-studio.tsx:1701` trở đi và truyền xuống palette (khoảng dòng 2739).
- **Bundle: chưa có số đo trong repo.** Không có script phân tích bundle hay ngân sách nào: `package.json:5-12` chỉ có dev/build/lint/typecheck/test; CI (`.github/workflows/ci.yml:23-28`) chạy lint, typecheck, unit, Playwright rồi build Vercel — không bước đo chunk. Bằng chứng bundle duy nhất là kiểm grep thủ công ghi trong thân PR #33. Không bịa thêm số nào.

### 1.2 Kwantalk (pimsleur-webapp)

- **Routes:** `/` , `/import`, `/my-lessons`, `/settings`, `/cloud-voice` dưới `src/app/`; layout gắn `AppChrome` + `LessonsProvider` cho mọi trang (`src/app/layout.tsx`). Route-level splitting của Next đã tách các trang này sẵn.
- **Guide flow lazy thật:** `GuideChat` được import eager và gắn ở mọi trang (`src/app/app-chrome.tsx:8,142`), nhưng hai flow LangGraph chỉ nạp khi bắt đầu flow — `src/app/guide-chat.tsx:81` (`setup-flow`, chú thích dòng 75) và `guide-chat.tsx:104` (`community-flow`, chú thích dòng 98). LangGraph import ở `src/lib/guide/flow/setup-flow.ts:1` và `community-flow.ts:1`; services tiêm qua `config.configurable` (`setup-flow.ts:32`), hiện thực browser ở `src/lib/guide/flow/services.ts:62-87` (setup) và `:99-153` (community).
- **Cloud-voice/TTS: port thật, nhưng KHÔNG phải lazy-load code.** `SpeechEngine` là interface (`src/lib/speech/engine.ts:5-12`) với `speakWithFallback` (`engine.ts:21-41`); thứ tựfallback `[cloudEngine, browserEngine]` ở `src/lib/speech/index.ts:6`. Code của `cloud.ts` (219 dòng) được import eager qua `speech/index.ts` và `src/app/providers.tsx` — cái "lazy" ở đây là chọn engine lúc phát và giọng đám mây là dịch vụ từ xa tùy chọn, không phải tách chunk. nói "TTS lazy-load code" sẽ sai bản chất; đây chính là mẫu *port* để học, không phải mẫu *chunk*.
- **Một file to tương tự:** `src/app/providers.tsx` (497 dòng) ôm playback, sync, voice prefs, lesson store — bản sao vai trò của `mindmap-studio.tsx` phía bên kia.
- **Import eager đáng ngờ còn lại:** thư viện QR `uqr` import thẳng ở `src/app/settings/page.tsx:5`, chỉ dùng khi vẽ QR (dòng 258) — ứng cử viên lazy rõ ràng nhất phía Kwantalk.
- **Bundle: có số định lượng duy nhất trong cả hai repo**, ở ADR 0017 của Kwantalk: spike LangGraph.js vs XState v5 cho cùng một setup flow — LangGraph thêm khoảng **275 kB gzip (1.016 kB raw)**, nạp khoảng 290 ms, so với XState khoảng 14 kB / 36 ms; chủ sở hữu chọn LangGraph và quy định "loads it only when a flow starts, not when the chat opens". Ngoài ADR này, repo không có script đo bundle (scripts chỉ có sync cloud-voice/feed/guide).
- **Nội dung hướng dẫn là dữ liệu sinh ra lúc build:** `docs/guide/*.md` → `scripts/build-guide.mjs` → `src/lib/guide/pages.json` → retrieval ở `src/lib/guide/search.ts:1-19` + `passages.ts`, có bộ câu hỏi kiểm top-3 (ADR 0017). Đây là mẫu "nội dung tách khỏi code" dùng lại được.

### 1.3 Cả hai app: service worker hiện tại sẽ trục xuất chunk lazy

Cả hai `public/sw.js` đều precache shell gồm HTML + mọi `/_next/static` mà HTML tham chiếu, rồi **xóa mọi file static không nằm trong tập đó**: Kwanmind `public/sw.js:24,34`, Kwantalk `public/sw.js:25,36`. Handler fetch có cache runtime cho `/_next/static` (Kwanmind `sw.js:80-88`), nhưng lần `refreshShell` sau sẽ xóa chunk lazy đã cache. Hệ quả: tính năng tải-lần-đầu-chưa-từng-dùng sẽ mất offline sau một vòng refresh — phải sửa SW khi đưa gói tính năng vào (mục 3.5).

## 2. Phương án kiến trúc tải-theo-nhu-cầu

### (a) Lazy feature modules qua `import()` + registry/manifest trong app

Bundler tách mọi điểm `import()` động thành chunk riêng (webpack code-splitting guide; React `lazy()` gọi `load` đúng một lần và cache promise lẫn giá trị). Next.js cung cấp `next/dynamic` (tổ hợp `React.lazy` + Suspense) cho component và `import()` cho thư viện — trang lazy-loading chính thức của Next còn phân loại rõ: UI chỉ mở khi click thì "load on interaction", UI khả năng cao được mở thì preload khi hover/focus hoặc bằng `<Activity>` ẩn. Registry trong app là một bảng tĩnh trong repo: `id → loader () => import(...)`, host chỉ biết id và port, không biết implementation.

### (b) Route-level code splitting

Next.js đã tách code theo route; lazy-loading "splits code within a route" (Next lazy-loading guide). Với Kwanmind — một route duy nhất (`page.tsx:1-5`) — phương án này vô hiệu bên trong trang. Với Kwantalk nó đã hoạt động sẵn cho `/settings`, `/import`… nhưng không giúp cho tính năng nằm *trong* trang luyện tập.

### (c) Plugin có cổng năng lực (ports) + quyền tối thiểu

Không có "plugin system" chính thức nào trong Next/React — nó là kỷ luật thiết kế phía app: host định nghĩa interface hẹp (map service, clock, storage, notify, UI slots lệnh/panel), gói chỉ nhận đúng các port đó qua khởi tạo, không import nội bộ host. Cả hai repo đã có tiền lệ đúng hình này: `FirstMapServices` (Kwanmind `first-map.ts:38-42`), `SetupServices`/`CommunityServices` (Kwantalk `services.ts:62-153`), `SpeechEngine` (Kwantalk `engine.ts:5-12`), `PaletteCommand` (Kwanmind `CommandPalette.tsx:7-15`). Quyền tối thiểu = gói không được port nào thì không có đường chạm tới (vd Pomodoro không có port ghi file mây thì không ghi được file mây).

### (d) Module Federation / micro-frontend — đánh giá thẳng: THỪA cho hai app này

Module Federation (webpack chính thức) sinh ra cho bài toán *nhiều build độc lập* gộp thành một ứng dụng, deploy riêng từng trang/container và chia sẻ thư viện qua share scope. Hai app này là hai Next.js first-party, **cùng một chủ, cùng một chu kỳ phát hành, gói tính năng đóng kèm bản build** — không có remote deploy độc lập nào để federation giải quyết. Thêm nữa cả hai repo đang dùng Turbopack (`next.config.ts` của cả hai đều có cấu hình `turbopack.rules.css`), trong khi federation là mô hình plugin của webpack: đưa vào là thêm một lớp build song song, rủi ro phiên bản share-scope, và lợi ích bằng không. **Loại.**

### (e) Bản tương đương khi migrate native (mức nguyên tắc)

- **Android (Play Feature Delivery):** tính năng tách thành feature module (`com.android.dynamic-feature`), tải on-demand/conditional/install-time qua Play Core, cần `SplitCompat`, chỉ hỗ trợ API 21+ cho on-demand (tài liệu chính thức `developer.android.com/guide/app-bundle/dynamic-delivery`). Đây là bản native đúng nghĩa của "chỉ tải gói khi người dùng chọn", kể cả gỡ gói sau khi dùng.
- **Flutter:** Dart deferred imports; Android map xuống dynamic feature modules ở trên (phải upload lại toàn bộ AAB), web thành file JS riêng (Flutter docs "Deferred components"). Tức *cùng một nguyên tắc, cơ chế do nền tảng cấp*.
- **iOS:** Swift Packages là cơ chế *build-time* để chia module và tái dùng code, kể cả local package trong cùng repo (`developer.apple.com/documentation/xcode/swift-packages`; "Organizing your code with local packages"). iOS **không có** đường tải code native theo yêu cầu tương đương Play Feature Delivery — dynamic framework vẫn phải đóng trong bundle đã ký. Nguyên tắc mang sang iOS chỉ còn là ranh giới module (target) rõ ràng, không phải tải động.

### Bảng đối chiếu

| Phương án | Lợi | Chi phí | Phù hợp |
|---|---|---|---|
| (a) `import()` + registry | Chunk thật sự tách khỏi first-load (đã chứng minh ở cả hai repo: LangGraph, pdf-lib); giữ một bản build, một lần deploy | Phải kỷ luật: cấm import eager ngoài registry; xử lý lỗi tải chunk | **Cả hai app — phương án chính** |
| (b) Route-level splitting | Tự động, không công | Không tách được tính năng trong cùng một trang (Kwanmind chỉ 1 route) | Kwantalk (đã có sẵn); Kwanmind chỉ ở mức trang phụ nếu có sau này |
| (c) Ports + quyền tối thiểu | Gỡ gói không đụng core; test bằng fake port; tái dùng được xuyên app | Chi phí trừu tượng cho app nhỏ nếu lạm dụng (mục 6) | Cả hai — đi kèm (a), không thay thế (a) |
| (d) Module Federation | Deploy độc lập từng remote | Ops/version/share-scope lớn; lệch Turbopack; không có bài toán cần giải | Không app nào hiện tại |
| (e) Native on-demand | Tải/gỡ thật ở mức hệ điều hành (Android) | Chỉ có sau khi migrate; iOS không tương đương | Ghi nguyên tắc cho tương lai, không làm bây giờ |

## 3. Ví dụ xuyên suốt: gói Pomodoro (Kwanmind)

### 3.1 Host cung cấp những port gì

| Port | Hình dạng (theo tiền lệ sẵn có) | Quyền gói nhận |
|---|---|---|
| Map service | Đọc Chủ đề đã chọn + ghi `done`/định nghĩa qua các hàm thuần `src/lib/mindmap.ts` (mẫu `FirstMapServices.apply` ở `first-map.ts:39`) | Chỉ Chủ đề được chọn; không xóa Chủ đề, không đổi cấu trúc |
| Clock | `now()` + hẹn giờ, host bao `setTimeout`/đồng hồ hệ thống (test giả lập được) | Không tự ý schedule nền ngoài phiên đang mở |
| Storage | Lưu theo tên miền riêng `kwanmind.pomodoro.v1.<entryId>` trong localStorage/IndexedDB, có version | Chỉ namespace của mình; không đọc kho Bản đồ thô |
| Notify | Toast/chuông trong trang qua port thông báo của host | Không mở panel lạ, không gửi dữ liệu đi đâu |
| UI slots | (i) một lệnh trong Command Palette — đúng hợp đồng `PaletteCommand` (`CommandPalette.tsx:7-15`); (ii) một panel nổi khi mở từ lệnh đó; (iii) chip trạng thái cạnh Chủ đề (slot render do host cấp) | Không tự chèn DOM ngoài slot |

### 3.2 Gói Pomodoro gồm những phần

- `timer-service` thuần: trạng thái phiên (work/break, còn lại, Chủ đề đích), không React, test unit kiểu `first-map.ts`.
- UI: panel đếm ngược (mở bằng `next/dynamic` như GuidePanel ở `mindmap-studio.tsx:78-81`), chip trạng thái gắn Chủ đề.
- Lưu phiên theo Chủ đề: khi phiên xong, ghi đánh dấu Chủ đề đã tập trung (qua Map port) + lịch sử phiên trong namespace storage riêng.
- Lệnh palette: "Bắt đầu Pomodoro cho Chủ đề này" đăng ký vào `paletteCommands` (host dựng ở `mindmap-studio.tsx:1701`).
- Thông báo: hết giờ → Notify port (toast + tùy chọn âm thanh nằm trong gói).

### 3.3 Bật/tắt gói thay đổi gì

- **Tắt/không bật:** registry không có lệnh Pomodoro trong palette, không chip, không panel; chunk không bao giờ được yêu cầu tải. Đây là khác biệt cốt lõi với lối "thêm vào `mindmap-studio.tsx`": ở lối cũ, code Pomodoro nằm trong 2.833 dòng eager và người dùng không bao giờ chọn vẫn trả giá bundle.
- **Bật:** người dùng mở palette chọn lệnh lần đầu → host gọi loader của registry → chunk Pomodoro tải → gói `init(ports)` → đăng ký lệnh/chip/panel vào slot.
- **Gỡ gói:** xóa thư mục gói + một dòng registry; core không phải sửa vì không import ngược. Storage của gói nằm riêng namespace nên gỡ không rác vào Bản đồ (dữ liệu phiên cũ còn nguyên trong namespace, không ảnh hưởng map).

### 3.4 Vì sao gỡ gói không đụng core

Phụ thuộc một chiều: gói import *type* của port (file interface của host), host không import implementation của gói ngoài một loader `() => import(...)` trong registry. Đúng mẫu LangGraph hiện tại: `mindmap-studio.tsx:1667` chỉ biết `runFirstMap`, không biết bên trong dùng StateGraph; thay engine chỉ sửa một file phía gói (ADR 0015). Ngược lại, nếu Pomodoro viết trực tiếp vào `mindmap-studio.tsx` như các panel eager hiện nay (dòng 67-99), gỡ tính năng là phẫu thuật file 2.833 dòng.

### 3.5 Chunk chỉ tải khi chọn lần đầu và cache thế nào (gồm offline)

1. Lần đầu: click lệnh → `import()` tải chunk (đúng cơ chế Next lazy-loading "load on interaction"; React `lazy()` cache promise nên không tải hai lần). UI chưa sẵn sàng: giữ nguyên màn hình hiện tại + `isPending` (mẫu Next dùng `useTransition`), tránh fallback toàn trang.
2. Sau lần đầu: chunk nằm trong HTTP cache của trình duyệt (ứng dụng đã có service worker). **Nhưng** SW hiện tại xóa mọi `/_next/static` không được HTML tham chiếu ở mỗi `refreshShell` (Kwanmind `public/sw.js:34`) — chunk Pomodoro sẽ bị trục xuất sau một vòng refresh. Sửa bắt buộc khi triển khai gói: SW phải giữ một **danh sách pin** các chunk tính năng đã bật (host công bố qua message `KWANMIND_REFRESH`-style sẵn có ở `sw.js:88-90`, hoặc precache chunk ngay khi gói được bật lần đầu và miễn trừ khỏi vòng xóa theo mẫu tên `/feature-pomodoro-*.js`).
3. Offline sau khi đã bật: chunk đã pin trong Cache Storage → mở offline bình thường (đúng mục đích của Cache Storage API: lưu là giữ cho đến khi code chủ động xóa — web.dev "Service workers and Cache Storage"). Người chưa từng bật gói mà offline thì lệnh Pomodoro không xuất hiện tải-lại-không-tải-được: host hiện thông báo "cần mạng lần đầu" thay vì lỗi chunk (webpack cũng ghi nhận `ChunkLoadError` khi chunk tải hỏng — phải bắt và xử lý, không để vỡ trang).

## 4. Reuse Kwantalk ↔ Kwanmind

### 4.1 Bảng dùng chung / riêng

| Món | Chung được? | Nguồn sự thật chung đặt ở đâu |
|---|---|---|
| State machine hướng dẫn (LangGraph flow: start/pick/next/back/confirm/retry/cancel) | **Chung hành vi, không chung code máy.** Kwanmind đã clone ngữ nghĩa từ Kwantalk (`first-map.ts:1-3` "cloned from the Kwantalk guide-flow semantics"), khớp `@langchain/langgraph ^1.7.7` ở cả hai `package.json` | Spec hành vi (điểm neo: ADR 0014/0015 phía Kwanmind, ADR 0017 phía Kwantalk) + bộ test transition dùng chung ý tưởng; engine nằm riêng từng app sau interface services |
| Guide retrieval (passage + chấm điểm + ngưỡng "không trả lời") | **Chung thuật toán, riêng nội dung.** Kwantalk: `passages.ts`/`search.ts` trên `pages.json` sinh từ `docs/guide/*.md` (`build-guide.mjs`); Kwanmind: `passages.ts` gõ tay song ngữ (`src/lib/guide/passages.ts:5-13`) cùng một hình dạng passage | Thuật toán retrieval để ở một package nội bộ dùng chung (hoặc copy có kiểm soát + test chéo); nội dung passage là của từng app, không gộp |
| Thiết kế token | **Khác nhau cố ý.** Kwanmind đã chốt bác bỏ màu Kwantalk để giữ cặp tương phản 7:1 đã kiểm (ADR 0016, token ở `tokens.css`). Chung được *cấu trúc* 3 lớp primitive→semantic→component và cơ chế parity test | Mỗi app giữ token riêng; chỉ dùng chung kỷ luật đặt tên/test, không dùng chung giá trị |
| Cloud link (IndexedDB giữ FileSystemFileHandle) | Mẫu giống nhau, code riêng: Kwanmind `src/lib/cloud-link.ts:1-4`; Kwantalk cũng có `src/lib/cloud-link.ts` cho mục đích khác (liên kết Worker) | Không đặt chung — tên giống, ngữ nghĩa khác; chỉ học mẫu "handle không clone được thì fallback bộ nhớ phiên" |
| Speech engine port | Riêng Kwantalk (`engine.ts`, `cloud.ts`, `browser.ts`); Kwanmind không có TTS | Mẫu port (interface + fallback có thứ tự + engine cuối luôn có giọng) là thứ đáng sao chép hình thức sang các port khác, không phải code |
| Pomodoro/timer | Chung được *logic thuần* nếu sau này Kwantalk cũng cần đồng hồ luyện tập | Logic thuần (không DOM) đặt ở package nội bộ dùng chung; UI/slot riêng từng app |
| Next shell, SW, manifest | Hình giống nhau (cùng mẫu `refreshShell` ở cả hai `sw.js`, chú thích Kwanmind ghi rõ "Pattern from pimsleur-webapp") | Copy có chủ đích + ghi nguồn; không ép thành thư viện chung vì nhịp phát hành khác nhau |

### 4.2 Đóng gói chung mà không khóa chặt hai repo

- **Ưu tiên: copy có kiểm soát + dẫn nguồn**, như Kwantalk→Kwanmind đã làm với LangGraph flow và SW. Hai repo phát hành độc lập (Kwanmind qua Vercel từ `main`, Kwantalk kèm Worker riêng) — một package chung sẽ khóa nhịp phát hành của cả hai vào một lịch version.
- Chỉ khi một module thật sự chạm tới *cả hai* và thay đổi đồng thời (ứng viên: logic retrieval thuần, timer thuần), mới tách package nội bộ dùng chung với ba chốt: (1) version theo họ dữ liệu (passage schema có `v:1` như `first-map.ts:9`), host cũ đọc được dữ liệu cũ; (2) quyền sở hữu thuộc repo tiêu thụ chính, repo còn lại là khách — thay đổi phá vỡ phải qua ADR ở cả hai phía; (3) điểm neo là *interface + test hành vi*, không phải chia sẻ implementation — phía còn lại thay implementation vẫn xanh test.

## 5. Lộ trình theo đợt (Kwanmind trước)

- **Đợt 0 — Đo và inventory (không viết tính năng).** Thêm bước đo bundle vào CI: liệt kê chunk first-load của `/` và từng chunk async, ghi ra artifact; kiểm kê mọi điểm `import()`/`dynamic` hiện có (GuidePanel, LangGraph, pdf-lib) và các import eager trong `mindmap-studio.tsx:67-99` để biết "ai đang trả giá". Không đặt ngân sách trước khi có số đợt 0.
- **Đợt 1 — Registry + thí điểm Pomodoro chạy trọn.** Tạo registry tĩnh (id → loader + ports), card lệnh/chip/panel qua slot hiện có (`PaletteCommand`, mẫu `next/dynamic` của GuidePanel), sửa SW pin chunk đã bật (mục 3.5). Pomodoro là thí điểm vì chạm đủ cả năm port mà không cần mạng/server.
- **Đợt 2 — Rút bài học sang Kwantalk.** Áp dụng registry cho `uqr` ở settings (ứng cử viên rẻ nhất, `settings/page.tsx:5`), giữ nguyên các flow guide lazy sẵn có; chỉ cân nhắc package dùng chung cho retrieval/timer nếu đợt 1 chứng minh interface ổn định.

**Ngân sách gợi ý (đặt sau đợt 0, đây là khung để điền số):** trần cho tổng JS first-load của `/` ở Kwanmind và từng trang Kwantalk; trần riêng cho mỗi chunk gói tính năng (Pomodoro kỳ vọng nhỏ — nếu vượt trần thì phải tách tiếp hoặc đưa vào ngân sách riêng có lý do ghi trong PR). Mọi vượt trần phải có lý do kèm số trước/sau trong PR, như PR #33 đã làm bằng kiểm grep.

**Chặn phình bundle trong CI:**
1. Bước đo chunk ai chạy sau build: fail nếu tổng first-load vượt trần, hoặc nếu bất kỳ chuỗi đặc trưng nào của gói lazy (vd `StateGraph` như PR #33) xuất hiện trong chunk first-load.
2. Luật import: cấm import tĩnh từ `mindmap-studio.tsx`/trang vào thư mục feature; gói chỉ được nạp qua registry. Kiểm bằng lint rule hoặc script grep đơn giản trong CI đợt đầu.
3. Diff báo cáo bundle trên PR (kích thước từng chunk trước/sau) để người duyệt thấy ngay gói nào phình.

## 6. Rủi ro

- **Bảo mật code tải động:** chỉ gói first-party đóng kèm bản build; registry là bảng tĩnh trong code, *không* nhận URL từ mạng/Người dùng còn lại, không `import()` biểu thức từ dữ liệu ngoài. Đây cũng là ranh giới với Module Federation remote — thứ tự động tải code lạ là thứ cả hai app không cần và không nên mở. CSP mặc định của Next/Vercel giữ nguyên.
- **Tương thích phiên bản host/gói:** gói khai báo phiên bản port tối thiểu; dữ liệu lưu có `v` (mẫu `first-map.ts:9`, storage hỏng thì reset về idle — ADR 0014). Host nâng port phải giữ cổng cũ một chu kỳ hoặc gói tự vô hiệu hóa kèm thông báo thay vì vỡ trang.
- **Ma trận test khi gói tắt:** tối thiểu ba trạng thái mỗi gói — chưa bật (không có trong first-load, không có lệnh), đang bật, và chunk tải hỏng/offline lần đầu. Thiếu trạng thái "tắt" là lỗ hổng lớn nhất của kiến trúc này.
- **Trừu tượng quá tay cho app nhỏ:** năm port là mẫu cho Pomodoro vì nó thật sự dùng đủ năm; tính năng chỉ cần một port thì chỉ cấp một port. Registry một dòng cho mỗi gói — nếu một tính năng chỉ dùng một lần và không có lý do tách bundle, lazy thừa sẽ tốn một request (Next lazy-loading guide cảnh báo overhead này) mà không được lợi. Quy tắc: chỉ gói nào hoặc đắt bundle, hoặc ít người dùng, mới vào registry.

## 7. Nguồn đã đọc thật

Repo (dòng dẫn trong thân văn bản): Kwanmind `src/components/mindmap-studio.tsx`, `src/lib/export-pdf.ts`, `src/lib/guide/first-map.ts`, `src/lib/guide/first-map-machine.ts`, `src/lib/guide/passages.ts`, `src/lib/mindmap.ts`, `src/lib/studio.ts`, `src/lib/cloud-link.ts`, `src/lib/theme.ts`, `src/components/studio/CommandPalette.tsx`, `src/components/studio/strings.ts`, `src/app/page.tsx`, `src/app/layout.tsx`, `src/app/tokens.css`, `public/sw.js`, `public/manifest.webmanifest`, `docs/adr/0001,0006,0014,0015,0016`, `.github/workflows/ci.yml`, `package.json`, PR #33 (lyminhtanh/Kwanmind). Kwantalk `src/app/guide-chat.tsx`, `src/app/app-chrome.tsx`, `src/app/layout.tsx`, `src/app/providers.tsx`, `src/app/settings/page.tsx`, `src/lib/guide/flow/setup-flow.ts`, `src/lib/guide/flow/community-flow.ts`, `src/lib/guide/flow/services.ts`, `src/lib/guide/search.ts`, `src/lib/speech/engine.ts`, `src/lib/speech/index.ts`, `src/lib/speech/cloud.ts`, `src/lib/transcribe/index.ts`, `public/sw.js`, `scripts/build-guide.mjs`, `docs/adr/0002,0004,0005,0017`, `package.json`.

Tài liệu chính thức:

- Next.js — Lazy Loading: https://nextjs.org/docs/app/guides/lazy-loading
- Next.js — Project structure: https://nextjs.org/docs/app/getting-started/project-structure
- React — `lazy()`: https://react.dev/reference/react/lazy
- webpack — Code Splitting: https://webpack.js.org/guides/code-splitting/
- webpack — Module Federation: https://webpack.js.org/concepts/module-federation/
- Android — Play Feature Delivery / dynamic delivery: https://developer.android.com/guide/app-bundle/dynamic-delivery
- Flutter — Deferred components: https://docs.flutter.dev/perf/deferred-components
- Flutter — Developing packages & plugins: https://docs.flutter.dev/packages-and-plugins/developing-packages
- Apple — Swift packages: https://developer.apple.com/documentation/xcode/swift-packages
- web.dev — Service workers and Cache Storage: https://web.dev/articles/service-workers-cache-storage
