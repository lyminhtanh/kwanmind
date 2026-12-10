# A Bản đồ is a forest: many root topics, roles from position (ADR 0067)

A Bản đồ may hold several **Chủ đề gốc** (root topics) as disconnected trees in one map — no hidden super-root. The core state already walks by `parent`, so a root is simply a node with `parent === 0`; root order is the order roots appear in the `nodes` array and drives Dàn ý, layout stacking and export order. This ADR lands phase 1 (read/display a forest); creating a second root in the UI, multi-root File wrapping and OPML import of many top-level outlines are phase 2.

## Decisions

- **Role from position, not id**: `nodeRole` derives root := `parent === 0`, branch := parent is a root, leaf := otherwise (amends ADR 0061, which fixed id 1 / `parent === 1`). The 1-arg legacy form keeps the old fallback for single-root callers. Auto-layout sizing follows the same rule: every root gets the root width ceiling and char measure; children of any root size as branches (`parentIsRoot`).
- **Layout per root, stacked**: each auto-like layout (auto, topdown, balanced, radial) lays out every root tree in its own frame with the existing single-tree algorithm, then stacks the frames in root order with a fixed `ROOT_LAYOUT_GAP` (72px) and no overlap — vertical for auto/balanced/radial, horizontal for topdown (amends nothing about the single-tree geometry). **A single-root map produces exactly the pre-forest result**; this is pinned by tests. Free layout never moves nodes.
- **Forest consumers**: Dàn ý (`flattenOutline`), search, presentation steps and branch hulls walk every root in array order. PNG/PDF exporters use the same state-aware `nodeRole`, so secondary roots get root border/fonts and their children branch fonts.
- **OPML export**: one top-level `<outline>` per root (amends ADR 0029). A single-root map exports exactly one outline as before; import still wraps many top-level outlines under one synthetic root in phase 1.
- **File format unchanged in phase 1** (ADR 0003 stands): a one-root map serializes byte-identically to before — no new field. The phase-2 wrap-under-a-temporary-synthetic-root with an `mr` marker is specified here as the agreed direction (old readers keep every tree, roles degrade to Branch; new readers unwrap) but is **not** implemented in phase 1.
- **First-load anchor**: on narrow first load a multi-root map anchors on the centre of the whole visible bounds; a single-root map keeps the PO-M5 anchor on the root. `fitView` itself already centred on bounds.
- **Guards unchanged in phase 1**: delete/move/icon guards still protect topic id 1 only; generalising them to every root (and allowing confirmed deletion of a secondary root while another remains) is phase 2. The Sprout stays on the first root only (ADR 0005 brand rule untouched).

## Consequences

Existing maps, files and tests are untouched in shape and behaviour. Forests reach the screen today via share-links and OPML re-import; phase 2 adds the "Thêm Chủ đề gốc" creation entry, guard generalisation, multi-root File round-trip and OPML import of many top-level outlines as real roots.
