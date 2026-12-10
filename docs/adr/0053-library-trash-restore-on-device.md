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

## Amendment — PO, feedback người dùng cuối ảo lần 12: chống bấm nhầm Xóa hẳn

ADR 0054 đã tách Xóa hẳn xuống hàng riêng cách ≥16px, nhưng phiên lần 12 vẫn ghi “nằm ngay dưới Khôi phục, bấm nhầm vẫn sợ”. Nay chốt: (1) Xóa hẳn đặt cuối hàng Thùng rác, sau đường kẻ, cách ≥24px, nút chữ màu `var(--danger)` ≥48px kèm biểu tượng thùng rác, không đổ nền (contrast chữ trên nền thật đã đo ≥7:1 ở light/dark/contrast — ADR 0042); (2) bỏ `window.confirm` cho Xóa hẳn, thay bằng xác nhận hai bước trong hàng với focus mặc định vào nút “Giữ lại” và nút Xóa hẳn lần hai ở vị trí thấp nhất khối — không gõ tên, không ấn giữ; phím Esc hủy; (3) thêm dòng “Không cần xóa ngay — qua ngày hết hạn, app tự xóa.” dưới nút; (4) mobile xếp dọc toàn bộ, nút nguy hiểm cuối chuỗi thao tác. Hàm ý dev: state mở xác nhận theo từng entry trong `LibraryPanel`, thêm chuỗi VI/EN, cập nhật e2e `map-trash.spec.ts` (bấm hai lần mới xóa, Esc hủy). Các điều 1–9 còn lại giữ nguyên.

## Amendment — trash visibility (PO round 10)

Decision 3 only said "a 'Thùng rác' section in Thư viện"; placement and badge/hint were unspecified. Amendments:

- **(a)** Thùng rác is its own full-width row (≥48px, same position on mobile) immediately below the `Bản đồ mới` / `Từ mẫu` create row and above the map list — always visible even when empty; the count badge pill shows only when n>0 and counts all trashed entries unfiltered by search/colour filter. The old button at the bottom of the panel is removed; no icon-only entry point.
- **(b)** The expanded section always carries the 30-day hint (empty state explains the 30-day self-deletion in one line); each trashed row shows days remaining ("còn X ngày") next to its deletion date.

Core decisions above (same-key soft-delete, 30 days, toast Hoàn tác as second path, two danger levels) are unchanged.

## Amendment — expiring-soon signalling (PO vòng 4, luồng 10, điểm 4)

Rows with ≤7 days left (from `trashedAt + TRASH_RETENTION_MS`) carry a `⚠ Sắp hết hạn` label in `var(--danger)` bold, and trashed rows are listed soonest-expiry first, so a map with 2 days left no longer reads like one with 29. Expiry/purge logic unchanged.

## Amendment — restore expiring-soon in bulk (EU vòng 5, luồng 10, điểm 1)

Thùng rác có "Dọn hết" nhưng Khôi phục chỉ từng Bản đồ, nên Bản đồ còn 2 ngày dễ bị bỏ quên tới hết hạn. Thêm nút chữ "Khôi phục tất cả Bản đồ sắp hết hạn (≤7 ngày)" ở đầu mục Thùng rác, chỉ hiện khi có ≥1 entry còn ≤7 ngày (`TRASH_EXPIRING_SOON_MS`, cùng ngưỡng nhãn "Sắp hết hạn"). Bấm mở xác nhận một bước ngắn trong khối (focus "Giữ lại", Esc hủy, không gõ tên) nêu số Bản đồ sẽ khôi phục và nói rõ các Bản đồ còn lại không đổi; xác nhận gọi `restoreExpiringTrash` — một lần biến đổi `LibraryState` duy nhất (một commit/persist), áp đúng quy tắc `restoreLibraryEntry` cho từng Bản đồ (giữ id/tên/lịch sử/liên kết mây, thư mục cũ nếu còn không thì gốc, không tự mở). Các quyết định 1–9 và amendment trước giữ nguyên.
