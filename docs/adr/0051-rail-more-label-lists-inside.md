# Rail "Mở rộng thêm" label lists what is inside (amends ADR 0050 header summary)

Status: accepted (PO decision; implemented with this ADR) — amends ADR 0050, does not replace it.

## Context
PO round 5 §2: a user looking for "đổi icon ở đâu?" cannot tell from a collapsed
"Mở rộng thêm" (even with a count) that Biểu tượng sits inside. ADR 0050 only
specified the `Đã có: …` summary for topics that already carry decoration; it did
not say what the collapsed button says when nothing is set yet.

## Decision
1. When collapsed, the toggle label lists the capability: `Mở rộng thêm: <available
   items>` (VI) / `Show more: <available items>` (EN), using glossary-locked item
   labels in group order (Biểu tượng → Hình dạng → Nhãn màu → Ảnh trong node →
   File đính kèm → Liên kết ngoài). Only items actually available for the current
   Chủ đề are listed (same render conditions as inside; root Chủ đề has no
   Biểu tượng; `locked` does not change availability). A count-only label is rejected.
2. `Đã có: …` keeps its distinct meaning — decoration already set on this Chủ đề —
   stays a separate part of the header, and never triggers auto-expand. When
   nothing is set, no `Đã có:` appears.
3. When expanded, the label shrinks back to `Mở rộng thêm` (plus `Đã có: …` if any);
   `aria-expanded`/`aria-controls` unchanged; no repetition of the item list.
4. The reassurance line gains one clause, device-local wording only:
   VI "Trạng thái mở/đóng được nhớ trên máy này." / EN "The open/closed state is
   remembered on this device." No new UI block.
5. No auto-expand on first visit or when decoration exists; default stays collapsed.
6. Storage unchanged: `kwanmind.railMore` in `localStorage`, per device/browser,
   for every Chủ đề; never in `MapState`/map file. No data-format change.
7. Toggle stays ≥48px; the long label may wrap — never ellipsis-truncated.

## Consequences
- "Inside has what" (capability) and "this topic already has what" (state) read as
  two separable lists in one header; neither can be confused for the other.
- Cost: one new string `moreInside` (VI+EN) and a derived availability list reusing
  existing render conditions; e2e covers closed-label listing + no `Đã có:` when
  unset + hint copy, open label shrinking, and ≥48px height.
