# Kwanmind product spec

Settled in the grill-with-docs session of 2026-12-07, from the research in
`docs/research/simplemind-vs-ithoughts-features.md` and
`docs/research/user-feedback-and-needs.md`. Decisions Q1–Q12 below are
numbered as asked during the session.

## Who it is for (Q1)

Người Việt mới vẽ bản đồ lần đầu: học sinh, sinh viên, người đi làm.
The bilingual File bản đồ format (ADR 0003) stays as content, not as the
audience lock-in. Still the reference apps: SimpleMind is the living
competitor; iThoughts ceased trading in January 2024.

## Money (Q2, Q12)

- Core features are free, permanently — including checkboxes and
  cross-links, which SimpleMind keeps behind Pro.
- Nothing is sold until sync ships. The price is set then.
- When money arrives it is one price, one time, every device. No
  subscription, no per-platform re-payment — the most repeated complaint
  against both reference apps.

## Sync (Q3, Q10 → ADR 0006)

Open and save the File bản đồ inside a folder in the person's own cloud
storage (their Dropbox/Google Drive/iCloud), not on a Kwanmind server.
No account. A Worker-based sync is deferred and only revisited if the
folder path fails on mobile browsers.

## Feature order (Q6–Q9, proposed sequence in Q13)

1. **Thư viện** — many maps: create, rename, delete, switch. Today there
   is exactly one map; this is the most basic missing piece.
2. **Studio state deepening + one theme module** — the architecture
   groundwork (report candidate 1 and 2) so features below land in a
   testable place.
3. **Drag to reorder siblings** in Bố cục tự động.
4. **Export PNG**, then PDF. JSON stays the File bản đồ.
5. **Biểu tượng** — a small built-in set of marks attachable to a topic.
6. **Pinch zoom.**
7. **Lasso multi-select** (rubber-band selection).
8. **Sync** per ADR 0006, and set the one-time price at that point.

## Not now

- Import from other apps (OPML or anything else). Note: an earlier
  research line calling `.itmz` a SimpleMind file was wrong; the format
  question is parked entirely, not just that extension.
- iThoughts-style task fields (start/due dates, priority, effort/cost).
  A checkbox and Tiến độ are enough for this audience.
- Real-time collaboration. Neither reference app has it; shared files
  are one-editor-at-a-time.
- Photo attachments on topics (Biểu tượng comes first).
- Selling anything before sync.

## Architecture decisions carried in

- Pure map rules stay in `src/lib/mindmap.ts` behind the same interface
  (ADR 0004); the studio-state deepening adds composite operations
  (selection fallback after delete, split-topic, drop-to-reparent,
  undo/redo) behind its own small interface, unit-tested at that seam.
- One theme module owns the storage key, the pre-paint init script, and
  theme applying; layout and studio both call it.

## Layout v2 (grill 2026-12-07, mockup `docs/mockup/layout-refactor.html`)

Canvas-first hierarchy; behavior and labels otherwise frozen.

- Top: one slim header row (brand, Bản đồ/Dàn ý, Thư viện, JSON, theme,
  VI/EN), then one thin tools row (layout mode, canvas style, tagline,
  Ngăn chi tiết toggle). The big hero title goes away.
- Thư viện opens as a small popover under its button — canvas does not
  move down.
- Node actions stay above the canvas, grouped with separators, really
  disabled when not applicable, horizontally scrollable when narrow,
  minimum ~40px hit height.
- Ngăn chi tiết defaults to closed on every width, so the map opens
  full-width like a chartboard — brainstorm first, chrome on demand.
  The toggle opens it at 300px on wide screens or as a right drawer
  below 900px (preference remembered).
- Bottom dock stays floating and centered, compact at narrow widths.
