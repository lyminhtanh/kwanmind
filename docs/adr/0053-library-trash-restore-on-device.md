# Xóa Bản đồ ở Thư viện chuyển vào Thùng rác trên máy 30 ngày; file mây và Lịch sử chỉ bị hủy khi Xóa hẳn (extends ADR 0012, 0041)

Status: accepted (PO decision; implemented with this ADR) — extends ADR 0012 and ADR 0041, does not supersede them; ADR 0020 unchanged.

## Context

PO round 7: deleting a Bản đồ in Thư viện used `window.confirm("Xóa bản đồ này? Hành động này không hoàn lại.")` then hard-filtered the entry; no trash, no Undo near the action. Session undo (ADR 0041) does not cover library deletion. `deleteCloudLink` ran at delete time, so even a later restore would lose the cloud path; `kwanmind.history.v1:<id>` was never removed (orphan leak).

## Decision

1. **Soft-delete on device:** Xóa sets `trashedAt` on the entry inside the same `LibraryState` (localStorage key `kwanmind.maps.v2`) — no separate key, so restore/purge stay atomic with the library. Trashed entries are filtered from normal lists, search, colour filter, counts, and activation (`liveEntries`/`trashedEntries` in `src/lib/mindmap.ts`).
2. **30 days:** `TRASH_RETENTION_MS`; on app open `purgeExpiredTrash` hard-removes expired entries together with their history key and cloud link.
3. **Two visible ways back:** (a) toast right after Xóa — “Đã chuyển X vào Thùng rác” + Hoàn tác button (text, ≥48px); (b) a “Thùng rác” section in Thư viện listing name + trashed date, each row with Khôi phục and Xóa hẳn text buttons ≥48px. Neither hides behind ⋯.
4. **Two danger levels:** Xóa confirms “Chuyển ‘X’ vào Thùng rác? Khôi phục được trong 30 ngày.” Only Xóa hẳn confirms “không khôi phục được nữa”, naming the Bản đồ.
5. **Restore:** same `id`/name, back to its old folder if it still exists else root; never auto-opens the map.
6. **Floor:** at least one live Bản đồ always exists. Trashing the only live map makes the app create a fresh blank as the open map; the trashed map restores normally. Hard purge of a live entry is refused when it is the last live one.
7. **Cloud/Drive (amends ADR 0012 at one point):** the cloud-link record is kept while trashed; `deleteCloudLink` moves from Xóa to Xóa hẳn/expiry. The real cloud file is never deleted by the app. On restore the link is intact; if the cloud file changed meanwhile, the next save follows the existing ADR 0012 flow (trace compare, last-save-wins, no merge). Importing the same cloud file again while the old entry is trashed creates an independent entry.
8. **History (amends ADR 0041 at one point):** `kwanmind.history.v1:<id>` is kept while trashed (restore brings history back) and removed at Xóa hẳn/expiry — fixing the orphan leak.
9. **Folders:** not trashed (ADR 0020 kept — maps return to root, never deleted); the folder-delete confirm now states the count of maps returning to root.

Out of scope: trash for topics inside an open map (60-step undo covers it), folder restore, cross-device trash sync.

## Rejected

- Separate trash storage key: split-brain risk on partial failure; same-key soft-delete is atomic.
- Indefinite retention: localStorage quota (~5 MB/map) and privacy — content the user “deleted” must not linger forever.
- Keeping the old “không hoàn lại” confirm for plain Xóa: conflates the two danger levels PO flagged.

## Consequences

- Pure helpers in `src/lib/mindmap.ts` next to `removeLibraryEntry`: `trashLibraryEntry`, `restoreLibraryEntry`, `purgeExpiredTrash`, `liveEntries`, `trashedEntries`; `activeEntry`/`setActiveLibraryEntry` skip trashed entries. Unit tests in `mindmap.test.mjs`; e2e in `e2e/map-trash.spec.ts`.
- New VI/EN strings (`trash`, `restoreMap`, `deleteForever`, confirms, toasts). No File bản đồ format change (ADR 0003 untouched).

## Amendment — trash visibility (PO round 10)

Decision 3 only said "a 'Thùng rác' section in Thư viện"; placement and badge/hint were unspecified. Amendments:

- **(a)** Thùng rác is its own full-width row (≥48px, same position on mobile) immediately below the `Bản đồ mới` / `Từ mẫu` create row and above the map list — always visible even when empty; the count badge pill shows only when n>0 and counts all trashed entries unfiltered by search/colour filter. The old button at the bottom of the panel is removed; no icon-only entry point.
- **(b)** The expanded section always carries the 30-day hint (empty state explains the 30-day self-deletion in one line); each trashed row shows days remaining ("còn X ngày") next to its deletion date.

Core decisions above (same-key soft-delete, 30 days, toast Hoàn tác as second path, two danger levels) are unchanged.
