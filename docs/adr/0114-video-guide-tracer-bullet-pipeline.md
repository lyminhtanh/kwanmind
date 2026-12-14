# ADR 0114 — Video hướng dẫn "tạo Bản đồ đầu tiên": pipeline ngoài app, Remotion 16:9

- Status: Accepted (tracer bullet)
- Date: 2026-12-14

## Context

Kwanmind cần video hướng dẫn flow tạo Bản đồ đầu tiên cho người mới. Khuôn đã
chốt ở KwanTalk PR #241 và bản v2 16:9 (subtitle ngoài vùng app): pipeline
Playwright quay UI thật → edge-tts vi neural → Remotion dựng cảnh cuối,
1920x1080@30fps, phụ đề nằm NGOÀI vùng app (vùng app pillarbox 499px bên
trái, phụ đề ở panel phải), mỗi cảnh có khung sáng khoanh nút thao tác.

## Decision

1. Pipeline là tool NGOÀI app: `tools/video-pipeline/` trong repo Kwanmind,
   không vào bundle người dùng, không import vào `src/`.
2. Kế thừa khuôn KwanTalk v2 (LangGraph: validate → script → human_review
   interrupt → capture → TTS/captions → Remotion render → verify ffprobe
   1920x1080), adapt seed/capture/scenes cho flow Kwanmind:
   mở app (bản đồ mẫu đang học, seed data thật trước khi quay, không màn
   hình trống) → Thư viện → "＋ Bản đồ mới" → sửa nút gốc → "Thêm Chủ đề
   con" → đổi tên trên topbar → chip trạng thái đã lưu.
3. Seed deterministic qua localStorage `kwanmind.maps.v2` (LibraryState) +
   `kwanmind.uiLang=vi` + welcome dismissed — đúng shape app đọc thật
   (`src/components/studio/storage.ts`).
4. Giọng edge-tts `vi-VN-HoaiMyNeural` (nếm qua `VIDEO_TTS_VOICE`); espeak
   chỉ là fallback tay. Output mẫu ở `out/` gitignored; chỉ commit
   code + ADR + test.
5. Remotion là source-available (Remotion License): tooling nội bộ, không
   ship runtime cho người dùng cuối.

## Consequences

- Video mẫu render được bằng tay trên máy dev; CI không chạy pipeline
  (quay UI cần dev server + browser).
- Đổi selector UI trong app thì capture phải cập nhật theo (đã neo vào
  data-testid/role đã có trong e2e của app).
- Thêm video mới = thêm scenes mới trong `graph.py` DEFAULT_SCENES,
  không sửa engine.
