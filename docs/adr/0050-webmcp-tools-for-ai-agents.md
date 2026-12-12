# WebMCP tools cho AI agent đọc và sửa Bản đồ qua cùng một dispatcher

WebMCP (W3C WebMLCG, <https://github.com/WebMachineLearning/webmcp>) cho trang đăng ký tool in-browser bằng `document.modelContext.registerTool({name, description, inputSchema, execute}, {signal})` (một số tài liệu/bản cũ gọi là `navigator.modelContext` — implementer phải feature-detect cả hai vị trí và ghi nhận bản Chrome thực tế khi verify; hủy đăng ký bằng `AbortController.abort()`). Kwanmind exposes a small WebMCP tool set so a browser AI agent can read the open Bản đồ's structure and make scoped edits **through the same `commit()` → `commitMap()` dispatcher the UI uses** (`src/components/mindmap-studio.tsx:1328`), so every mutation is exactly one Undo step, respects the editing lock (ADR 0025, enforced inside `commit`), and autosaves like a manual edit. No new state path, no server: tools run only in a supported browser, only when the person enabled them, and the page works unchanged where WebMCP is absent.

## 1. Tool v1: làm trước / để sau (theo rủi ro ÷ giá trị)

| Tool | v1? | Lý do |
|---|---|---|
| `get_mindmap_context` | **Có (đọc)** | Giá trị cao nhất, rủi ro 0: agent không cần click từng Chủ đề để biết cây. |
| `focus_and_view_map` | **Có (view-only)** | Chỉ đổi `view`/`maxLevel`/selection/fit — không vào undo (nhóm collapsed-only/view state), đảo ngược tức thì. |
| `upsert_topics` | **Có (ghi, an toàn)** | Thêm/sửa trường không phá cấu trúc; gom thành **một** `commit()` = một Undo. Đây là mutation duy nhất của v1. |
| `sync_bilingual_topics` | Để sau (v2) | Phần lớn đã phủ bởi `upsert_topics` với `text`/`def` là LangMap (xem §2); tool riêng chỉ là alias tiện lợi, không thêm năng lực. Chỉ tách ra khi đo thấy agent hay gọi sai `upsert` cho việc dịch hàng loạt. |
| `restructure_branches` (move/merge/split) | Để sau (v2) | Move có sẵn (`moveTopic`, `src/lib/mindmap.ts:895`) nhưng **merge/split chưa tồn tại** dưới dạng pure function nào; merge/split là thao tác phá (gộp tức là xóa node nguồn) nên cần confirm-card như Trợ lý (ADR 0014) trước khi chạy, không chạy thẳng. |
| `configure_study_session` | Để sau (v2) | Chạm 3 gói lazy (pomodoro/tts/due-reminders, ADR 0027/0045/0047) với storage riêng từng gói; rủi ro "agent bật/tắt tính năng thay người dùng" và schema phải khớp giới hạn thật của từng gói (pomodoro `workMin` chỉ 10–50, xem §2) — tách thành ADR lát nhỏ riêng sau khi v1 ổn định. |

Thứ tự này giữ cam kết của brief gốc (đọc cấu trúc, xem/chuyển chế độ, thêm/chỉnh Chủ đề kèm song ngữ + hạn + liên kết ngoài) trong v1, và hoãn đúng phần chưa có hàm lõi hoặc mang tính cấu hình tính năng.

## 2. Schema cuối cho tool v1 (đã đối chiếu model thật — không invent field)

Model thật (`src/lib/mindmap.ts:162-201`): `Topic.id: number` (root luôn là `1`, id mới từ `MapState.nextId`), `text: LangMap`, `def: LangMap` với `LangMap = Record<string,string>` (khóa là mã ngôn ngữ như `"vi"`/`"en"`, nằm trong `state.langs`), `parent: number` (0 = không cha, chỉ root), `url?: string|null`, `due?: string|null`, `shape?: "rounded"|"rect"|"pill"|null`, `color?: TopicColor|null`, `icon: TopicIconId|null`, `done: boolean|null`, `image`/`attachments` là ref vào media store của thiết bị (ADR 0038/0042). Mức chi tiết là `maxLevel` **1–3** (`MIN_LEVEL`/`MAX_LEVEL`, `mindmap.ts:204-205`; UI segment "Mức chi tiết" — không phải 1–6 như brief nháp).

Mọi mutation trả summary gọn, không trả cả cây:

```json
{ "ok": true, "affectedTopicIds": [7], "totalTopics": 42 }
```

Lỗi trả `{ "ok": false, "error": "<thông điệp sửa được cho agent>" }` và **không commit gì** (validate hết rồi mới gọi một `commit()` duy nhất).

### `get_mindmap_context` (đọc)

```json
{
  "type": "object",
  "properties": {
    "rootTopicId": { "type": "integer", "description": "Id Chủ đề gốc của nhánh cần đọc; mặc định tuần tra từ Chủ đề gốc (id 1)." },
    "maxDepth": { "type": "integer", "minimum": 1, "maximum": 8, "default": 3, "description": "Độ sâu tối đa tính từ rootTopicId." },
    "includeDefinitions": { "type": "boolean", "default": true }
  }
}
```

Trả về: cây thu gọn `{ id, text (LangMap), def? (LangMap, chỉ khi includeDefinitions), parent, children[] }` phải đúng các khóa thật; kèm ngữ cảnh nhìn hiện tại `{ selectedTopicId, view: "map"|"outline"|"present", shownDepth (= maxLevel 1–3), lang (curLang) }`, nhánh đang focus nếu có, và `truncated: true` khi chạm trần số node (§4). Đang ở Present thì `view: "present"` và cây là snapshot đang trình chiếu — ghi rõ trong description của tool. Tool này chỉ đọc: không commit, không đổi selection.

### `focus_and_view_map` (chỉ đổi cách xem — không undo)

```json
{
  "type": "object",
  "properties": {
    "viewMode": { "type": "string", "enum": ["map", "outline", "present"] },
    "shownDepth": { "type": "integer", "minimum": 1, "maximum": 3, "description": "Ứng với maxLevel hiện tại (Mức chi tiết), không phải cấp Chủ đề." },
    "focusTopicId": { "type": "integer", "description": "Id số thật của Chủ đề cần chọn/nhảy tới; bỏ qua nếu không tồn tại (trả ok:false kèm error)." },
    "fitToScreen": { "type": "boolean", "default": false, "description": "Chỉ áp dụng ở viewMode map: gọi đúng đường fitView sẵn có." }
  }
}
```

`present` = vào đúng `enterPresentation()` sẵn có (snapshot + khôi phục khi thoát như người dùng bấm); không tự tạo session trình chiếu thứ hai. Mọi tham số đều optional từng cái một (agent có thể chỉ đổi `shownDepth`). Không gọi `commit()` — đây là thay đổi view state như bấm nút của người dùng.

### `upsert_topics` (mutation duy nhất v1 — một lần gọi = một Undo)

```json
{
  "type": "object",
  "properties": {
    "items": {
      "type": "array", "minItems": 1, "maxItems": 20,
      "items": {
        "type": "object",
        "properties": {
          "topicId": { "type": "integer", "description": "Id số của Chủ đề có sẵn cần sửa; bỏ qua = tạo mới dưới parentTopicId." },
          "parentTopicId": { "type": "integer", "description": "Bắt buộc khi tạo mới; cũng là cách move một Chủ đề có sẵn (dùng moveTopic sẵn có)." },
          "text": { "type": "object", "description": "LangMap: {\"vi\": \"...\", \"en\": \"...\"}. Ít nhất một ngôn ngữ không rỗng cho Chủ đề mới; ngôn ngữ khóa lạ được thêm vào state.langs như import làm.", "additionalProperties": { "type": "string", "maxLength": 140 } },
          "definition": { "type": "object", "description": "LangMap cho trường def (Định nghĩa).", "additionalProperties": { "type": "string" } },
          "dueDate": { "type": ["string", "null"], "description": "YYYY-MM-DD hoặc null để xóa hạn. Chỉ có hiệu lực trên Việc (done !== null) theo ADR 0045; validate bằng sanitizeDueDate/isValidDueDate sẵn có — ngày sai định dạng thì ok:false, không tự sửa." },
          "externalUrl": { "type": "string", "format": "uri", "description": "Map sang Topic.url; chỉ http/https, còn lại ok:false. Chuỗi rỗng/null = xóa liên kết ngoài." },
          "shape": { "type": "string", "enum": ["rounded", "rect", "pill"] },
          "color": { "type": "string", "enum": ["mint", "blush", "lavender", "horn", "neutral"] },
          "icon": { "type": "string", "description": "Preset id trong TOPIC_ICON_IDS (topic-icon-paths) hoặc null để xóa." }
        }
      }
    }
  },
  "required": ["items"]
}
```

Chuyển đổi bắt buộc so với brief nháp (đã kiểm chứng trong code): `title` → **`text` là LangMap** (không có trường title đơn lẻ; `sync_bilingual_topics` v2 sẽ nhận `titleEn/titleVi` rồi map vào `text.en/text.vi`); `definition{en,vi}` → `def` LangMap cùng cơ chế; `styleHint` (chuỗi tự do) → **không tồn tại trong model**, thay bằng đúng ba trường sẵn có `shape`/`color`/`icon` với enum đóng; `dueDate` giữ nguyên dạng nhưng chỉ gắn lên Việc — nếu Chủ đề đích chưa phải Việc, tool **không tự tick checkbox** (chỉ người dùng tick, ADR 0045), mà trả `ok:false` nói rõ; **không có trường lặp `rpt` nào trong model** — milestone/lặp định kỳ là việc của nhắc hạn (ADR 0045) và thuộc lát v2 riêng, không invent trường `rpt` vào File; media/ảnh đính kèm (`image`/`attachments`) là blob trong media store của thiết bị theo ADR 0038/0042, không đưa qua URL được — v1 chỉ **đọc** trạng thái có/không ở `get_mindmap_context` (dưới dạng cờ boolean suy từ ref), không cho ghi qua tool này.

Hàm lõi dùng đúng các hàm pure có sẵn: tạo mới `addTopic(state, parentId, lang, text)` (lưu ý nó chỉ đặt `text` một ngôn ngữ — implementer phải chain thêm `setText`/`setDefinition` cho các ngôn ngữ còn lại trong cùng một state mới trước khi commit), sửa chữ `setText`/`setDefinition`, hạn `setDue`, liên kết ngoài qua `patch()` nội bộ (đã có sẵn trong `mindmap.ts`, được export nội bộ qua các setter cùng mẫu hoặc thêm setter mỏng cùng phong cách — không viết đường ghi thứ hai), move `moveTopic`. Cấm `topicId`/`parentTopicId` tự nghĩ ra: id không tồn tại trong `state` hiện tại → `ok:false`, không tạo node mồ côi.

## 3. Đăng ký WebMCP

- **Feature-detect, không polyfill ép buộc:** chỉ đăng ký khi `'modelContext' in document` (hoặc `navigator.modelContext` ở bản trình duyệt cũ hơn) và `registerTool` là hàm; thiếu thì bỏ qua im lặng — UX hiện tại nguyên vẹn (cùng tinh thần assistant offline của ADR 0014/0017). `registerTool` trả Promise có thể reject `NotAllowedError` (Permissions Policy `tools=()`) — bắt lỗi và im lặng như trường hợp không hỗ trợ.
- **Cài đặt bật/tắt của người dùng:** một toggle "Cho AI trên trình duyệt dùng công cụ WebMCP" trong nhóm ⋯/Hiển thị (cùng chỗ các toggle tính năng lazy đang sống), **mặc định tắt**, lưu ở `localStorage` khóa `kwanmind.webmcp.v1` dạng `{enabled: boolean}` (theo mẫu `kwanmind.features.v1` / `kwanmind.duereminders.v1` đang dùng). Chỉ khi bật **và** đang mở một Bản đồ trong studio mới đăng ký 3 tool v1; tắt toggle, khóa sửa? (không — đọc vẫn được khi khóa, ghi bị `commit` khóa từ chối như mọi đường ghi, ADR 0025), hoặc rời studio → `AbortController.abort()` để hủy đăng ký (đúng cơ chế của spec, tránh agent thấy tool trỏ vào state chết). Đăng ký lại khi mở lại Bản đồ khác — tool luôn thao tác trên Bản đồ đang mở, không có khái niệm "map khác".
- Trạng thái trong lúc chạy (đang mở Bản đồ nào) lấy qua ref pattern sẵn có (`mapRef`/`selRef` kiểu pomodoro host ở `mindmap-studio.tsx:806-813`) để `execute` không bao giờ đọc state cũ đóng băng trong closure lúc đăng ký.
- Tool đăng ký **động theo ngữ cảnh tối thiểu**: cả 3 tool v1 đều liên quan Bản đồ đang mở nên luôn đăng ký cùng nhau khi đủ điều kiện ở trên; không đăng ký thêm tool giữ chỗ cho v2 (tốn budget ngữ cảnh của agent, đúng khuyến cáo trong WebMCP best practices).

## 4. An toàn mutation

- **Xác nhận tách theo mức phá hoại:** `upsert_topics` v1 chỉ thêm mới hoặc sửa trường văn bản/định nghĩa/hạn/liên kết/hình thức — chạy thẳng rồi người dùng Undo ngay (một lần gọi = một bước Undo, hiển thị summary ở dock/toast như các thao tác khác). Ghi đè `text` của một Chủ đề có sẵn vẫn là sửa trường, không xóa node — chấp nhận được vì Undo là xác nhận của người dùng. Việc **xóa/gộp/tách/di chuyển hàng loạt** (`restructure_branches`) bị hoãn sang v2 và khi đó **bắt buộc** confirm-card kiểu ADR 0014 (review rồi mới áp dụng) trước bất kỳ `commit()` nào — không chạy thẳng.
- **Giới hạn mỗi lần gọi:** `upsert_topics.items` ≤ 20; `get_mindmap_context` trả tối đa một trần node cố định (đề xuất 300 node, implementer chốt một hằng số đặt tên trong code và test đúng nó, kèm `truncated: true` thay vì cắt im lặng); văn bản mỗi ngôn ngữ ≤ 140 ký tự, định nghĩa ≤ 2.000 ký tự/ngôn ngữ. Vượt giới hạn → `ok:false` với thông điệp chỉ rõ phần vượt, không commit một phần.
- **Không topicId giả:** mọi id đến đều phải tồn tại trong `state` tại thời điểm `execute` (không phải lúc đăng ký); id trùng trong cùng một `items` (cùng topicId sửa hai lần) → lỗi. Root (id 1) không được move/xóa qua tool này (các hàm lõi đã tự chặn move root).
- **Khóa sửa (ADR 0025):** mọi mutation đi qua `commit()` hiện có nên khi Bản đồ đang khóa, ghi bị từ chối kèm hint khóa như thao tác tay; tool trả `ok:false` với lý do "Bản đồ đang khóa". Tool đọc và đổi view vẫn hoạt động khi khóa.
- Trình chiếu đang chạy: mutation bị từ chối (`ok:false`, "đang trình chiếu — hãy thoát trước khi sửa") vì Present là snapshot; đổi view bằng `focus_and_view_map` từ trong Present chỉ được thoát/thay mức trong phạm vi session đó, không sửa nội dung.

## 5. Trợ lý hiện tại dùng các tool này thế nào

Trợ lý vẽ bản đồ (ADR 0014/0015/0017: state machine trong panel, AI tùy chọn qua Worker riêng không nhận nội dung Bản đồ) **không tự gọi WebMCP tool** — WebMCP là mặt cho agent của trình duyệt/ngoài trang. Quan hệ hai chiều duy nhất ở v1:

- Trợ lý vẫn giữ nguyên confirm-before-apply của nó; nó không cần đến tool để sửa Bản đồ (nó đã có services nội bộ).
- Khi một tool ngoài trang sửa Bản đồ thành công, studio hiện đúng một **thông báo ngắn một lần** (toast dock sẵn có) theo kiểu của các gói lazy: "AI đã thêm/sửa N Chủ đề — Hoàn tác (Ctrl+Z) nếu không đúng ý", kèm nút gọi thẳng `undo()` hiện có. Tóm tắt `{ok, affectedTopicIds, totalTopics}` là thứ duy nhất trả về cho agent qua WebMCP — toàn bộ cây không nhồi lại vào ngữ cảnh agent sau khi sửa (agent cần cây mới thì tự gọi lại `get_mindmap_context`).
- Câu hỏi mở cho lát Trợ lý (không làm ở v1): Trợ lý có nên *gợi ý* người dùng bật WebMCP khi họ hỏi việc mà tool ngoài trang làm tốt hơn không — để nguyên ngoài phạm vi ADR này tới khi v1 có số liệu dùng thật.

## 6. Chia lát triển khai (từng lát reachable, kèm test bắt buộc)

1. **Lát A — Đọc & xem (không sửa):** đăng ký `get_mindmap_context` + `focus_and_view_map`, toggle cài đặt, feature-detect + hủy đăng ký. Test: schema trả đúng khóa thật (`text`/`def` LangMap, `shownDepth ∈ 1..3`, id số); trần node + `truncated`; trình duyệt không có `modelContext` thì không lỗi và không đăng ký gì; đổi view qua tool cho kết quả nhìn giống bấm tay tương đương.
2. **Lát B — `upsert_topics`:** tạo/sửa qua `commit()` một bước, gồm `text`/`def` song ngữ, `dueDate` (chỉ Việc, validate `sanitizeDueDate`), `externalUrl` http/https, `shape`/`color`/`icon` enum đóng. Test: gọi một lần sửa nhiều Chủ đề → đúng một bước Undo khôi phục nguyên trạng; id giả/định dạng ngày sai/URL không http → `ok:false` và state không đổi (tham chiếu bằng nhau); Bản đồ đang khóa → từ chối; giới hạn 20 items/140 ký tự.
3. **Lát C (v2):** `restructure_branches` move trước (đã có `moveTopic`), merge/split là hàm pure mới trong `mindmap.ts` kèm confirm-card; `sync_bilingual_topics` chỉ tách ra nếu lát B cho thấy agent gọi sai mẫu dịch hàng loạt. Test merge/split trên cây mẫu: node nguồn biến mất/hiện đúng, liên kết chéo trỏ node đã xóa được dọn như `removeTopics` đang làm.

   **Đã triển khai (PR feat/webmcp-v2-restructure):** pure logic ở `src/lib/webmcp-restructure.ts` (không phải `mindmap.ts`, để lát WebMCP tự chứa): move qua `moveTopic`, merge gộp nguồn vào target sống sót (con trực tiếp của nguồn chuyển lên target, ngôn ngữ text/def mà target thiếu được điền từ nguồn đầu tiên có nó, liên kết chéo từ nguồn được trỏ lại target rồi bỏ vòng tự liên kết, nguồn bị xóa như `removeTopics`), split tạo một Chủ đề anh em mới cho mỗi group và chuyển các con trực tiếp đã liệt kê xuống đó (Chủ đề gốc giữ các con còn lại). Trần mỗi lần gọi — ADR chưa quy định cho restructure nên chốt bằng độ lớn v1 và lưu ở hằng số có tên trong code: tối đa 20 operations (`WEBMCP_RESTRUCTURE_MAX_OPS`, bằng `WEBMCP_MAX_ITEMS`) và tối đa 300 Chủ đề chạm tới (`WEBMCP_RESTRUCTURE_MAX_NODES`, bằng `WEBMCP_MAX_NODES`); vượt → `ok:false`, không commit một phần. Confirm: studio hiện summary của từng operation bằng đúng cơ chế confirm sẵn có của app (`window.confirm`, cùng mẫu với xóa/hủy thao tác phá khác) **trước** `commit()` duy nhất; từ chối → trả `{ok:false, cancelled:true}`, không đổi gì. Mỗi id chỉ được giữ một vai trò cấu trúc trong một lần gọi (chống gọi chồng lên id cũ).
4. **Lát D (v2):** `sync_bilingual_topics` + `configure_study_session` — **Đã triển khai (PR feat/webmcp-v2-study):** pure logic ở `src/lib/webmcp-study.ts`. sync chỉ áp bản dịch caller truyền vào (LangMap `text`/`definition` hoặc `titleVi`/`titleEn`/`definitionVi`/`definitionEn`) cho topicId tồn tại, không tự dịch, không tạo mới; một commit = một Undo, lỗi một item → không commit phần nào; trần = trần v1 (20 items, 140 ký tự text, 2.000 ký tự definition/ngôn ngữ). configure chỉ dùng field thật: pomodoro `workMin` 10–50/`breakMin` 1–15/`sound`/`vibrate` (engine.ts), toggle gói qua `kwanmind.features.v1` (ids `pomodoro`/`tts`/`due-reminders` trong registry), nhắc hạn qua `kwanmind.duereminders.v1 {enabled}`; ngoài khoảng → `ok:false` (không clamp); đổi settings pomodoro khi gói pomodoro đã load/open → từ chối vì controller cache settings trong bộ nhớ (ghi ngoài sẽ bị ghi đè và lệch panel đang mở) — đóng gói pomodoro rồi gọi lại. Đăng ký cùng toggle `kwanmind.webmcp.v1` mặc định tắt như các tool trước.

4b. **Lát D gốc (đối chiếu trước khi triển khai):** `configure_study_session` map sang setting thật từng gói — pomodoro `workMin` chỉ 10–50 + `breakMin` theo `WORK_MIN/WORK_MAX/BREAK_MIN/BREAK_MAX` trong `src/features/pomodoro/engine.ts` (brief nháp 5–180 là sai với code thật), bật/tắt gói qua đúng khóa `kwanmind.features.v1`, nhắc hạn qua `kwanmind.duereminders.v1 {enabled}`; giọng đọc (tts) không có setting bật/tắt bền vững riêng ngoài việc bật gói trong registry. Không invent trường "focusMinutes 5–180" hay "nhạc nền" (chưa có trong model/pomodoro hiện tại).

## Câu hỏi mở (chưa chốt — không invent)

- Chrome WebMCP hiện ship `document.modelContext` hay còn ở sau flag/`navigator.modelContext` tùy kênh; implementer lát A phải ghi nhận kênh đã verify trong PR của lát đó và giữ feature-detect phủ cả hai. Tài liệu đối chiếu: spec/repo W3C WebMCP và hướng dẫn Chrome WebMCP (best practices, secure tools).
- Có cho `get_mindmap_context` trả cờ media (`hasImage`/`hasAttachments`) ở v1 không, hay bỏ qua hoàn toàn tới khi có nhu cầu thật — mặc định của ADR này: bỏ qua (ít giá trị cho agent, dễ suy diễn sai là có URL).
- Ngưỡng trần node của `get_mindmap_context` (đề xuất 300) cần số đo trên Bản đồ lớn thật trước khi chốt cứng.

Trạng thái: đề xuất (PO/thiết kế, chưa code). Liên quan: ADR 0014/0015/0017 (trợ lý), ADR 0025 (khóa sửa), ADR 0027 (gói lazy), ADR 0038/0042 (media ref), ADR 0045 (hạn Việc), ADR 0047 (giọng đọc), ADR 0048 (outline).
