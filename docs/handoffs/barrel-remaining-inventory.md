# Barrel `src/lib/mindmap.ts` — inventory re-export còn lại trên `main`

Ngày lập: 2026-12-12. Cơ sở: `origin/main` = `b5794d9` (Merge PR #450), sau khi [PR #444](https://github.com/lyminhtanh/kwanmind/pull/444) và [PR #450](https://github.com/lyminhtanh/kwanmind/pull/450) đã merge; [PR #451](https://github.com/lyminhtanh/kwanmind/pull/451) (`refactor/0097-l3-mid1-retry`, đang mở) chưa tính là đã cắt. Tài liệu này chỉ kiểm kê — không refactor, không sửa ADR 0097 ([PR #449](https://github.com/lyminhtanh/kwanmind/pull/449) đang làm phần đó).

Phương pháp: liệt kê mọi câu `export {…} from "./<file>"` / `export type {…}` và các `export {…}` không `from` (tên đã import ở đầu `mindmap.ts` từ file nguồn thật), gộp theo file nguồn; consumer = mọi `import {…} from "…/mindmap(.ts)"` trong `src/` (gồm cả `src/lib/*.ts` import ngược qua barrel). Thuật ngữ theo `GLOSSARY.md` (Chủ đề, Bản đồ, File bản đồ, Hạn…).

**Tổng: 118 symbol được re-export từ 20 file nguồn; 85 symbol có consumer qua barrel trong `src/`; 39 export còn ĐỊNH NGHĨA TRỰC TIẾP trong `mindmap.ts` (không phải re-export, xem mục cuối).**

## Bảng nhóm theo file nguồn thật

| # | File nguồn thật | Số symbol | Symbol | Consumer qua barrel trong `src/` (số file) | Consumer chính |
|---|---|---:|---|---|---|
| 1 | `./node-media.ts` | 19 | `ATTACHMENTS_MAX_PER_TOPIC`, `ATTACHMENT_MAX_BYTES`, `ATTACHMENT_MIMES`, `AttachmentKind`, `AttachmentMime`, `AttachmentRef`, `NODE_IMAGE_H`, `NODE_IMAGE_MAX_BYTES`, `NODE_IMAGE_MAX_EDGE`, `NODE_IMAGE_REF_RE`, `NodeImageRef`, `TopicInputImage`, `addAttachment`, `mediaBytesOf`, `removeAttachment`, `sanitizeAttachment`, `sanitizeAttachments`, `sanitizeNodeImage`, `setTopicImage` | 4 | src/components/mindmap-studio.tsx, src/components/studio/NotePanel.tsx, src/lib/node-image.ts, src/lib/topic-clipboard.ts |
| 2 | `./node-size.ts` | 18 | `AUTO_NODE_BASE_W`, `AUTO_NODE_CHAR_W`, `AUTO_NODE_CHAR_W_BRANCH`, `AUTO_NODE_GAP_X`, `AUTO_NODE_GAP_Y`, `AUTO_NODE_LINE_H`, `AUTO_NODE_MAX_LINES`, `AUTO_NODE_SUB_H`, `AUTO_NODE_W_MAX`, `AUTO_NODE_W_MAX_ROOT`, `AUTO_NODE_W_MIN`, `LEAF_FONT_SIZE`, `NODE_FONT_SIZE`, `NODE_H`, `NodeSize`, `NodeSizeOptions`, `nodeSizeFor`, `wrapLines` | 2 | src/lib/export-image.ts, src/lib/export-pdf.ts |
| 3 | `./fit.ts` | 17 | `FIT_INSETS`, `FIT_MAX_ZOOM`, `FIT_MIN_ZOOM`, `FitBounds`, `FitInsets`, `FitView`, `FitViewport`, `MANUAL_MAX_ZOOM`, `MANUAL_MIN_ZOOM`, `OUTLINE_FIRST_HEIGHT_RATIO`, `OUTLINE_FIRST_WIDTH_RATIO`, `boundsOfSized`, `clampManualZoom`, `fitView`, `isOverviewZoom`, `shouldOpenOutlineFirst`, `stepManualZoom` | 1 | src/components/mindmap-studio.tsx |
| 4 | `./types.ts` | 15 | `CrossLink`, `LangMap`, `MapState`, `MindmapFile`, `NodeRole`, `SkippedExternalLink`, `SkippedIcon`, `SkippedImage`, `SkippedShape`, `SkippedTopicColor`, `TOPIC_SHAPE_IDS`, `Topic`, `TopicInput`, `TopicInputAttachment`, `TopicShape` | 16 | src/components/mindmap-studio.tsx, src/components/node-drag.ts, src/components/studio/JsonPanel.tsx, src/components/studio/NotePanel.tsx… |
| 5 | `./topic-color.ts` | 8 | `DEFAULT_TOPIC_COLOR`, `TOPIC_COLOR_IDS`, `TopicColor`, `TopicColorCounts`, `normalizeTopicColor`, `stateHasTopicColor`, `topicColorDimmedIds`, `topicColorsInState` | 8 | src/components/mindmap-studio.tsx, src/components/studio/LibraryPanel.tsx, src/components/studio/NotePanel.tsx, src/components/studio/OutlineView.tsx… |
| 6 | `./tree.ts` | 8 | `childrenOf`, `cloneState`, `descendantsOf`, `getTopic`, `hiddenDescendantCount`, `rootsOf`, `topicSubtreeText`, `treeNavTarget` | 19 | src/components/mindmap-studio.tsx, src/components/node-drag.ts, src/components/studio/JsonPanel.tsx, src/components/studio/OutlineView.tsx… |
| 7 | `./parse.ts` | 6 | `INVALID_MAP_JSON_MESSAGE`, `extractJsonText`, `normalizeExternalUrl`, `parseMindmap`, `parseMindmapDetailed`, `parseMindmapTextDetailed` | 8 | src/components/mindmap-studio.tsx, src/components/studio/JsonPanel.tsx, src/components/studio/NotePanel.tsx, src/components/studio/useCloudLink.ts… |
| 8 | `./sample.ts` | 6 | `SAMPLE_FILE`, `blankState`, `libraryFromMap`, `mapTitle`, `sampleLibrary`, `sampleState` | 7 | src/components/mindmap-studio.tsx, src/components/studio/JsonPanel.tsx, src/components/studio/storage.ts, src/components/studio/useCloudLink.ts… |
| 9 | `./layout-mode.ts` | 4 | `LayoutMode`, `ROOT_LAYOUT_GAP`, `normalizeLayoutMode`, `topicSize` | 0 |  |
| 10 | `./radial-layout.ts` | 3 | `RADIAL_RING_GAP`, `radialLayout`, `radialLayoutOne` | 0 |  |
| 11 | `./auto-layout.ts` | 2 | `autoLayout`, `autoLayoutOne` | 2 | src/components/mindmap-studio.tsx, src/lib/opml.ts |
| 12 | `./balanced-layout.ts` | 2 | `balancedLayout`, `balancedLayoutOne` | 1 | src/components/mindmap-studio.tsx |
| 13 | `./library-search.ts` | 2 | `LIBRARY_SEARCH_MAX_RESULTS`, `librarySearchRank` | 0 |  |
| 14 | `./topdown-layout.ts` | 2 | `topDownLayout`, `topDownLayoutOne` | 1 | src/components/mindmap-studio.tsx |
| 15 | `./library.ts` | 1 | `LibraryState` | 6 | src/components/mindmap-studio.tsx, src/components/studio/LibraryPanel.tsx, src/components/studio/storage.ts, src/components/studio/useCloudLink.ts… |
| 16 | `./outline-flatten.ts` | 1 | `flattenOutline` | 0 |  |
| 17 | `./patch.ts` | 1 | `patch` | 0 |  |
| 18 | `./serialize.ts` | 1 | `serializeMindmap` | 0 |  |
| 19 | `./stack-layout.ts` | 1 | `stackRootLayouts` | 0 |  |
| 20 | `./topic-icon-paths.ts` | 1 | `TopicIconId` | 0 |  |

## Chi tiết consumer theo symbol (chỉ symbol thuộc diện re-export)

- `ATTACHMENT_MAX_BYTES` (từ `./node-media.ts`): `src/lib/node-image.ts`
- `AttachmentRef` (từ `./node-media.ts`): `src/components/studio/NotePanel.tsx`, `src/lib/node-image.ts`, `src/lib/topic-clipboard.ts`
- `LibraryState` (từ `./library.ts`): `src/components/mindmap-studio.tsx`, `src/components/studio/LibraryPanel.tsx`, `src/components/studio/storage.ts`, `src/components/studio/useCloudLink.ts`, `src/components/studio/useSharedMap.ts`, `src/components/studio/useTemplates.ts`
- `MANUAL_MIN_ZOOM` (từ `./fit.ts`): `src/components/mindmap-studio.tsx`
- `MapState` (từ `./types.ts`): `src/components/mindmap-studio.tsx`, `src/components/node-drag.ts`, `src/components/studio/JsonPanel.tsx`, `src/components/studio/OutlineView.tsx`, `src/components/studio/storage.ts`, `src/components/studio/useCloudLink.ts`, `src/components/studio/useCreateShareLink.ts`, `src/components/studio/useGuideFlow.ts`, `src/components/studio/useLibrarySession.ts`, `src/components/studio/usePresentation.ts`, `src/components/studio/useSharedMap.ts`, `src/components/studio/useTemplates.ts`, `src/components/studio/useTopicClipboard.ts`, `src/components/studio/useUiPrefs.ts`
- `NODE_IMAGE_MAX_BYTES` (từ `./node-media.ts`): `src/lib/node-image.ts`
- `NODE_IMAGE_MAX_EDGE` (từ `./node-media.ts`): `src/lib/node-image.ts`
- `NodeImageRef` (từ `./node-media.ts`): `src/lib/node-image.ts`
- `NodeSize` (từ `./node-size.ts`): `src/lib/export-image.ts`, `src/lib/export-pdf.ts`
- `TOPIC_COLOR_IDS` (từ `./topic-color.ts`): `src/components/studio/LibraryPanel.tsx`, `src/components/studio/TopicColorPicker.tsx`
- `TOPIC_SHAPE_IDS` (từ `./types.ts`): `src/components/studio/ShapePicker.tsx`
- `Topic` (từ `./types.ts`): `src/components/mindmap-studio.tsx`, `src/components/studio/OutlineView.tsx`, `src/components/studio/useLibrarySession.ts`, `src/components/studio/useTemplates.ts`
- `TopicColor` (từ `./topic-color.ts`): `src/components/mindmap-studio.tsx`, `src/components/studio/LibraryPanel.tsx`, `src/components/studio/NotePanel.tsx`, `src/components/studio/OutlineView.tsx`, `src/components/studio/TopicColorPicker.tsx`, `src/components/studio/useLibrarySession.ts`, `src/lib/webmcp.ts`
- `TopicShape` (từ `./types.ts`): `src/components/studio/NotePanel.tsx`, `src/components/studio/ShapePicker.tsx`
- `addAttachment` (từ `./node-media.ts`): `src/components/mindmap-studio.tsx`
- `autoLayout` (từ `./auto-layout.ts`): `src/components/mindmap-studio.tsx`, `src/lib/opml.ts`
- `balancedLayout` (từ `./balanced-layout.ts`): `src/components/mindmap-studio.tsx`
- `blankState` (từ `./sample.ts`): `src/components/mindmap-studio.tsx`
- `childrenOf` (từ `./tree.ts`): `src/components/mindmap-studio.tsx`, `src/components/node-drag.ts`, `src/components/studio/JsonPanel.tsx`, `src/components/studio/OutlineView.tsx`, `src/components/studio/useGuideFlow.ts`, `src/lib/export-image.ts`, `src/lib/export-pdf.ts`, `src/lib/opml.ts`, `src/lib/serialize.ts`, `src/lib/studio.ts`, `src/lib/topic-clipboard.ts`, `src/lib/webmcp-restructure.ts`, `src/lib/webmcp.ts`
- `clampManualZoom` (từ `./fit.ts`): `src/components/mindmap-studio.tsx`
- `cloneState` (từ `./tree.ts`): `src/components/mindmap-studio.tsx`, `src/lib/opml.ts`, `src/lib/studio.ts`
- `descendantsOf` (từ `./tree.ts`): `src/lib/studio.ts`, `src/lib/webmcp-restructure.ts`
- `getTopic` (từ `./tree.ts`): `src/components/mindmap-studio.tsx`, `src/components/node-drag.ts`, `src/components/studio/OutlineView.tsx`, `src/components/studio/useGuideFlow.ts`, `src/components/studio/useLibrarySession.ts`, `src/components/studio/usePresentation.ts`, `src/components/studio/useTopicClipboard.ts`, `src/lib/export-image.ts`, `src/lib/export-pdf.ts`, `src/lib/serialize.ts`, `src/lib/studio.ts`, `src/lib/topic-clipboard.ts`, `src/lib/webmcp-restructure.ts`, `src/lib/webmcp-study.ts`, `src/lib/webmcp.ts`
- `hiddenDescendantCount` (từ `./tree.ts`): `src/components/mindmap-studio.tsx`
- `isOverviewZoom` (từ `./fit.ts`): `src/components/mindmap-studio.tsx`
- `libraryFromMap` (từ `./sample.ts`): `src/components/mindmap-studio.tsx`, `src/components/studio/storage.ts`
- `mapTitle` (từ `./sample.ts`): `src/components/mindmap-studio.tsx`, `src/components/studio/JsonPanel.tsx`, `src/components/studio/useCloudLink.ts`, `src/components/studio/useCreateShareLink.ts`, `src/components/studio/useSharedMap.ts`, `src/lib/opml.ts`
- `normalizeExternalUrl` (từ `./parse.ts`): `src/components/studio/NotePanel.tsx`, `src/lib/share-link.ts`, `src/lib/templates/user-templates.ts`, `src/lib/topic-clipboard.ts`, `src/lib/webmcp.ts`
- `normalizeTopicColor` (từ `./topic-color.ts`): `src/components/mindmap-studio.tsx`, `src/components/studio/OutlineView.tsx`, `src/lib/templates/user-templates.ts`
- `parseMindmapDetailed` (từ `./parse.ts`): `src/components/mindmap-studio.tsx`, `src/components/studio/useCloudLink.ts`
- `parseMindmapTextDetailed` (từ `./parse.ts`): `src/components/mindmap-studio.tsx`, `src/components/studio/JsonPanel.tsx`, `src/components/studio/useCloudLink.ts`
- `removeAttachment` (từ `./node-media.ts`): `src/components/mindmap-studio.tsx`
- `rootsOf` (từ `./tree.ts`): `src/components/mindmap-studio.tsx`, `src/components/studio/JsonPanel.tsx`, `src/lib/opml.ts`, `src/lib/outline-flatten.ts`, `src/lib/stack-layout.ts`
- `sampleLibrary` (từ `./sample.ts`): `src/components/mindmap-studio.tsx`
- `sampleState` (từ `./sample.ts`): `src/components/mindmap-studio.tsx`
- `sanitizeAttachment` (từ `./node-media.ts`): `src/lib/node-image.ts`
- `sanitizeAttachments` (từ `./node-media.ts`): `src/lib/topic-clipboard.ts`
- `sanitizeNodeImage` (từ `./node-media.ts`): `src/lib/node-image.ts`, `src/lib/topic-clipboard.ts`
- `setTopicImage` (từ `./node-media.ts`): `src/components/mindmap-studio.tsx`
- `shouldOpenOutlineFirst` (từ `./fit.ts`): `src/components/mindmap-studio.tsx`
- `stateHasTopicColor` (từ `./topic-color.ts`): `src/components/studio/LibraryPanel.tsx`
- `stepManualZoom` (từ `./fit.ts`): `src/components/mindmap-studio.tsx`
- `topDownLayout` (từ `./topdown-layout.ts`): `src/components/mindmap-studio.tsx`
- `topicColorDimmedIds` (từ `./topic-color.ts`): `src/components/mindmap-studio.tsx`, `src/components/studio/OutlineView.tsx`
- `topicColorsInState` (từ `./topic-color.ts`): `src/components/studio/OutlineView.tsx`
- `topicSubtreeText` (từ `./tree.ts`): `src/components/mindmap-studio.tsx`
- `treeNavTarget` (từ `./tree.ts`): `src/components/mindmap-studio.tsx`, `src/components/studio/useLibrarySession.ts`
- `wrapLines` (từ `./node-size.ts`): `src/lib/export-image.ts`, `src/lib/export-pdf.ts`

## Nhóm đã có PR #451 đang cắt (không lặp lại)

[PR #451](https://github.com/lyminhtanh/kwanmind/pull/451) (`refactor/0097-l3-mid1-retry`: "cut tree/sample/node-media/topic-color groups from mindmap barrel") bao phủ 4 nhóm trên `main`: `tree.ts` (8), `sample.ts` (6), `node-media.ts` (19), `topic-color.ts` (8) = 41 symbol. Nếu PR #451 merge nguyên vẹn, inventory còn lại giảm từ 118 xuống 77 symbol, và toàn bộ consumer của 4 nhóm đó (nhiều nhất: `types` không thuộc diện này) phải đã được chuyển sang import trực tiếp trong PR đó — cần đối chiếu lại sau khi merge, không mở lát cắt trùng.

## Đề xuất thứ tự lát cắt tiếp theo

### 1. Ít rủi ro nhất — cắt trước (sau khi PR #451 merge)

- **`node-size.ts` (18 symbol, 0 consumer qua barrel trong `src/` theo tên re-export) trừ các consumer nội bộ `src/lib`**: kiểm tra lại import ngược từ `export-image.ts`/`export-pdf.ts` (`wrapLines`, `NodeSize`) — nếu chỉ 2 file `src/lib`, chuyển thẳng sang `./node-size.ts` là lát cắt cơ học, không chạm component. Rủi ro thấp vì không có consumer ở `src/components`.
- **`library-search.ts` (2), `outline-flatten.ts` (1), `patch.ts` (1), `serialize.ts` (1), `stack-layout.ts` (1), `topic-icon-paths.ts` (1), `layout-mode.ts` (4), `radial-layout.ts` (3)**: mỗi nhóm 1–4 symbol, 0 consumer components qua barrel. Cắt từng nhóm độc lập, grep lại trước khi xoá từng dòng re-export; giữ nguyên hành vi (đây là move-import thuần).
- **`fit.ts` (17 symbol, chỉ 1 consumer component `mindmap-studio.tsx`)**: rủi ro thấp-trung bình — một file đích duy nhất, nhưng `mindmap-studio.tsx` cũng import nhiều nhóm khác nên phải tách câu `import` cẩn thận, không gộp chung với lát `types`.

### 2. Trung bình — một consumer hoặc vài consumer `src/lib`

- **`auto-layout.ts` (2), `balanced-layout.ts` (2), `topdown-layout.ts` (2)**: chỉ `mindmap-studio.tsx` qua barrel (cộng 1 `AutoLayoutOptions` type do chính các file layout import ngược từ `mindmap.ts` — phải chuyển type này về nguồn thật trước, nếu không còn vòng import).
- **`parse.ts` (6; 4 file consumer gồm `mindmap-studio.tsx`, `JsonPanel.tsx`, `useCloudLink.ts`, `NotePanel.tsx`)**: chạm File bản đồ/nhập JSON — rủi ro trung bình, cần chạy test parse trước/sau.

### 3. Rủi ro cao nhất — cắt sau cùng, nhiều consumer nhất

- **`types.ts` (15 symbol, 15 file consumer qua barrel — gần như toàn bộ `src/components` + hooks)**: lát cắt cuối cùng. `MapState` một mình có 13 file consumer, `Topic` 4, `TopicColor`/`TopicShape` nằm ở đây một phần. Chỉ cắt khi mọi nhóm khác đã xong để `mindmap-studio.tsx` không còn bị sửa nhiều lần chồng chéo.
- **`library.ts` — `LibraryState` (1 symbol nhưng 5 file consumer)**: nhỏ về số symbol, rộng về consumer; cắt cùng đợt với `types` hoặc ngay trước đó, không cắt lẻ từng file.
- (Nếu PR #451 không merge nguyên vẹn) **`tree.ts` (8 file consumer)**, **`topic-color.ts` (6)**, **`sample.ts` (5)**: phải xử lý lại theo đúng thứ tự rủi ro trên — `sample` trước (điểm chạm mỏng), `tree` sau cùng vì `getTopic`/`childrenOf` là hạ tầng dùng khắp nơi.

## Export còn định nghĩa trực tiếp trong `mindmap.ts` (không phải re-export — ngoài phạm vi "cắt barrel", ghi để không quên)

39 symbol: `NODE_RADIUS`, `topicShapeRadius`, `topicShapeInset`, `NODE_W`, `MIN_LEVEL`, `MAX_LEVEL`, `nodeRole`, `countHiddenSearchMatches`, `addTopic`, `addSibling`, `removeTopics`, `moveTopic`, `reorderTopic`, `outlineIndentParentId`, `outlineOutdentParentId`, `applyOutlineDrop`, `outlineMoveByStep`, `setPosition`, `setText`, `setDefinition`, `setDone`, `setRecurrence`, `setDue`, `isCollapsedOnlyChange`, `setCollapsed`, `expandAncestors`, `setTopicColor`, `setTopicColorForBranch`, `setTopicShape`, `setTopicIcon`, `setTopicUrl`, `setLevel`, `addCrossLink`, `AutoLayoutOptions`, `activeEntry`, `withActiveState`, `addLibraryEntry`, `renameLibraryEntry`, `removeLibraryEntry`. Đây là phần lõi còn lại của file (Chủ đề operations, Hạn setters như `setDue`, library-entry helpers `activeEntry`/`withActiveState`…, hằng `NODE_W`/`MIN_LEVEL`/`MAX_LEVEL`). Khi mọi re-export đã cắt hết, `mindmap.ts` thu về đúng phần này — muốn xoá hẳn barrel thì cần các lát cắt tách-file riêng sau đó, không thuộc inventory này.

## Cách tái lập kiểm kê

```bash
git checkout origin/main  # b5794d9 hoặc mới hơn
grep -n "^export" src/lib/mindmap.ts
grep -rn 'from ".*mindmap"' src/   # consumer qua barrel
grep -rn 'from "./mindmap.ts"' src/lib/  # consumer nội bộ lib
```

Lưu ý: `src/lib/*.ts` (vd `node-image.ts`, `opml.ts`, `export-image.ts`, `layout-mode.ts`) vẫn import qua barrel — một lát cắt chỉ xong khi grep cả hai dạng trên đều sạch cho nhóm đó.
