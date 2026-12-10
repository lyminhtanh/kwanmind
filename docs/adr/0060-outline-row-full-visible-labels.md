# ADR 0060 — Outline row: full visible labels (amends ADR 0049, ADR 0056)

Status: accepted. Amends ADR 0049 §1–3 (short visible labels → full visible
labels; full `title`/`aria-label` kept, so they may now duplicate the visible
text) and ADR 0056 §1 ("Lên/Xuống" → "Chuyển lên/xuống"). Number continues
after 0059 (taken by the layout-labels ADR after 0058); this repo already
carries duplicate ADR numbers (0048/0049/0055/0056) — noted, not renumbered.

## Context

PO feedback rounds with new/older virtual users: the selected outline row
showed abbreviated labels (`⤢ Bản đồ`, `＋ Con`, `＋ Cùng cấp`, `↪ Thụt`,
`↩ Lùi`, `↑ Lên`/`↓ Xuống`, grip `⋮⋮ Kéo`) while only `title`/`aria-label`
carried the full sentence. Screen text must not be the abbreviated variant.

## Decision

Visible = full label, in the outline row and on the canvas floatbar/dock
when text labels show (one verb, two surfaces):

| Action | VI | EN |
|---|---|---|
| Go to Map | `⤢ Tới Bản đồ` | `⤢ Go to Map` |
| Add child | `＋ Thêm Chủ đề con` | `＋ Add child topic` |
| Add same-level | `＋ Thêm dòng ngang hàng` | `＋ Add same-level topic` |
| Indent | `↪ Thụt cấp` | `↪ Indent` |
| Outdent | `↩ Lùi cấp` | `↩ Outdent` |
| Move up / down | `↑ Chuyển lên` / `↓ Chuyển xuống` | `↑ Move up` / `↓ Move down` |
| Drag grip | `⋮⋮ Kéo để chuyển thứ tự` | `⋮⋮ Drag to reorder` |

- All buttons stay ≥48×48px (ADR 0056/0058); never shrink text to fit one
  line. When the row cannot fit the cluster beside the topic text (in
  practice ≤480px, or a long topic name), `.km-ol-actions` wraps to a second
  line inside the same row (`flex-wrap`, full row width) — no horizontal
  scroll, no overlap with topic text, no hidden labels. Wide desktop keeps
  the right-side position when it fits. No new hard px breakpoint: actual
  row overflow is the signal.
- Floatbar/dock text labels use `＋ Thêm Chủ đề con` / `＋ Thêm dòng ngang hàng`
  (replacing `floatChild`/`floatSibling` short forms). Where narrow widths
  hide text labels per ADR 0056-desktop-labels, the ⋯ menu remains the
  full-text entry — no third abbreviated variant.
- Palette, node ⋯ menu and Shortcuts already used full forms; stale short
  citations updated (Shortcuts touch hint "Nút ＋ Thêm dòng ngang hàng", filtered
  banner "thêm Chủ đề/thụt cấp/kéo để chuyển thứ tự", grip hint
  "↑ Chuyển lên / ↓ Chuyển xuống").

## Rejected

Shrinking text to keep one line; icon-only + tooltip; keeping abbreviated
labels at narrow widths (every width needs a full-text entry).

## Verification

E2E at 360px: all 7 row buttons visible, none clipped, none overlapping the
topic text; strings VI/EN match the table above; GLOSSARY "Dàn ý" updated.
