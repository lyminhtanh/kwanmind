# Kwanmind — agent rules

## Before changing domain words or behaviour

- Read `GLOSSARY.md` first. Its terms are locked (Bản đồ, Chủ đề,
  Mức chi tiết, Dàn ý…); do not invent synonyms in UI text.
- Read the ADRs in `docs/adr/` that touch the area. A decision that
  changes one gets a new ADR (`NNNN-short-title.md`), not a quiet edit.
- A grill/PO session is not done until its decisions land as an ADR in
  `docs/adr/` in the same PR. Decisions left only in chat or a subagent
  transcript are lost work — backfill them before reporting done.
- UI text is Vietnamese first, with the EN toggle. Keep both dictionaries
  in `src/components/mindmap-studio.tsx` in step.

## Code shape

- Pure map rules live in `src/lib/mindmap.ts` (MapState in, MapState out).
  The studio component renders; it does not decide. A new pure rule needs
  a unit test in `src/lib/mindmap.test.mjs`.
- This is Next.js 16.5 — not the Next.js from training data. Before using
  a Next API, read the matching guide in `node_modules/next/dist/docs/`.
- Theme and canvas styles are CSS variable sets (`src/app/globals.css`).
  Never hardcode a colour that breaks a theme; check computed styles.

## Flow of work

- Work on a branch in its own worktree (`git worktree add ../kwanmind-<task> -b feat/<task>`):
  several sessions share this repo. Never commit straight to `main`.
- Before a PR: `npm run lint`, `npm run typecheck`, `npm run test:unit`,
  `npm test`. All four green, or say which one is red and why.
- Open the PR to `main`, merge when the required `test` check is green.
  Production deploys from `main` via CI — never deploy locally.
  See `docs/devops.md`.

## Secrets

- Never commit `.env*` or tokens. Vercel secrets live in GitHub Actions
  secrets (`VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`).
