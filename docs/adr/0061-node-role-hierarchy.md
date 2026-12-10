# Node roles Root → Branch → Leaf are presentation derived from tree position

A node's role is derived from tree structure, never from its lesson-depth `level` field alone: root is topic `id 1`, branch is a direct child of the root (`parent === 1`), and leaf is every other node (`nodeRole` in `src/lib/mindmap.ts`). Roles are presentation only — they do not change Gọn/Chi tiết/Đầy đủ (`visibleTopics`/`maxLevel`), stored data, or topic colour.

**Amended by ADR 0067**: root is now any topic with `parent === 0` and branch is any direct child of a root, so a multi-root Bản đồ gives every root the root role (width ceiling, fonts, hull parenting) instead of only id 1. The id-1-only derivation above remains exactly correct for one-root maps.

## Decisions (v1)

- **Branch hulls off by default, toggle kept** (amends ADR 0036): `hullOn` now defaults to off per map on this device; users who enable hulls keep them on screen and in PNG/PDF export exactly as before (`showHulls`). Removing hulls entirely would supersede ADR 0036 and is deferred until real usage shows the toggle is unwanted.
- **Root stretches wider, still bounded**: in auto-like layouts the root topic (id 1) may grow to `AUTO_NODE_W_MAX_ROOT` (420px) instead of 320px so long root labels truncate less; it is still clamped and ellipsised — "never truncate" is not promised for arbitrary text, and free layout keeps 200px nowrap unchanged. Depth columns still start after the widest node of the previous column.
- **Leaf text smaller, with a floor**: leaf primary text is `--text-node-leaf` (0.75rem) on canvas and 12px in PNG/PDF export (`LEAF_FONT_SIZE`); branch/root stay 14px-equivalent. Easy-read overrides the leaf floor to 16px × text-scale, so leaf text never drops below that in easy-read. Leaf colour is unchanged — smaller text must still pass the ADR 0042 contrast gate (≥7:1 text); opacity-based "soft" leaf colour for primary text is rejected.
  - **Amended by ADR 0062**: on *screen* the leaf floor is now 14px (`--text-node-leaf: 0.875rem`) and branch/root are 16px (`--text-node-branch`); export keeps 12px/14px. The parity contract below no longer covers leaf font size between screen and print.
- **No role background colours in v1**: root bold background and pale branch background are deferred. Making `palette.root` a text background would need a root-text pair passing ≥7:1 on every shipped palette (night/sky/warm do not meet that with light text today), and any branch background must first decide precedence against per-node topic colour (ADR 0041/0042). Until that decision and gate extension land, existing topic colours win and root keeps its emphasized border. This is the conditional part of the PO brief, not an oversight.
- **Parity is one contract**: canvas, PNG/SVG and PDF renderers must implement the same role rules (hull default flows from the one `hullOn` preference into both exports; PDF is a separate implementation and must mirror leaf font size). Tests pin role derivation, root width ceiling, and the exported leaf font size.

## Consequences

Maps simply open without dashed branch hulls (one tap re-enables). Long root titles wrap to fewer ellipses. Leaf nodes read slightly lighter in size hierarchy. Changing gallery/custom palettes later must extend the ADR 0042 gate to any new role text/background pair before shipping role backgrounds.
