# ADR 0097 — Tách `mindmap-studio.tsx` và `mindmap.ts` theo tính năng bằng các lát nhỏ an toàn

## Tiến độ (cập nhật 2026-12-12)

Đã gộp vào `main`: slice 1 `serialize.ts` ([PR #281](https://github.com/lyminhtanh/kwanmind/pull/281)),
slice 2 `due.ts` (#284), slice 3 `presentation.ts` (#285), slice 4 `node-media.ts` (#286),
slice 5 `tree.ts` (#288), slice 6 `fit.ts` (#292), slice 7 `node-size.ts` (#296),
slice 8 `visibility.ts` ([PR #298](https://github.com/lyminhtanh/kwanmind/pull/298)),
slice 9 `outline-search.ts` ([PR #302](https://github.com/lyminhtanh/kwanmind/pull/302)),
slice 10 `library-search.ts` ([PR #303](https://github.com/lyminhtanh/kwanmind/pull/303)),
slice 11 library folders/trash ([PR #306](https://github.com/lyminhtanh/kwanmind/pull/306)),
slice 12 topic-color helpers ([PR #305](https://github.com/lyminhtanh/kwanmind/pull/305)),
slice 14 topic media setters ([PR #309](https://github.com/lyminhtanh/kwanmind/pull/309)),
slice 13 layout-mode ([PR #308](https://github.com/lyminhtanh/kwanmind/pull/308)),
slice 15 layout-mode primitives ([PR #311](https://github.com/lyminhtanh/kwanmind/pull/311)),
slice 16 `flattenOutline` ([PR #312](https://github.com/lyminhtanh/kwanmind/pull/312)),
slice 17 shared patch seam ([PR #314](https://github.com/lyminhtanh/kwanmind/pull/314)),
slice 18 blank/sample factories ([PR #315](https://github.com/lyminhtanh/kwanmind/pull/315)),
slice 19 `autoLayoutOne` → `auto-layout.ts` ([PR #317](https://github.com/lyminhtanh/kwanmind/pull/317)),
L5 `useCanvasStyles` hook ([PR #318](https://github.com/lyminhtanh/kwanmind/pull/318)),
L5 studio storage helpers → `storage.ts` ([PR #319](https://github.com/lyminhtanh/kwanmind/pull/319));
cập nhật Tiến độ trước đó ([PR #320](https://github.com/lyminhtanh/kwanmind/pull/320)),
([PR #325](https://github.com/lyminhtanh/kwanmind/pull/325));
slice 20 extract `topDownLayoutOne` ([PR #321](https://github.com/lyminhtanh/kwanmind/pull/321)),
L5 extract `useViewport` hook ([PR #322](https://github.com/lyminhtanh/kwanmind/pull/322)),
L5 extract `useViewState` hook ([PR #323](https://github.com/lyminhtanh/kwanmind/pull/323)),
L5 extract `useUiPrefs` hook ([PR #324](https://github.com/lyminhtanh/kwanmind/pull/324)),
slice 21 extract `balancedLayoutOne` ([PR #326](https://github.com/lyminhtanh/kwanmind/pull/326)),
L6 extract `useGuideFlow` hook ([PR #327](https://github.com/lyminhtanh/kwanmind/pull/327)),
L6 extract `useSharedMap` hook ([PR #328](https://github.com/lyminhtanh/kwanmind/pull/328)),
L6 extract `usePresentation` hook ([PR #329](https://github.com/lyminhtanh/kwanmind/pull/329));
cập nhật Tiến độ trước đó ([PR #330](https://github.com/lyminhtanh/kwanmind/pull/330)),
([PR #334](https://github.com/lyminhtanh/kwanmind/pull/334));
slice 22 extract `radialLayoutOne` ([PR #331](https://github.com/lyminhtanh/kwanmind/pull/331)),
L6 extract `useFeaturePanels` hook ([PR #332](https://github.com/lyminhtanh/kwanmind/pull/332)),
L6 lát 1 extract `useLibrarySession` ([PR #333](https://github.com/lyminhtanh/kwanmind/pull/333)),
slice 23 extract `stackRootLayouts` → `stack-layout.ts` ([PR #335](https://github.com/lyminhtanh/kwanmind/pull/335)),
L6 lát 1 extract `useCloudLink` state slice ([PR #336](https://github.com/lyminhtanh/kwanmind/pull/336)),
L7 lát 12 extract `useMenus` hook ([PR #337](https://github.com/lyminhtanh/kwanmind/pull/337)),
L5 extract `useTemplates` hook ([PR #338](https://github.com/lyminhtanh/kwanmind/pull/338)),
L6 lát 2 hist refs/toasts + undo/redo vào `useLibrarySession` ([PR #339](https://github.com/lyminhtanh/kwanmind/pull/339)),
L6 lát 2 extract cloud file helpers ([PR #340](https://github.com/lyminhtanh/kwanmind/pull/340)),
L6 lát 3 commit/edit/pick/paste/find-replace vào `useLibrarySession` ([PR #348](https://github.com/lyminhtanh/kwanmind/pull/348)),
refactor(0097) extract discover scan/import vào `useCloudLink` ([PR #352](https://github.com/lyminhtanh/kwanmind/pull/352)),
slice 24 move `radialLayout` wrapper → `radial-layout.ts` ([PR #353](https://github.com/lyminhtanh/kwanmind/pull/353));
cập nhật Tiến độ trước đó ([PR #344](https://github.com/lyminhtanh/kwanmind/pull/344));
các PR audit đã gộp: C-detail ([PR #341](https://github.com/lyminhtanh/kwanmind/pull/341)),
B-mobile ([PR #342](https://github.com/lyminhtanh/kwanmind/pull/342)),
A-desktop ([PR #343](https://github.com/lyminhtanh/kwanmind/pull/343)),
audit A desktop #3-5 ([PR #345](https://github.com/lyminhtanh/kwanmind/pull/345)),
audit C mục 2/3/7/9 ([PR #346](https://github.com/lyminhtanh/kwanmind/pull/346)),
audit B-mobile mục 1/3/5 ([PR #347](https://github.com/lyminhtanh/kwanmind/pull/347)),
audit C low mục 4/6/11/12/13 ([PR #349](https://github.com/lyminhtanh/kwanmind/pull/349)),
audit A mục 6-8 ([PR #350](https://github.com/lyminhtanh/kwanmind/pull/350)),
audit B #6 ([PR #351](https://github.com/lyminhtanh/kwanmind/pull/351)),
refactor(0097) extract discover scan/import vào `useCloudLink` ([PR #352](https://github.com/lyminhtanh/kwanmind/pull/352)),
slice 24 move `radialLayout` wrapper → `radial-layout.ts` ([PR #353](https://github.com/lyminhtanh/kwanmind/pull/353));
cập nhật Tiến độ trước đó ([PR #354](https://github.com/lyminhtanh/kwanmind/pull/354)).
Đã gộp: L6 lát 4 extract cloud save/open/persist vào `useCloudLink` ([PR #355](https://github.com/lyminhtanh/kwanmind/pull/355)),
cập nhật Tiến độ 14 ([PR #356](https://github.com/lyminhtanh/kwanmind/pull/356)),
cập nhật Tiến độ 15 ([PR #359](https://github.com/lyminhtanh/kwanmind/pull/359)),
feat(deploy) Cloudflare Pages direct upload — ADR 0100 trên `main` ([PR #360](https://github.com/lyminhtanh/kwanmind/pull/360)),
feat(telemetry) batch 1 errors-only + ADR 0099 ([PR #362](https://github.com/lyminhtanh/kwanmind/pull/362)),
feat(telemetry) setup wizard + PO-Q1 (ADR 0099) ([PR #364](https://github.com/lyminhtanh/kwanmind/pull/364)),
L6 lát 4 `useLibrarySession` jump/trim/clear history ([PR #358](https://github.com/lyminhtanh/kwanmind/pull/358)),
test e2e hint-sequence guard trước extract `useHints` (L7) ([PR #357](https://github.com/lyminhtanh/kwanmind/pull/357)),
cập nhật Tiến độ 16 ([PR #361](https://github.com/lyminhtanh/kwanmind/pull/361)),
docs ADR Pomodoro miniapp ([PR #363](https://github.com/lyminhtanh/kwanmind/pull/363)),
docs(glossary) Pomodoro drift ([PR #366](https://github.com/lyminhtanh/kwanmind/pull/366)),
cập nhật Tiến độ 17 ([PR #367](https://github.com/lyminhtanh/kwanmind/pull/367)),
refactor(0097-l7) move `openCtxMenu`/`openEmptyCtxMenu` vào `useMenus` ([PR #365](https://github.com/lyminhtanh/kwanmind/pull/365)),
L7 lát 1 `useHints` hint store ([PR #368](https://github.com/lyminhtanh/kwanmind/pull/368)),
docs(adr) bản đồ mẫu Việt Nam ba miền thay Next Token Prediction ([PR #369](https://github.com/lyminhtanh/kwanmind/pull/369)),
fix(sample-chip) nút đóng rõ ràng + CTA rõ nghĩa trên mobile ([PR #370](https://github.com/lyminhtanh/kwanmind/pull/370)),
docs(adr) PO: two-section settings UI (Theme + 10 built-in stylesheets) ([PR #371](https://github.com/lyminhtanh/kwanmind/pull/371)),
docs(release) bản nháp CHANGELOG 1.2.0 — chưa tạo tag ([PR #374](https://github.com/lyminhtanh/kwanmind/pull/374)),
docs(readme) README chuẩn production, link trực tiếp về kwanmind.pages.dev ([PR #375](https://github.com/lyminhtanh/kwanmind/pull/375)),
docs(images) production screenshots for the new README ([PR #376](https://github.com/lyminhtanh/kwanmind/pull/376)),
docs dùng bộ ảnh mới `docs/images/` cho README ([PR #377](https://github.com/lyminhtanh/kwanmind/pull/377)),
chore tạm bỏ Vercel deploy job ([PR #378](https://github.com/lyminhtanh/kwanmind/pull/378)),
docs(adr) 0050 hosted folder sync thay Drive OAuth trên static hosts ([PR #379](https://github.com/lyminhtanh/kwanmind/pull/379)),
feat(cloud) hosted folder sync per ADR 0050 ([PR #380](https://github.com/lyminhtanh/kwanmind/pull/380)),
docs(adr) PO plan: điểm neo thị giác + premium mobile canvas ([PR #381](https://github.com/lyminhtanh/kwanmind/pull/381)),
feat(settings) 2 section Theme + Stylesheet, 10 preset dựng sẵn, bỏ custom editor ([PR #373](https://github.com/lyminhtanh/kwanmind/pull/373)),
cập nhật Tiến độ 18 ([PR #382](https://github.com/lyminhtanh/kwanmind/pull/382)),
feat(sample) bản đồ mẫu Việt Nam ba miền thay Next Token Prediction ([PR #372](https://github.com/lyminhtanh/kwanmind/pull/372)),
ADR 0104 lát 1: nhãn floatbar/dock không vỡ chữ ở 360px ([PR #383](https://github.com/lyminhtanh/kwanmind/pull/383)),
refactor(studio) useHints slice 2 — candidate selection + activation effect (ADR 0097 L7) ([PR #384](https://github.com/lyminhtanh/kwanmind/pull/384)),
cập nhật Tiến độ 19 ([PR #385](https://github.com/lyminhtanh/kwanmind/pull/385)),
fix(ssr) guard `isDriveOriginSupported` against prerender (no window) ([PR #388](https://github.com/lyminhtanh/kwanmind/pull/388)),
refactor(studio) extract hint banner JSX — ADR 0097 L7 slice 3 ([PR #386](https://github.com/lyminhtanh/kwanmind/pull/386)),
feat(0104 slice 2) floatbar neo theo node, tự mở khi pan ([PR #387](https://github.com/lyminhtanh/kwanmind/pull/387)),
cập nhật Tiến độ 20 ([PR #389](https://github.com/lyminhtanh/kwanmind/pull/389)),
refactor(studio) useHints slice 4 — welcome learn/reset, lock attempt, balanced-fit effect (ADR 0097 L7) ([PR #390](https://github.com/lyminhtanh/kwanmind/pull/390)),
fix(menus) keep node/empty-canvas menus inside mobile viewport ([PR #392](https://github.com/lyminhtanh/kwanmind/pull/392)),
fix(library) template pill creates map and closes panel ([PR #393](https://github.com/lyminhtanh/kwanmind/pull/393)),
fix(mobile) gọn Ngăn chi tiết trên điện thoại ([PR #394](https://github.com/lyminhtanh/kwanmind/pull/394)),
fix(edit) touch Thêm Chủ đề con/cùng cấp buttons replace keyboard hint block ([PR #395](https://github.com/lyminhtanh/kwanmind/pull/395)),
feat(0104 slice 3) dock mobile một hàng, mục chi tiết+zoom vào popover ([PR #391](https://github.com/lyminhtanh/kwanmind/pull/391)),
docs(adr) ADR 0097 progress 21 — PRs 383-395 ([PR #396](https://github.com/lyminhtanh/kwanmind/pull/396)),
feat(0104 slice 4) phân cấp theo cấp độ + neo lựa chọn sâu hơn (token-only) ([PR #397](https://github.com/lyminhtanh/kwanmind/pull/397)),
refactor(0097 L6) pure-transform setSession sites into useLibrarySession ([PR #398](https://github.com/lyminhtanh/kwanmind/pull/398)),
fix(theme) mặc định lần đầu khớp hệ thống, tiêu đề Bản đồ luôn đọc được ([PR #399](https://github.com/lyminhtanh/kwanmind/pull/399)),
docs(adr) ADR 0050 — WebMCP tools cho AI agent (PO) ([PR #400](https://github.com/lyminhtanh/kwanmind/pull/400)),
feat(webmcp) WebMCP tools v1 cho AI agent trên trình duyệt (ADR 0050) ([PR #401](https://github.com/lyminhtanh/kwanmind/pull/401)),
docs(changelog) bổ sung bản nháp 1.2.0 với các tính năng đã gộp sau PR #374 ([PR #402](https://github.com/lyminhtanh/kwanmind/pull/402)),
cập nhật Tiến độ 22 ([PR #403](https://github.com/lyminhtanh/kwanmind/pull/403)),
docs(adr-0104) PO plan — CTA theo cách Kwantalk ([PR #404](https://github.com/lyminhtanh/kwanmind/pull/404)),
feat(0104 lát 5) breadcrumb + minimap luôn hiện trên mobile ([PR #405](https://github.com/lyminhtanh/kwanmind/pull/405)),
feat(0104) CTA-1 floatbar — một pill Chính đậm, các nút còn lại Phụ chip ([PR #406](https://github.com/lyminhtanh/kwanmind/pull/406)),
fix(menus) click outside closes node ctx menu ([PR #407](https://github.com/lyminhtanh/kwanmind/pull/407)),
chore(release) bump version to 1.2.0 ([PR #408](https://github.com/lyminhtanh/kwanmind/pull/408)),
fix(display) real mini-map preset previews, full names at 360px ([PR #409](https://github.com/lyminhtanh/kwanmind/pull/409)),
fix(floatbar) auto-hide on outside tap and other overlays ([PR #410](https://github.com/lyminhtanh/kwanmind/pull/410)),
docs(adr) 0106 preset drives chrome unless explicit Theme ([PR #411](https://github.com/lyminhtanh/kwanmind/pull/411)),
feat(theme) preset drives chrome unless explicit Theme (ADR 0106) ([PR #412](https://github.com/lyminhtanh/kwanmind/pull/412)),
docs(adr) ADR 0097 progress 23 — PRs 396-412 ([PR #413](https://github.com/lyminhtanh/kwanmind/pull/413)),
docs(guide) folder sync on static hosts replaces in-app Drive sign-in (ADR 0050) ([PR #414](https://github.com/lyminhtanh/kwanmind/pull/414)),
ADR 0104 CTA-3: nhịp hàng toggle cho Ngăn chi tiết và menu Xem thêm ([PR #416](https://github.com/lyminhtanh/kwanmind/pull/416)),
feat(0104 CTA-2): segmented filter pills — one dark selected, chip rest ([PR #415](https://github.com/lyminhtanh/kwanmind/pull/415)),
feat(webmcp): restructure_branches v2 — move/merge/split behind confirm (ADR 0050 lát C) ([PR #417](https://github.com/lyminhtanh/kwanmind/pull/417)),
docs(adr): ADR 0097 progress 24 — PRs 408-417 ([PR #418](https://github.com/lyminhtanh/kwanmind/pull/418)),
docs(changelog): add Unreleased section for post-v1.2.0 changes ([PR #419](https://github.com/lyminhtanh/kwanmind/pull/419)),
docs(adr): ADR 0104 §8 — chốt quyết định lát 6 thẻ mép canvas ([PR #420](https://github.com/lyminhtanh/kwanmind/pull/420)),
refactor(0097 L6): definition-edit session wrappers ([PR #421](https://github.com/lyminhtanh/kwanmind/pull/421)),
feat(webmcp): sync_bilingual_topics + configure_study_session v2 (ADR 0050 lát D) ([PR #422](https://github.com/lyminhtanh/kwanmind/pull/422)),
ADR 0104 slice 6: canvas edge cards for selected topic ([PR #423](https://github.com/lyminhtanh/kwanmind/pull/423)),
<docs(adr): ADR 0097 progress 25 — PRs 413-423 ([PR #424](https://github.com/lyminhtanh/kwanmind/pull/424)),
docs(changelog): add post-v1.2.0 merged features to Unreleased ([PR #425](https://github.com/lyminhtanh/kwanmind/pull/425)),
docs(adr): ADR 0104 §9 lát 7 — không blur/gradient, độ sâu bằng token phẳng ([PR #426](https://github.com/lyminhtanh/kwanmind/pull/426)),
refactor(0097 L6): extract NodeEditField from inline editing JSX ([PR #427](https://github.com/lyminhtanh/kwanmind/pull/427)),
docs(changelog): bổ sung Unreleased cho các tính năng đã gộp sau v1.2.0 ([PR #428](https://github.com/lyminhtanh/kwanmind/pull/428)),
docs(adr): ADR 0097 progress 26 — PRs 413-427 ([PR #429](https://github.com/lyminhtanh/kwanmind/pull/429)).
Cập nhật Tiến độ 30 (PR này, đọc lúc 2026-12-12 bằng `gh`): PR #424–#443 đã MERGED, gồm
[PR #436](https://github.com/lyminhtanh/kwanmind/pull/436) refactor(0097 slice25): move auto/topDown/balanced wrappers to engine files,
[PR #437](https://github.com/lyminhtanh/kwanmind/pull/437) 0097 L6: tach node-drag listeners (applyDrop),
[PR #438](https://github.com/lyminhtanh/kwanmind/pull/438) refactor(0097-l3) direct fit imports, drop fit barrel re-export,
[PR #439](https://github.com/lyminhtanh/kwanmind/pull/439) fix(edit): keep edit actions inside the editing node slot,
[PR #440](https://github.com/lyminhtanh/kwanmind/pull/440) refactor(0097 L3): extract shared types to src/lib/types.ts,
[PR #441](https://github.com/lyminhtanh/kwanmind/pull/441) refactor(0097 L3): drop zero-consumer barrel re-exports from mindmap.ts,
[PR #442](https://github.com/lyminhtanh/kwanmind/pull/442) refactor(0097 L3): cut small-consumer groups from mindmap barrel và
[PR #443](https://github.com/lyminhtanh/kwanmind/pull/443) docs(adr): ADR 0097 progress 29 — PRs 424-442.
Đang mở (đọc lúc 2026-12-12, `gh`): [PR #444](https://github.com/lyminhtanh/kwanmind/pull/444) refactor(0097 L3): cut due/presentation/outline-search/visibility/library groups from mindmap barrel,
[PR #445](https://github.com/lyminhtanh/kwanmind/pull/445) feat(theme): thêm 6 preset designer, 10 lên 16 preset (ADR 0107),
[PR #446](https://github.com/lyminhtanh/kwanmind/pull/446) chore: remove Vercel linkage completely,
[PR #448](https://github.com/lyminhtanh/kwanmind/pull/448) refactor(0097-l6): tach clipboard paste, deleteMap, createShareLink khoi mindmap-studio.
[PR #447](https://github.com/lyminhtanh/kwanmind/pull/447) refactor(0097 L3 mid1): cut tree/sample/node-media/topic-color from mindmap barrel đã CLOSED chưa merged.
Cập nhật Tiến độ 32 (đọc lúc 2026-12-12 bằng `gh`/`git log` trên `origin/main` `8a04ae4`; Tiến độ 31 là [PR #460](https://github.com/lyminhtanh/kwanmind/pull/460), lúc đọc vẫn OPEN nên chưa có trên `main`): đã MERGED sau mốc Tiến độ 31 —
[PR #456](https://github.com/lyminhtanh/kwanmind/pull/456) refactor: cut fit group from mindmap barrel,
[PR #457](https://github.com/lyminhtanh/kwanmind/pull/457) refactor(0097): cat barrel L3 - nhom zero-consumer và
[PR #464](https://github.com/lyminhtanh/kwanmind/pull/464) test(e2e): poll boundingBox after reload in layout test.
Đang OPEN lúc đọc (chưa khẳng định đã merge): [PR #458](https://github.com/lyminhtanh/kwanmind/pull/458) feat(preset): ADR 0108 lat B — label-on-the-line + shelf jitter,
[PR #459](https://github.com/lyminhtanh/kwanmind/pull/459) refactor(0097): cat barrel L3 - nhom parse,
[PR #460](https://github.com/lyminhtanh/kwanmind/pull/460) docs(adr): ADR 0097 progress 31 — PRs 449-456,
[PR #461](https://github.com/lyminhtanh/kwanmind/pull/461) refactor(0097): cut auto/balanced/topdown layouts from mindmap barrel,
[PR #462](https://github.com/lyminhtanh/kwanmind/pull/462) docs: refresh barrel remaining inventory on latest main,
[PR #463](https://github.com/lyminhtanh/kwanmind/pull/463) ADR 0108 lat C: Lantern/Toy/HQ branch families (stacked on #458),
[PR #465](https://github.com/lyminhtanh/kwanmind/pull/465) refactor(0097): cut tree.ts group from mindmap barrel,
[PR #466](https://github.com/lyminhtanh/kwanmind/pull/466) refactor(0097): cut library.ts group from mindmap barrel,
[PR #467](https://github.com/lyminhtanh/kwanmind/pull/467) refactor(0097 L3): cut types group from mindmap barrel.
Barrel `src/lib/mindmap.ts` trên `origin/main` `8a04ae4` lúc đọc (480 dòng, đo bằng grep/regex trên `export {...}`): **36 symbol re-export còn lại** — trực tiếp `export {...} from ...`: 10 gồm `./parse.ts` 6 (`parseMindmap`, `parseMindmapDetailed`, `parseMindmapTextDetailed`, `extractJsonText`, `INVALID_MAP_JSON_MESSAGE`, `normalizeExternalUrl`), `./topdown-layout.ts` 2 (`topDownLayoutOne`, `topDownLayout`), `./balanced-layout.ts` 2 (`balancedLayoutOne`, `balancedLayout`); gián tiếp `export {...}` (symbol import từ module khác rồi export lại tại chỗ): 26 gồm nhóm cây từ `./tree.ts` 8 (`getTopic`, `childrenOf`, `treeNavTarget`, `descendantsOf`, `hiddenDescendantCount`, `topicSubtreeText`, `rootsOf`, `cloneState`), `./auto-layout.ts` 2 (`autoLayoutOne`, `autoLayout`), `./types.ts` 15 (giá trị `TOPIC_SHAPE_IDS` + 14 type: `LangMap`, `TopicShape`, `TopicInput`, `TopicInputAttachment`, `MindmapFile`, `Topic`, `CrossLink`, `MapState`, `NodeRole`, `SkippedIcon`, `SkippedShape`, `SkippedTopicColor`, `SkippedExternalLink`, `SkippedImage`) và type `LibraryState` 1.
Các lát pure-lib còn lại theo lộ trình dưới đây (layout engine, outline, library)
và các lát UI-state L5–L7 còn lại chưa thực hiện; số thứ tự slice thực tế lệch với nhóm L1–L4 trong lộ trình.
Cập nhật Tiến độ 31 (PR này, đọc lúc 2026-12-12 bằng `gh`/`git log` trên `origin/main` `7dea797`): sau Tiến độ 30 ([PR #449](https://github.com/lyminhtanh/kwanmind/pull/449)), các PR đã MERGED gồm
[PR #450](https://github.com/lyminhtanh/kwanmind/pull/450) refactor(0097 L3): cut runtime cycle from mindmap.ts (parse/rootsOf/cloneState/LibraryState),
[PR #451](https://github.com/lyminhtanh/kwanmind/pull/451) refactor(0097 L3 mid1 retry): cut tree/sample/node-media/topic-color groups from mindmap barrel,
[PR #452](https://github.com/lyminhtanh/kwanmind/pull/452) docs: ADR 0108 — nhánh bất đối xứng cho 6 preset designer,
[PR #453](https://github.com/lyminhtanh/kwanmind/pull/453) docs: inventory remaining mindmap.ts barrel re-exports on main,
[PR #454](https://github.com/lyminhtanh/kwanmind/pull/454) refactor(0097 L3): cut node-size group from mindmap barrel,
[PR #455](https://github.com/lyminhtanh/kwanmind/pull/455) feat: ADR 0108 lat A - shared branch geometry, width by descendants, jitter và
[PR #456](https://github.com/lyminhtanh/kwanmind/pull/456) refactor: cut fit group from mindmap barrel.
Đang mở tại thời điểm ghi (chưa khẳng định đã merge): [PR #457](https://github.com/lyminhtanh/kwanmind/pull/457) refactor(0097): cat barrel L3 - nhom zero-consumer,
[PR #458](https://github.com/lyminhtanh/kwanmind/pull/458) feat(preset): ADR 0108 lat B — label-on-the-line + shelf jitter,
[PR #459](https://github.com/lyminhtanh/kwanmind/pull/459) refactor(0097): cat barrel L3 - nhom parse.
Barrel còn lại đo bằng grep thật trên `origin/main` `7dea797` lúc làm: `src/lib/mindmap.ts` 496 dòng, 50 symbol trong các câu `export {...}` (cả `export {...} from "..."` lẫn `export {...}` tên đã import; 56 khai báo `export` tổng gồm định nghĩa trực tiếp) — theo nguồn: types 14 + tree 8 + parse 6 + layout-mode 3 + radial 3 + topdown 2 + balanced 2 + auto 2 + library-search 2 + patch 1 + stack 1 + outline-flatten 1 + LayoutMode 1 + TOPIC_SHAPE_IDS 1 + TopicIconId 1 + serialize 1 + LibraryState 1. Lát pure-lib/UI-state còn lại vẫn theo lộ trình dưới đây.

Cập nhật Tiến độ 33 (PR này, đọc lúc 2026-12-12 bằng `gh`/`git log` trên `origin/main` `940cfaf` sau `git fetch`): **đóng dòng L3 của barrel `mindmap.ts`** — các PR cắt cuối đều đã MERGED theo `gh` lúc đọc: [PR #457](https://github.com/lyminhtanh/kwanmind/pull/457) refactor(0097): cat barrel L3 - nhom zero-consumer (merged 2026-12-12T07:38:02Z), [PR #459](https://github.com/lyminhtanh/kwanmind/pull/459) refactor(0097): cat barrel L3 - nhom parse (merged 2026-12-12T08:07:38Z), [PR #461](https://github.com/lyminhtanh/kwanmind/pull/461) refactor(0097): cut auto/balanced/topdown layouts from mindmap barrel (merged 2026-12-12T08:23:21Z), [PR #465](https://github.com/lyminhtanh/kwanmind/pull/465) refactor(0097): cut tree.ts group from mindmap barrel (merged 2026-12-12T08:37:18Z), [PR #466](https://github.com/lyminhtanh/kwanmind/pull/466) refactor(0097): cut library.ts group from mindmap barrel (merged 2026-12-12T08:44:39Z), [PR #467](https://github.com/lyminhtanh/kwanmind/pull/467) refactor(0097 L3): cut types group from mindmap barrel (merged 2026-12-12T08:51:54Z). Barrel hết vai trò barrel: đo lại bằng grep/regex trên `src/lib/mindmap.ts` tại `origin/main` `940cfaf` lúc làm — **469 dòng, 0 re-export** (`export {...} from "..."`: 0; kể cả export-lại-tên-đã-import cũng 0 theo các lát cắt trên), còn **39 symbol export trực tiếp** định nghĩa ngay trong file (khai báo `export` ở đầu dòng). Consumer phải import trực tiếp từ module sở hữu.
Tiêu chí đường dẫn `layout/engine.ts` được thay bằng các module layout hiện hữu là **đúng thực tế**: tại `origin/main` `940cfaf` không tồn tại `src/lib/layout/engine.ts` (cũng không có `src/lib/engine.ts`); các module sở hữu layout đều có mặt tại `src/lib/`: `auto-layout.ts`, `balanced-layout.ts`, `topdown-layout.ts`, `radial-layout.ts`, `stack-layout.ts`, `layout-mode.ts`, `node-size.ts`, `fit.ts`, `visibility.ts` (kèm test `.test.mjs` tương ứng cho phần lớn module). Tức L3-layout đã phân rã thành các file theo thuật toán/chế độ/kích thước thay vì một `layout/engine.ts` gộp — lộ trình ở mục dưới nên đọc các dòng `layout/engine.ts` như tên đích lịch sử đã được thay thế bởi tập module này, không phải file còn phải tạo.
Việc còn lại ghi nhận (không sửa code trong PR docs này): `src/lib/mindmap.ts` còn stale comment nói "re-exported here temporarily (until the barrel-removal slice / barrel removed in L3 / in a later slice)" tại các dòng 15–16, 18, 21, 24–25, 414, 418, 420 (đo trên `origin/main` `940cfaf`) — nay mâu thuẫn với 0 re-export thực tế; cần PR code riêng dọn comment này. Các slice UI-state L5–L7 (tách `mindmap-studio.tsx`) vẫn theo lộ trình dưới đây, ngoài phạm vi đóng L3-barrel.

## Quyết định

Hai file lõi đã vượt ngưỡng một module điều hướng được, nhưng **không refactor hàng loạt**:
tách theo từng lát dọc theo ranh giới tính năng đã có (canvas, outline, library,
panel/node, cloud), mỗi lát là một PR riêng, giữ nguyên hành vi, có kiểm chứng riêng.
Thứ tự: **pure-lib trước, UI-state sau** — vì các hàm thuân (`src/lib/studio.ts`,
`branch-focus.ts`, `cloud-link.ts`, ...) đã chứng minh mẫu tách được, và test `.test.mjs`
đi kèm từng lib cho phép xác minh không cần render.

Số dòng thực đo tại `origin/main` (`cabd7a3`, 2026-12-10) bằng `wc -l` — khớp ước lượng ban đầu:

- `src/components/mindmap-studio.tsx`: **6653 dòng**, một component `MindmapStudio`
  (`:514`–`:6653`), import ~90 symbol từ `@/lib/mindmap` (`:5-98`), JSX trả về từ `:4696`.
- `src/lib/mindmap.ts`: **2893 dòng**,
  chứa cả model, layout, outline/search, due/task, library/trash và serialize.

## Bằng chứng trong code hiện tại (file:dòng tại origin/main `cabd7a3`)

### Seam đã có — không phát minh mới

- `src/components/studio/` đã tách sẵn component con thuần trình bày: `LibraryPanel.tsx`
  (968 dòng), `JsonPanel.tsx` (637), `NotePanel.tsx` (611), `OutlineView.tsx` (391),
  `FindReplacePanel.tsx` (270), `Dock.tsx` (211), `HistoryPanel.tsx` (70), `strings.ts` (438).
  Lát tách UI chỉ di chuyển **state + handler** vào hook, không viết lại các component này.
- `src/lib/features/ports.ts` + `registry.ts` và `src/features/{pomodoro,tts,due-reminders,publish-web}/`
  (mỗi feature: `engine.ts`/`controller.ts` + `index.tsx` + test) là mẫu ranh giới cho panel:
  wiring pomodoro/TTS hiện còn nằm trong studio (`:938-1047` refs/state) — chuyển nguyên khối đó.
- Lib thuần đã tách thành công: `src/lib/studio.ts` (session ops, import ở studio `:99+`),
  `branch-focus.ts` (ADR 0040), `cloud-link.ts`/`cloud-status.ts` (ADR 0090), `share-link.ts`
  (ADR 0093), `export-image.ts`/`export-pdf.ts`, `node-image.ts` (ADR 0045 lazy chunk).

### Cụm trong `src/lib/mindmap.ts` (theo thứ tự xuất hiện)

| Cụm | File:dòng | Điểm đến |
|---|---|---|
| Kiểu + màu/icon/shape của topic | `:7-58` | giữ làm lõi kiểu (`mindmap-types`) hoặc ở lại đầu `mindmap.ts` |
| Ảnh node + attachment (sanitize, hằng số) | `:59-162`, `:1468-1492` | `node-media.ts` (đã có `node-image.ts` — gộp theo ADR 0045) |
| Model `Topic/MapState`, hằng kích thước | `:164-256` | lõi |
| Đo chữ + `nodeSizeFor` | `:255-356` | `layout/node-size.ts` |
| Layout mode + fit/zoom | `:357-608` | `layout/fit.ts` |
| Tra cứu cây (`getTopic/childrenOf/treeNav/descendants`) | `:610-664` | lõi/ `tree.ts` |
| Hiển thị theo level, branch hull, progress | `:666-798` | `layout/visibility.ts` (giữ `branch-hull.test.mjs` xanh) |
| Presentation steps | `:436-543`, `:800-876` | `presentation.ts` |
| Outline flatten + search + find/replace | `:783-1182` | `outline.ts` |
| Mutate cây (add/move/reorder/drop) | `:1183-1315` | lõi (điểm nóng adapter, tách sau cùng) |
| Setters đơn topic (text/done/collapsed/image/color/shape/icon/url/level) | `:1316-1567` | lõi, trừ due → dưới |
| Due/recurrence | `:1336-1415` | `due.ts` (đã có `due.test.mjs`; khớp ADR 0045/0085/0095/0096) |
| Layout engine (auto/topdown/balanced/radial/free) | `:1568-2480` | `layout/engine.ts` |
| Serialize/parse | `:2481-2535` | `serialize.ts` |
| Library + folders + trash | `:2536-2787` | `library.ts` |
| Sample/blank | `:2582-2607`, `:2788-2891` | `library.ts`/`templates` |

### Cụm trong `src/components/mindmap-studio.tsx` (một component `:514-6653`)

| Cụm | File:dòng | Điểm đến |
|---|---|---|
| Đọc lưu trữ cục bộ + snapshot hook (`readStored*`, `subscribeStored`) | `:281-513` | `studio/storage.ts` (thuần tương đối, rủi ro thấp nhất — lát UI đầu tiên) |
| State library/session/history | `:516-550` | `useLibrarySession` hook |
|Prefs UI (ngôn ngữ/easy/text-scale/rail/theme), saved chip | `:551-604`, `:929-959` | `useUiPrefs` hook |
| Canvas styles/templates người dùng | `:605-738` | `useCanvasStyles` hook |
| View/zoom/outline-filter state | `:739-802` | `useViewState` hook |
| Shared-map load | `:803-831` | `useSharedMap` hook (ADR 0093) |
| Menus/context-menu/long-press/popover | `:832-914` | `useMenus` hook |
| Hint system | `:897-927` (+ effects rải) | `useHints` hook (rủi ro vòng lặp effect cao — tách muộn) |
| Feature registry wiring pomodoro/TTS/feature panels | `:938-1048` | `useFeaturePanels` (theo mẫu `src/features/*`, ADR 0027) |
| Presentation state | `:1049-1080` | `usePresentation` hook |
| Responsive/kb-inset | `:1081-1151+` | `useViewport` hook |
| Cloud/Drive state + discover | `:960-1019` (khai báo) + handlers cloud phía sau | `useCloudLink` hook (ADR 0090; logic thuần đã ở `lib/drive/`, `cloud-link.ts`) |
| Guide first-map | `:963-973` + handlers | `useGuideFlow` hook (máy trạng thái đã ở `lib/guide/`) |
| Library search/filter/sort state | `:974-998` | chuyển vào `useLibrarySession` |
| Toàn bộ callback nghiệp vụ giữa component | `:1151-4695` | chia theo hook ở trên; **không** đổi chữ ký quan sát được |
| JSX | `:4696-6653` | giữ nguyên trong `MindmapStudio` sau khi hooks xong |

## Lộ trình lát (mỗi lát = 1 PR, không gộp)

- **L0 — Chốt đường biên (PR này):** ADR 0097. Không đổi code.
- **L1 — `due.ts` + `presentation.ts` + `serialize.ts` khỏi `mindmap.ts`:** thuần nhất,
  đã có `due.test.mjs`. `mindmap.ts` re-export tạm để không vỡ import (xóa ở L3).
- **L2 — `library.ts` (gồm trash/folders/sample) khỏi `mindmap.ts`:** khớp ranh giới
  `LibraryPanel/LibraryState`; kiểm chứng bằng test thư mục/thùng rác hiện có.
- **L3 — Layout: `node-size.ts`, `fit.ts`, `visibility.ts`, `layout/engine.ts`:**
  `branch-hull.test.mjs` + canvas e2e là lưới an toàn; xóa re-export tạm của L1–L2.
- **L4 — `outline.ts` (flatten/search/find-replace) + `node-media.ts`:** khớp
  `OutlineView.tsx` và ADR 0043/0044/0080; giữ nguyên lazy-chunk ADR 0045.
- **L5 — UI hooks lớp 1:** `storage.ts` → `useUiPrefs` → `useViewState` → `useViewport`.
  Rủi ro thấp, không đổi JSX.
- **L6 — UI hooks lớp 2:** `useLibrarySession` → `useCloudLink` → `useGuideFlow` →
  `useFeaturePanels` → `usePresentation`. Mỗi hook một PR con nếu state phình.
- **L7 — `useHints` + `useMenus` (cuối cùng):** dính effect/sequence nhất
  (`:897-927`, các `*Seq` state); chỉ tách khi L5–L6 ổn định, kèm e2e hint/menu.

Sau L7, `mindmap-studio.tsx` chỉ còn lắp ráp + JSX (mục tiêu < 1200 dòng) và
`mindmap.ts` còn lõi model + mutate cây (mục tiêu < 1200 dòng).

## Rủi ro và cách giảm

- **Vòng re-export:** giữ barrel tạm tối đa 2 lát, có lát xóa tường minh; CI cấm import vòng.
- **Đổi hành vi ngầm qua thứ tự effect:** lát UI chỉ di chuyển, không sửa logic; diff mỗi PR
  phải cho thấy khối được cắt/dán nguyên vẹn.
- **Test mỏng ở tầng UI:** mỗi lát L5+ phải chạy e2e liên quan (canvas/outline/library panel)
  trước khi merge; lát nào không có e2e phủ thì thêm test trước, tách sau.
- **Xung đột với phiên song song trên cùng repo:** mỗi lát một worktree/branch riêng từ
  `origin/main` mới nhất; lát chạm cùng cụm phải nối tiếp, không song song.

## Kiểm chứng mỗi lát

1. `npm run typecheck` (hoặc script tương đương trong `package.json`) xanh.
2. Test đơn vị liên quan: `src/lib/*.test.mjs`, `src/features/**/*.test.mjs` của cụm được tách.
3. E2E Playwright cho đúng bề mặt (L3: canvas; L4: outline; L6: library/cloud/guide).
4. `npm run build` xanh; kiểm tra bundle lazy-chunk (ADR 0045) không bị kéo vào gói chính.
5. Không thay đổi chuỗi UI, `localStorage` key, hay định dạng serialize — diff phải thuần di chuyển.

## Hệ quả

- Mở đường cho nhiều phiên sửa song song theo tính năng mà không va chạm một file 6,6k dòng.
- Chi phí: thêm import/barrel và kỷ luật "một lát một PR" cho các lát L1–L7.
- ADR liên quan: 0027 (lazy feature packages), 0040 (branch-focus), 0043/0044 (outline menu),
  0045 (lazy chunk + due reminders), 0080 (tree navigation), 0090 (cloud link), 0093 (share link),
  0094 (minimap/outline nav), 0095/0096 (due).
