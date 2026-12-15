# ADR 0146: Sửa chữ trên Bản đồ — nút Sửa là đường chính trên cảm ứng, ô sửa không phóng theo zoom; Hình dạng preset đều mọi cấp

Status: Accepted (grill2-canvas, 2026-12-15)

## Quyết định

1. **Touch edit entry.** Single tap on a Chủ đề selects it and shows the
   Bản đồ toolbar/floatbar only (unchanged). The labelled **Sửa** button
   («Sửa chữ»/“Edit text”, `km-float-edit` in the floatbar, ≥48px via
   `--control-min`) is the PRIMARY edit path on touch — prominent on the
   selected-topic toolbar. Double-tap keeps working as a shortcut
   (unchanged, not removed); F2/Enter-key paths unchanged.
2. **Zoom-proof edit box.** The inline editor (`NodeEditField` textarea +
   action row) lives in the zoom-scaled canvas layer, so at high zoom it
   ballooned off-screen. Fix (host/renderer): above 100% zoom the editor
   counter-scales — `transform: scale(1/zoom)` with `zoom×100%` layout
   width — so it renders at constant SCREEN size; opening an edit centres
   the editing Chủ đề in the stage (both axes, scroll-bounds clamped) and
   the box stays fully on-screen, usable at zoom 300%+.
3. **Search/library picks never open the detail sheet.** Picking a Bản đồ
   in Thư viện/search (`switchToMap`), or jumping to a Chủ đề from
   search/outline (`goToSearchResult`/`goToTopic`), closes the Ngăn chi
   tiết/rail and opens/jumps the map (selecting the topic) WITHOUT opening
   the sheet. The sheet opens only on explicit node/detail actions (the
   detail button/menu item, existing canvas rules).
4. **Uniform preset shapes.** A Bảng phong cách preset's default Hình
   dạng applies the SAME shape and corner radius at every level
   (root/branch/leaf alike). Pure rule: `presetUniformRadius(w,h,topic,preset)`
   in `src/lib/mindmap.ts` = `topicShapeRadius(w,h,effectiveShape(topic,preset))`
   — depth never enters. Screen rendering applies it inline on every node
   (overriding per-depth `radiiByDepth` and the old root/leaf CSS radii);
   PNG/PDF already go through `effectiveShape`+`topicShapeRadius`, so
   preview = xuất stays pinned. A per-topic `s` override still wins
   (ADR 0034); `shape: null` = follow preset (ADR 0110 direction kept).

## Supersession

- Supersedes, in part: ADR 0104 slice 4 (per-level root/leaf corner radii
  18px/12px as hierarchy paint), and the per-depth `radiiByDepth` corner
  radii carried by the spec-exact preset ADRs 0125 (lantern-night),
  0126 (royal-twilight), 0127 (headquarters) and 0128 (steamboat-ink) —
  their other depth paint (fills, borders, shadows, branch geometry)
  stands; only preset-default corner radius becomes uniform.
- Builds on ADR 0110 (null shape follows preset) and ADR 0034 (per-topic
  `s` in the File bản đồ). ADR 0102/0107 unchanged except where they
  relied on per-level preset radii.

## Hệ quả / portable core vs platform adapters

- **Portable core:** `presetUniformRadius`/`effectiveShape` (pure
  MapState-in, value-out, no React/DOM) and the three interaction rules
  above (tap=select+toolbar, Sửa=primary edit entry, search pick ≠ sheet)
  are platform-agnostic product rules a Flutter/Swift port must keep.
- **Platform adapters (web-only):** the `1/zoom` counter-scale transform
  and stage-centring live in `NodeEditField`/the studio host; a native
  port achieves the same constant-screen-size editor with its own overlay
  editor, not by copying CSS. The floatbar Sửa button maps to the native
  selected-topic toolbar's labelled edit action (≥48pt/dp touch target).
- No File bản đồ change: `s` semantics unchanged, no new field, no token.

## Kiểm chứng

- Unit: `presetUniformRadius` identical across depths for every default
  shape; explicit `s` wins (`src/lib/mindmap.test.mjs`).
- E2E: high-zoom edit-box bounding rect fully inside the viewport;
  touch-selected topic shows the labelled Sửa button; search/library pick
  opens the map with the detail sheet absent.
