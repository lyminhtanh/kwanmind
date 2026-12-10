# ADR 0077: Direct entries for buried features

Status: Accepted. Amends ADR 0062 (§Ngăn chi tiết study toggles stay in the panel; the ⋯ menu gains a direct read-aloud action) and ADR 0063 (collapsed decoration groups gain an always-visible one-line description).

## Decision

1. The two collapsed decoration groups in the Ngăn chi tiết ("Kiểu hiện" / "Ảnh & liên kết") each show a plain one-line description of their contents directly under the group toggle, visible while collapsed, so nobody has to open a group to learn what is inside.
2. The ⋯ menu gains a direct "Đọc to Chủ đề đang chọn" entry (in "Làm với Bản đồ này", after the study signpost row): it enables/loads the TTS package if needed and immediately reads the selected topic, instead of only pointing at the panel.
3. The header gains a theme quick-toggle showing the current gam màu (Tự động/Sáng/Tối/Tương phản); tapping cycles to the next. The full picker stays on the Display page of ⋯.

## Consequences

Good features are reachable from the surface where they are used (1–2 taps) instead of three taps deep or hidden behind an abstract collapsed group. Timer/due toggles remain per-topic panel toggles per ADR 0062; only read-aloud, an action on the current selection, becomes a direct menu command.
