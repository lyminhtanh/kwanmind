# 0079 — JSON file import confirms and names the recovery path; file inputs release the picked file

Status: accepted (end-user round 2, batch 16; amends ADR 0073 decision 3)

## Context

ADR 0073 decision 3 already routed both paste-box import (`onImport` → `doImport`) and
file import (`onIoFile` → `doImport`) through the same `importConfirm` dialog
(`mindmap-studio.tsx`), with Replace / Add-as-new / Cancel. Two gaps remained, reported
in end-user round 2 batch 16:

1. The confirm text (`impConfirm`, `strings.ts`) said the current map "stays in the
   Library if you choose Add as a new map" but never said what happens to the old map
   when you choose Replace — so the file path still *felt* like a silent overwrite.
   In fact Replace is one `commitMap` step (`studio.ts` `pushUndo`), so the previous
   map is one Undo away in Lịch sử thay đổi (Change history).
2. No e2e covered the file-picker path (only the paste path, ADR 0073.3 test), so the
   shared `filePicker` reset (`e.target.value = ""` in `JsonPanel.tsx`, the same helper
   OPML uses) had no regression guard: if the reset were lost, re-picking the same
   `.json` file a second time would silently do nothing.

## Decision

1. **Confirm text names the recovery path** (VI+EN, `impConfirm`): "Nếu chọn Thay, bản
   cũ vẫn còn ở Lịch sử thay đổi — một lần Hoàn tác (⌘Z) sẽ quay lại. Nếu chọn Thêm như
   bản đồ mới, bản hiện tại giữ nguyên trong Thư viện." / the English equivalent. The
   post-replace notice appends `impReplacedUndo` (" Bản cũ vẫn còn ở Lịch sử thay đổi —
   Hoàn tác (⌘Z) để quay lại.") so the recovery route is visible after the fact too.
   Buttons and the Add-as-new choice are unchanged from ADR 0073.3; JSON and OPML keep
   one mental model (OPML always adds a new map, JSON asks first).
2. **File inputs reset their value** via the shared `filePicker` helper in
   `JsonPanel.tsx` (`e.target.value = ""` after pick — already shared with OPML; this
   ADR records it as the required behaviour for every file input in the panel,
   including the external-AI `.json` input which already resets the same way). A test
   asserts the input value is empty after a pick and that picking the same file again
   re-opens the confirm.
3. **Guide wording** (`passages.ts`, "map-file" passage) updated in VI+EN to describe
   the confirm + history recovery instead of advising a manual backup export first.

## Consequences

- No behaviour change beyond wording: Replace remains one undoable `commitMap`;
  Add-as-new and Cancel paths untouched. No format change, no new dependency.
- E2e: new file-path test in `e2e/destructive-safety.spec.ts` (confirm visible with
  history wording → cancel leaves map intact → input value released → same file
  re-picked reopens confirm → Replace shows the Undo notice → one Undo restores).
- Locked sessions unchanged.
