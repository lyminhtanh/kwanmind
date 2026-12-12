# Barrel `src/lib/mindmap.ts` — inventory re-export còn lại trên `main` (cập nhật lần 2)

Ngày lập lại: 2026-12-12. Cơ sở: `origin/main` = `7dea797` (Merge [PR #456](https://github.com/lyminhtanh/kwanmind/pull/456) "cut fit group"), sau khi inventory lần 1 ([PR #453](https://github.com/lyminhtanh/kwanmind/pull/453), MERGED 2026-12-12, merge-commit `a0a72d8`) là file này trên `main` — bản này cập nhật tại chỗ file đó, không tạo file mới. Kể từ lần 1 đã merge thêm: [PR #454](https://github.com/lyminhtanh/kwanmind/pull/454) (node-size), [PR #456](https://github.com/lyminhtanh/kwanmind/pull/456) (fit), và các lát tree/sample/node-media/topic-color (nên `tree.ts`/`types.ts` consumer qua barrel giảm mạnh so với lần 1). Thuật ngữ theo `GLOSSARY.md` (Chủ đề, Bản đồ, File bản đồ, Hạn…).

## Trạng thái PR đang mở (chưa merge — không tính là đã cắt)

| PR | Trạng thái (kiểm 2026-12-12) | Nhánh / nội dung | Symbol sẽ bớt khỏi barrel nếu merge nguyên vẹn |
|---|---|---|---|
| [PR #457](https://github.com/lyminhtanh/kwanmind/pull/457) | OPEN | `refactor/0097-l3-zero-consumer` — chỉ sửa `src/lib/mindmap.ts` | 12: `patch`, `stackRootLayouts`, `flattenOutline`, `LIBRARY_SEARCH_MAX_RESULTS`, `librarySearchRank`, `normalizeLayoutMode`, `topicSize`, `ROOT_LAYOUT_GAP`, `LayoutMode`, `radialLayoutOne`, `RADIAL_RING_GAP`, `radialLayout` (+ `TopicIconId`, `serializeMindmap` theo diff) |
| [PR #459](https://github.com/lyminhtanh/kwanmind/pull/459) | OPEN | `refactor/0097-l3-parse` — 23 file | 6 nhóm `parse.ts`: `INVALID_MAP_JSON_MESSAGE`, `extractJsonText`, `normalizeExternalUrl`, `parseMindmap`, `parseMindmapDetailed`, `parseMindmapTextDetailed` |
| [PR #461](https://github.com/lyminhtanh/kwanmind/pull/461) | OPEN | `refactor/0097-l3-layouts` — 13 file | 6: `autoLayout`, `autoLayoutOne`, `balancedLayout`, `balancedLayoutOne`, `topDownLayout`, `topDownLayoutOne` |

Cả ba đều **chưa merge** tại thời điểm lập bản này; inventory dưới đây là trạng thái `origin/main` hiện tại (chưa trừ các PR này). Nếu cả ba merge nguyên vẹn, barrel còn lại: `types.ts` (15) + `tree.ts` (8) + `library.ts` (1) = 24 symbol re-export (xem mục "sau 3 PR mở").

Phương pháp: parse mọi `export {…} from "./<file>"` / `export type {…}` và `export {…}` không `from` (tên đã import ở đầu `mindmap.ts`) trên `origin/main`; consumer = `import {…} from "…/mindmap(.ts)"` trong `src/` (gồm test `.mjs` và import ngược từ `src/lib/*`), grep thật trên worktree tại `7dea797`.

**Tổng trên `main` hiện tại: 50 symbol re-export từ 15 file nguồn; 39 export còn ĐỊNH NGHĨA TRỰC TIẾP trong `mindmap.ts` (không phải re-export, mục cuối).** (Lần 1: 118 symbol / 20 file — đã cắt 68 symbol qua #454/#456 và các lát trung gian.)

## Bảng nhóm theo file nguồn thật

| # | File nguồn thật | Số symbol | Symbol | Số file consumer qua barrel | Ghi chú consumer |
|---|---|---:|---|---:|---|
| 1 | `./types.ts` | 15 | `CrossLink`, `LangMap`, `MapState`, `MindmapFile`, `NodeRole`, `SkippedExternalLink`, `SkippedIcon`, `SkippedImage`, `SkippedShape`, `SkippedTopicColor`, `TOPIC_SHAPE_IDS`, `Topic`, `TopicInput`, `TopicInputAttachment`, `TopicShape` | 16 | `MapState` 14 file, `Topic` 4, `TopicShape` 2, `TOPIC_SHAPE_IDS` 1 (`ShapePicker.tsx`); 11 symbol còn lại 0 consumer qua barrel |
| 2 | `./tree.ts` | 8 | `childrenOf`, `cloneState`, `descendantsOf`, `getTopic`, `hiddenDescendantCount`, `rootsOf`, `topicSubtreeText`, `treeNavTarget` | 2 | Chỉ `src/lib/export-image.ts`, `src/lib/export-pdf.ts` (`childrenOf`, `getTopic`) — phần lớn consumer cũ đã chuyển sang import trực tiếp `./tree.ts` |
| 3 | `./parse.ts` | 6 | `INVALID_MAP_JSON_MESSAGE`, `extractJsonText`, `normalizeExternalUrl`, `parseMindmap`, `parseMindmapDetailed`, `parseMindmapTextDetailed` | 22 | Xem [PR #459](https://github.com/lyminhtanh/kwanmind/pull/459) (đang mở, chưa merge) |
| 4 | `./layout-mode.ts` | 4 | `LayoutMode`, `ROOT_LAYOUT_GAP`, `normalizeLayoutMode`, `topicSize` | 0 | Xem [PR #457](https://github.com/lyminhtanh/kwanmind/pull/457) |
| 5 | `./radial-layout.ts` | 3 | `RADIAL_RING_GAP`, `radialLayout`, `radialLayoutOne` | 0 | Xem [PR #457](https://github.com/lyminhtanh/kwanmind/pull/457) |
| 6 | `./auto-layout.ts` | 2 | `autoLayout`, `autoLayoutOne` | 10 | `autoLayout`: `mindmap-studio.tsx`, `opml.ts` + 8 test; xem [PR #461](https://github.com/lyminhtanh/kwanmind/pull/461) |
| 7 | `./balanced-layout.ts` | 2 | `balancedLayout`, `balancedLayoutOne` | 6 | `balancedLayout`: `mindmap-studio.tsx` + 5 test; xem [PR #461](https://github.com/lyminhtanh/kwanmind/pull/461) |
| 8 | `./topdown-layout.ts` | 2 | `topDownLayout`, `topDownLayoutOne` | 6 | `topDownLayout`: `mindmap-studio.tsx` + 5 test; xem [PR #461](https://github.com/lyminhtanh/kwanmind/pull/461) |
| 9 | `./library-search.ts` | 2 | `LIBRARY_SEARCH_MAX_RESULTS`, `librarySearchRank` | 0 | Xem [PR #457](https://github.com/lyminhtanh/kwanmind/pull/457) |
| 10 | `./library.ts` | 1 | `LibraryState` | 6 | `mindmap-studio.tsx`, `LibraryPanel.tsx`, `storage.ts`, `useCloudLink.ts`, `useSharedMap.ts`, `useTemplates.ts` |
| 11 | `./serialize.ts` | 1 | `serializeMindmap` | 0 | (diff [PR #457](https://github.com/lyminhtanh/kwanmind/pull/457) cũng gỡ dòng này) |
| 12 | `./patch.ts` | 1 | `patch` | 0 | Xem [PR #457](https://github.com/lyminhtanh/kwanmind/pull/457) |
| 13 | `./stack-layout.ts` | 1 | `stackRootLayouts` | 0 | Xem [PR #457](https://github.com/lyminhtanh/kwanmind/pull/457) |
| 14 | `./outline-flatten.ts` | 1 | `flattenOutline` | 0 | Xem [PR #457](https://github.com/lyminhtanh/kwanmind/pull/457) |
| 15 | `./topic-icon-paths.ts` | 1 | `TopicIconId` | 0 | (diff [PR #457](https://github.com/lyminhtanh/kwanmind/pull/457) cũng gỡ dòng này) |

## Chi tiết consumer theo symbol (chỉ symbol re-export, chỉ liệt kê symbol có ≥1 consumer qua barrel)

- `MapState` (`types.ts`): `mindmap-studio.tsx`, `node-drag.ts`, `studio/JsonPanel.tsx`, `studio/OutlineView.tsx`, `studio/storage.ts`, `studio/useCloudLink.ts`, `studio/useCreateShareLink.ts`, `studio/useGuideFlow.ts`, `studio/useLibrarySession.ts`, `studio/usePresentation.ts`, `studio/useSharedMap.ts`, `studio/useTemplates.ts`, `studio/useTopicClipboard.ts`, `studio/useUiPrefs.ts`
- `Topic` (`types.ts`): `mindmap-studio.tsx`, `studio/OutlineView.tsx`, `studio/useLibrarySession.ts`, `studio/useTemplates.ts`
- `TopicShape` (`types.ts`): `studio/NotePanel.tsx`, `studio/ShapePicker.tsx`; `TOPIC_SHAPE_IDS`: `studio/ShapePicker.tsx`
- `childrenOf`, `getTopic` (`tree.ts`): `src/lib/export-image.ts`, `src/lib/export-pdf.ts` (6 symbol `tree.ts` còn lại: 0)
- `parseMindmap` (`parse.ts`): 10 test (`auto-layout`, `balanced-layout`, `mindmap`, `multiroot`, `outline-search`, `presentation`, `radial-layout`, `studio`, `topdown-layout`, `topic-clipboard`); `parseMindmapDetailed`: `mindmap-studio.tsx`, `useCloudLink.ts` + 4 test; `parseMindmapTextDetailed`: `mindmap-studio.tsx`, `JsonPanel.tsx`, `useCloudLink.ts`, `external-ai.test.mjs`; `normalizeExternalUrl`: `NotePanel.tsx`, `share-link.ts`, `templates/user-templates.ts`, `topic-clipboard.ts`, `webmcp.ts`, `mindmap.test.mjs`; `extractJsonText`: `external-ai.test.mjs`; `INVALID_MAP_JSON_MESSAGE`: 0
- `autoLayout` (`auto-layout.ts`): `mindmap-studio.tsx`, `opml.ts` + 8 test; `balancedLayout`: `mindmap-studio.tsx` + 5 test; `topDownLayout`: `mindmap-studio.tsx` + 5 test; `*One` variants: 0
- `LibraryState` (`library.ts`): 6 file ở bảng trên

Mọi symbol còn lại trong 50 symbol: 0 consumer qua barrel trên `main` hiện tại (đây chính là diện [PR #457](https://github.com/lyminhtanh/kwanmind/pull/457) nhắm tới, cộng `serialize.ts`/`topic-icon-paths.ts` trong diff của nó).

## Sau khi 3 PR đang mở merge (giả định merge nguyên vẹn — phải đối chiếu lại)

Còn lại 24 symbol: `types.ts` (15) + `tree.ts` (8) + `library.ts` (1), cộng 39 export định nghĩa trực tiếp. Không khẳng định các PR này đã merge — chỉ là phép trừ cơ học trên inventory hiện tại.

## Đề xuất thứ tự lát cắt còn lại

### 0. Trước hết: chốt 3 PR đang mở
[PR #457](https://github.com/lyminhtanh/kwanmind/pull/457) (zero-consumer) → [PR #459](https://github.com/lyminhtanh/kwanmind/pull/459) (parse) → [PR #461](https://github.com/lyminhtanh/kwanmind/pull/461) (layouts). Ba PR này sửa chồng lên nhau ở `mindmap.ts` và test files; merge tuần tự, rebase PR sau trên `main` mới, chạy lại grep ở mục "Cách tái lập" trước mỗi lát. Không mở lát cắt mới trùng các nhóm này.

### 1. Thấp — `tree.ts` (8 symbol, 2 file consumer `src/lib`)
Chỉ `export-image.ts`/`export-pdf.ts` còn import `childrenOf`/`getTopic` qua barrel; chuyển sang `./tree.ts` là lát cơ học, không chạm component. Làm ngay sau khi 3 PR trên xong (nhóm này không nằm trong PR nào đang mở).

### 2. Trung bình — `library.ts` (`LibraryState`, 1 symbol / 6 file)
Một type, sáu file (gồm `mindmap-studio.tsx`): chuyển import sang `./library.ts`. Rủi ro thấp-trung bình vì chỉ là type, nhưng đụng file studio trung tâm nên làm riêng một PR nhỏ.

### 3. Cuối cùng — `types.ts` (15 symbol, 16 file consumer)
Cắt sau cùng như lần 1 khuyến nghị: `MapState` (14 file) là hạ tầng của mọi component/hook. Chỉ cắt khi `tree`/`library` đã xong để `mindmap-studio.tsx` không bị sửa chồng nhiều lần. Chú ý `Skipped*` types đi cùng `parse.ts` — nếu [PR #459](https://github.com/lyminhtanh/kwanmind/pull/459) đổi chỗ đặt, đối chiếu lại trước khi cắt nhóm này.

## Export còn định nghĩa trực tiếp trong `mindmap.ts` (không phải re-export — ngoài phạm vi "cắt barrel")

39 symbol: `AutoLayoutOptions`, `MAX_LEVEL`, `MIN_LEVEL`, `NODE_RADIUS`, `NODE_W`, `activeEntry`, `addCrossLink`, `addLibraryEntry`, `addSibling`, `addTopic`, `applyOutlineDrop`, `countHiddenSearchMatches`, `expandAncestors`, `isCollapsedOnlyChange`, `moveTopic`, `nodeRole`, `outlineIndentParentId`, `outlineMoveByStep`, `outlineOutdentParentId`, `removeLibraryEntry`, `removeTopics`, `renameLibraryEntry`, `reorderTopic`, `setCollapsed`, `setDefinition`, `setDone`, `setDue`, `setLevel`, `setPosition`, `setRecurrence`, `setText`, `setTopicColor`, `setTopicColorForBranch`, `setTopicIcon`, `setTopicShape`, `setTopicUrl`, `topicShapeInset`, `topicShapeRadius`, `withActiveState`. Khi mọi re-export đã cắt hết, `mindmap.ts` thu về đúng phần này (Chủ đề operations, Hạn setters như `setDue`, library-entry helpers `activeEntry`/`withActiveState`…, hằng `NODE_W`/`MIN_LEVEL`/`MAX_LEVEL`, `AutoLayoutOptions`); muốn xoá hẳn barrel cần lát tách-file riêng sau đó.

## Cách tái lập kiểm kê

```bash
git fetch origin && git checkout origin/main   # hoặc worktree từ origin/main
grep -n '^export' src/lib/mindmap.ts           # re-export (from/không from) vs định nghĩa trực tiếp
grep -rn 'from ".*mindmap' src/                 # consumer qua barrel (kể cả .test.mjs)
for n in 457 459 461; do gh pr view $n --json state,title,url; done  # trạng thái PR đang mở
```
