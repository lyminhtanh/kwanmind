---
status: accepted
---

# 0046 — Starter-map templates ship as bundled JSON data, lazy-loaded per template

Kwanmind's entry point for a new map is a gallery of **Bản đồ khởi đầu** (starter maps), like MindNode's sample-document gallery: a learner picks a mẫu (template), gets an editable copy, and never starts from a blank canvas. MindNode ships these as downloadable `.mindnode`/zip files with preview images (mindnode.com/gallery). KwanTalk is a web app that must work offline from first load and follow the feature-package pattern (ADR 0027/0040: dynamic-import loaders behind a registry, ADR 0017: flows load only when triggered), so the packaging differs even though the gallery shape is borrowed.

## Decisions

- **Format: JSON node trees, not files.** A mẫu is data — a versioned node tree (`id`, `title`, `children`, optional `note`) plus `id`, `version`, `name {vi,en}`, `nodeCount`. No binary `.mindnode` files, no zips, no preview PNGs. The gallery preview is rendered live from the tree (mini layout), so a mẫu costs no image bytes and a preview can never drift from the data.
- **Packaging: embedded index, lazy bodies.** A tiny manifest (id, names, nodeCount — a few hundred bytes for 6–8 mẫu) is statically imported so the gallery lists instantly, offline, on first paint — the same reason **Bài mẫu** is built in code (`src/lib/lessons.ts`, `buildSampleLesson`) rather than fetched. Each full template body loads on tap via a dynamic `import()` per template (the registry loader shape of ADR 0027/0040 (Pomodoro `FEATURES` registry)), so learners who never open the gallery never pay for the bodies.
- **Size budget.** One mẫu at 3 levels, 5–7 branches, ~30 nodes is ~0.7 kB raw / ~0.2 kB gzip (measured on a representative tree); an 8-mẫu catalogue is ≈2 kB gzip of bodies plus <1 kB of index. Against ADR 0017's accepted 275 kB gzip for the assistant's state machine, templates are free — the binding constraint is catalogue discipline, not gzip: **cap v1 at 8 mẫu, ≤40 nodes each, budget 5 kB gzip total bodies; breach means splitting the catalogue, not embedding.**
- **Applying a mẫu is a copy, then an ordinary map.** Applying mints fresh node ids (the `buildSampleLesson` precedent), drops nothing the learner owns, and the result is a normal Bản đồ in the Thư viện — no `template` flag is kept on the copy, so later edits never consult the mẫu again. Upgrading a mẫu later therefore never touches existing maps.
- **From the assistant (smart-hint/wizard path).** Per ADR 0016/0017, the trợ lý may *suggest* a mẫu and show a confirm card, but applying still needs the learner's tap; the state machine owns the suggestion flow, and the mẫu registry is read-only data it points at — no new side-effect surface.

## V1 catalogue (8)

| Mẫu | MindNode analogue | Shape |
|---|---|---|
| Trống có gợi ý | brainstorm starter | centre + 6 empty branch prompts |
| Kế hoạch tuần | Weekly Goal Planning / My Week | Mục tiêu / Ngày / Việc cần làm / Ghi chú |
| Danh sách việc (Checklist) | Basic Checklist | Việc chính → bước con |
| Dự án | Product Launch | Mục tiêu / Các phần việc / Lịch / Rủi ro |
| Học một chủ đề | knowledge outline (Micronutrients) | Khái niệm chính → định nghĩa, ví dụ, câu hỏi |
| Sự kiện | Dinner Party / Christmas Planning | Việc chuẩn bị theo mốc thời gian |
| So sánh / Quyết định | pros-cons outline | Lựa chọn A / B → ưu, nhược, kết luận |
| Trống thuần | blank document | centre node only |

## Consequences

- New mẫu = one new JSON file + one manifest line + one dynamic-import entry; no registry entry in `src/lib/features/registry.ts` is needed unless templates gain a toggle (the ADR 0027/0040 loader shape is reused, not duplicated). The gallery opens from the Thư viện drawer ("Từ mẫu" beside "Bản đồ mới"); applying a mẫu goes through the existing Library create path and mints a new ordinary entry — it never overwrites the active map.
- Templates version independently (`template.version`); a mẫu edit ships as a new body, existing maps unaffected.
- If the catalogue grows past the budget (e.g. community-shared mẫu), bodies move to the learner's own Worker/feed-style fetch (ADR 0012 precedent) — that is a later ADR, triggered by share, not by size alone.
- Gallery UI must use design tokens only (brand.ts), like every Thư viện surface; node colours inside a mẫu are data, rendered through tokens at apply time.
