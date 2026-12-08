# Handoff — current state (2026-12-08)

Read this first in a fresh session, then `AGENTS.md` and `GLOSSARY.md`.
Everything shipped is already recorded in specs/ADRs/PRs — this file only
indexes them and lists what is running or queued. Do not re-decide shipped
decisions; reopen one only with new evidence, via a PO session.

## Shipped (on main, get details from the artifacts)

- Release: `v1.0.0` tag + GitHub Release (PR #52). Work merged after the
  tag (find/replace, top-down, floatbar fix, burger/cloud toggle, library
  search, external link) is post-1.0.0 and not yet tagged.
- Deployments: Vercel production (primary) and a live GitHub Pages static
  mirror from the same main builds. Vercel free-tier daily quota
  periodically lags production behind main — check the live chunk before
  claiming Vercel has a feature; Pages usually updates first.
- Core product: canvas mind maps (auto/free/top-down layouts, pinch, fit),
  library folder tree with search and per-map cloud links (File System
  Access + Google Drive backend), PNG/PDF/OPML export-import, outline with
  search, find & replace, presentation mode, editing lock, Easy-to-read
  mode, typing model (IME-safe), Map guide assistant (LangGraph, lazy) with
  optional BYO Cloudflare Worker AI guide answers, lazy Pomodoro package.
- Authoritative records: `docs/specs/product-spec.md`, `docs/adr/`
  (0001–0032; highlights: 0006/0012 sync, 0008/0013/0031 header entry
  points, 0014/0015/0017 assistant, 0016 design tokens, 0021 typing,
  0022/0023 canvas sizing/full-bleed, 0024 mobile outline-first,
  0025 lock, 0026 Drive backend, 0027 feature packages, 0028 presentation,
  0029 OPML, 0030 top-down, 0032 external links),
  `docs/research/` (SimpleMind/iThoughts, user feedback, loose coupling,
  MindNode), and `docs/handoffs/loose-coupling-kwantalk.md` for the
  Kwantalk reuse plan.

## Running / queued at handoff time

- Running: Custom canvas styles implementer (spawned 2026-12-08, tinsel
  model; no streamed turns seen at handoff check — if it is dead, relaunch
  from decisions PO-ST in the session transcript for that run, or re-brief
  from the summary: six canvas colors, localStorage-only runtime styles,
  contrast guard, editor in the Display popover, PNG/PDF parity, ADR next
  free number).
- Decided, not yet implemented (in this order):
  1. Branch boundaries (PO-EN second PR; decision summary is in the
     external-link ADR follow-up notes and the PO transcript referenced
     from PR #59's session — derived hulls in Auto layout only, view
     toggle, not stored).
  2. Bot phase 2 (per-topic Q&A, voice practice) — PARKED by user
     instruction to skip bot work; needs its own PO session later.
  3. Pricing — PARKED by user instruction (product is free for now).
  4. Lasso multi-select — parked until real user evidence.
  5. Radial/balanced layouts — parked (top-down shipped; radial needs a
     no-overlap spike at depth ≥3).
  6. .itmz/.mm/Markdown import — parked after OPML shipped.
- Owner actions still open: create the Google OAuth web client and set
  `NEXT_PUBLIC_GOOGLE_CLIENT_ID` in Vercel + GitHub repo variable, then
  redeploy (Drive features show "not configured" until then); run the
  manual Google Drive checklist recorded in PR #46; Vercel quota resets
  itself daily.

## How work happens here (do not rediscover this)

- Flow: PO session (decisions only, numbered PO-XX) → implementer agent
  (frontier check, own worktree branch, gates, PR, merge on green `test`,
  verify live) → orchestrator reports with PR link and live checks.
- Every PO batch lands its ADR in the same PR, written migration-ready:
  platform-independent core (data, state machines, tokens, interaction
  semantics) separated from host adapters, so Flutter/Swift ports stay
  possible. Verify the ADR file exists before reporting done.
- Parallelism: read-only PO sessions may run in parallel (max ~3);
  heavy implementers are serialized or at most two at a time. Fresh
  parallel spawns have died with SIGKILL under memory pressure before —
  prefer continuing the proven implementer conversation, check host
  resources first, and commit early in long runs.
- Always pass the session model explicitly on spawns
  (`opencode/tinsel-alpha-free` in this install).
- UI work goes through design tokens only (`src/app/tokens.css`); no
  hardcoded colors or one-off visual values in components.
- Never commit to main directly; one worktree + branch per batch, PR to
  main, merge on the required `test` check, short CI polls (no long
  waits), then verify production/Pages live before reporting status.
- Report in Vietnamese, short: PR link, checks actually run, screenshot
  or live evidence, what is explicitly not done yet.

## Suggested skills

Load with the Skill tool before starting the matching phase:

- `research` — any new competitor/evidence question (primary sources,
  single Markdown file in `docs/research/`).
- `grill-with-docs` — any new PO session; decisions must land as ADRs.
- `implement` / `implement-spec` — build a decided batch on a worktree.
- `code-review` — before merging a large batch.
- `handoff` — when handing this session to a fresh agent again; save the
  file in `docs/handoffs/` in this repo (owner preference, overrides the
  skill's temp-dir default).

A candidate skill `po-agent-loop-adr` capturing the loop above is staged
in Skills → Pending review in this KiroCrew install; use it only once
approved/live.

## Boundaries

- Kwantalk app changes belong to the `lyminhtanh/kwantalk` repo only; the
  sibling home-lab checkout is a frozen reading source, never a push
  target.
- No map content leaves the device except through the user's own cloud
  file / their own Worker, per ADRs 0006/0012/0017/0026.
- This handoff contains no secrets or personal data beyond public repo
  identifiers already visible on GitHub.
