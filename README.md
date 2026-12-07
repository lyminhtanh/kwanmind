# Kwanmind

Vẽ ý nghĩ, nhẹ như mây. Sơ đồ tư duy dễ thương: chức năng gọn như
SimpleMind, giao diện yên tĩnh như một ứng dụng đọc.

A mind map opens with the sample topic tree (Next Token Prediction /
Dự đoán token kế tiếp). Draw, collapse, check off, cross-link, switch
between the map and its Dàn ý, and export the map as JSON — all in the
browser, no account. See `GLOSSARY.md` for the locked vocabulary and
`docs/design.md` for the visual spec and brand.

## Run locally

```bash
npm ci
npm run dev        # http://localhost:3000
```

## Checks

| Command | What it proves |
|---|---|
| `npm run lint` | ESLint passes |
| `npm run typecheck` | Next typegen + `tsc --noEmit` |
| `npm run test:unit` | Pure map logic in `src/lib/mindmap.ts` |
| `npm test` | Playwright end-to-end (builds and starts the app) |
| `npm run build` | Production build |

## Map file format

Import and export use the lesson-mindmap JSON shape (ADR 0003):

```json
{
  "langs": ["en", "vi"],
  "root": {
    "t": { "en": "Tokenizer", "vi": "Bộ tách token" },
    "d": { "en": "Splits raw text into tokens.", "vi": "Chia văn bản thành token." },
    "l": 2
  }
}
```

`t` is topic text per language, `d` the definition, `l` the level (1–3),
`c` the child topics.

## How it ships

Branch → PR → CI green → merge to `main` → Vercel production; PRs get a
preview. Full rules in `docs/devops.md`; decisions in `docs/adr/`.

## Current limits

The map lives in this browser only (localStorage + JSON backup). Lasso
selection, pinch zoom and touch long-press are not in v1 — see
`docs/design.md` for the full list.
