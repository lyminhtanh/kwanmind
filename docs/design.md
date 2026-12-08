# Kwanmind — design spec

The visual spec is the HTML mockup supplied with the project request,
kept at `docs/mockup/kwanmind-mockup.html` (2026-12-07): one self-contained page with a working
map, a brand tab, a UX research tab and a shortcuts table. This repo ports
the working map and the shortcuts table into the app; the brand rules are
recorded here, and the research findings live in `GLOSSARY.md` vocabulary
and ADR 0004/0005 rather than as an in-app tab.

## Brand (from the mockup)

- **Name**: Kwanmind — a play on *kawaii* and *mind*. Wordmark: **Kwan**mind.
- **Tagline**: VI "Vẽ ý nghĩ, nhẹ như mây." EN "Mind maps, soft and simple."
- **Mascot**: a small unicorn. It is the Chủ đề gốc, the logo, and the
  empty/offline face. It never appears inside topic text.
- **Light kawaii**: the shell stays monochrome and quiet like a reading
  app. The cuteness is the mascot, rounded shapes (999px pills, 14–24px
  radii) and mint.
- **Voice**: short, soft, warm. Vietnamese and English. No exclamation
  stacks, no urgency.

## Palette

| Token | Value | Use |
|---|---|---|
| `--accent-soft` (primitive `--c-mint-200`) | `#8FE3CF` | Mascot, selected outline row, search mark |
| `--accent` (primitive `--c-mint-600`) | `#1C9C85` | Accent on light |
| `--accent` on dark (primitive `--c-mint-accent-dark`) | `#6EE7CF` | Accent on dark themes |
| `--ink` | `#0B0B0B` | Text on light |
| `--surface` | `#F6F6F5` | Surface on light |
| Blush | `#FFB3C7` | Mascot only |
| Lavender | `#C4B5FD` | Mascot only |
| Horn | `#FFD98A` | Mascot only |

All component colors consume the semantic tokens in `src/app/tokens.css`
(primitives → semantic → component); raw hex lives only there, in
`export-image.ts` palettes (parity-tested), and in the mascot.

Type: system stack (`system-ui, "Segoe UI", Roboto, "Be Vietnam Pro", sans-serif`), weights 400/600. Canvas styles Mono (default), Sky, Warm, Night
are CSS-variable sets on the stage; UI themes are `auto` (follows the OS),
`light`, `dark` and `contrast`.

## Known gaps against the mockup

Deliberate v1 cuts, so the studio stays small and testable:

- No lasso (rubber-band) selection, no pinch zoom, no two-finger drag.
- No long-press multi-select on touch; Ctrl/⌘+click and Shift+click work.
- In Bố cục tự động, dragging vertically does not reorder siblings yet;
  dropping on a topic still re-parents, and empty drops snap back.
- The brand and UX-research tabs of the mockup are docs here, not pages.

Everything else in the mockup's Shortcuts table is implemented and shown
under the studio: Tab child, Enter sibling, double-click edit, Esc /
Ctrl+Enter to finish, Shift+Tab split, Ctrl/⌘+L cross-link, Del delete,
Ctrl/⌘+Z undo/redo, double-click empty space to add at that spot.
