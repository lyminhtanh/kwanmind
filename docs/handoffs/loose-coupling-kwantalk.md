# Handoff — reuse the loose-coupling feature-package pattern in Kwantalk

Date: 2026-12-08. Focus for the next session: take the loose-coupling
feature-package architecture proven in Kwanmind (research + Pomodoro pilot)
and adapt it in Kwantalk. This document points at existing artifacts instead
of repeating them.

## Pomodoro: done

- Merged: PR #47 in lyminhtanh/kwanmind (verified live again at handoff
  time: state MERGED). ADR 0027 in that repo's main
  (`docs/adr/0027-optional-features-lazy-packages.md` on origin/main; a
  stale local checkout may not show it — fetch first).
- Live: GitHub Pages serves the new build. Vercel production still served
  the previous build at last check because the free-tier daily deployment
  quota was exhausted; code/tests were green on CI. Re-check before quoting
  Vercel status.
- What shipped: opt-in lazy package "Hẹn giờ tập trung" (Focus timer) behind
  a static in-repo registry; host knows only loaders + port interfaces;
  package chunk verified absent from first-load chunks; service worker pins
  enabled packages' chunks for offline.

## Artifacts to read first (do not duplicate)

Kwanmind repo (origin/main):
- Research: `docs/research/loose-coupling-feature-packages.md` — the full
  audit of both apps, option comparison, Pomodoro worked example, reuse
  table, phased rollout, risks. Read sections 2, 3 and 5 first.
- Pilot implementation: `src/lib/features/registry.ts`,
  `src/lib/features/ports.ts`, `src/features/pomodoro/` (engine, storage,
  panel, controller), wiring in `src/components/mindmap-studio.tsx`,
  service-worker pinning in `public/sw.js`.
- Decisions: ADR 0027 (packages behind ports), ADR 0015 (LangGraph lazy
  loading), ADR 0016 (design tokens), ADR 0008 (icon-only chrome),
  ADR 0011 (Easy-to-read mode).
- Spec/backlog: `docs/specs/product-spec.md`.

## The pattern worth reusing (one paragraph)

Optional features ship as first-party lazy packages listed in a static
in-repo registry (`id -> dynamic import() loader` plus a manifest: version,
minimum host-API version, contributed commands, declared ports, storage
namespace). Packages are off by default, load only when the person enables
them, talk to the host only through narrow ports (read selection, one
recorded write through the normal commit path, clock, namespaced storage,
in-page notify, command/chip slots), and are removed by deleting the
package plus its registry line. The service worker pins enabled packages'
chunks so they keep working offline. Module Federation was rejected for
both apps: single-owner first-party code does not need runtime remotes.

## How to reuse it in Kwantalk (next session plan)

Source repo: the sibling Kwantalk checkout (`pimsleur-webapp`; its working
tree may be on an old branch — read `origin/main` refs, verify with
`git grep origin/main -- <path>`).

1. Audit what is already lazy there: guide flows (LangGraph, loaded on
   first flow event), speech/TTS (`src/lib/speech/`, voice cache), community
   publish flow, sync backends. Note chunk/bundle evidence that exists in
   that repo; do not invent measurements.
2. Run a PO session in that repo (its own glossary/ADR conventions) to pick
   ONE pilot package. Suggested candidates, in order:
   - TTS voice package — already lazy-ish, metered cost, clear opt-in,
     bounded ports (speak text, cache clips, player state). Likely best.
   - Community publish/unpublish package — exists as a guide flow; good
     second pilot for the registry shape.
3. Copy the *shape*, not the code: registry + manifest + ports in that
   repo's idiom (its stack is also Next.js, so `next/dynamic` / dynamic
   `import()` and the service-worker pinning trick transfer directly;
   chunk naming differs under Turbopack — pin by content marker as the
   Pomodoro PR did).
4. Keep shared material at spec level between the two apps: state-machine
   definitions, design-token values, and behaviour tests can be copied with
   attribution; do not create a shared npm package until a second real
   consumer exists (research conclusion).
5. Land an ADR in Kwantalk first (its numbering), then implement the pilot,
   then measure first-load chunks before/after (grep build output for a
   package-only marker string out of first-load HTML).

## Kwanmind state worth knowing (context, not the task)

- Bouquet of PO decisions already made whose implementations are still
  queued in Kwanmind (do not redo the PO work): Presentation mode,
  OPML import/export, Find & replace, Library search, topic links +
  branch boundaries, custom canvas styles, top-down layout, left-nav
  Library entry, Google Drive backend (code merged; real OAuth client env
  and manual Drive checklist still pending on the owner), pricing
  (explicitly deferred; user said free for now).
- Deployment: Vercel is the production origin, GitHub Pages is a live
  static mirror from the same main builds; repo is public with MIT license.
- Hard rules learned here: PO sessions end only when the ADR file exists
  in the same PR; verify PR/CI/live status with tools before reporting;
  work in a fresh worktree per batch; poll CI briefly, merge on the
  required `test` check.

## Suggested skills for the next agent

Load these with the Skill tool before starting the Kwantalk work:

- `research` — audit Kwantalk's current lazy-loading/bundle state against
  primary sources before proposing the pilot.
- `grill-with-docs` — run the PO session inside Kwantalk so decisions land
  as ADRs/glossary updates in that repo.
- `implement` (or `implement-spec`) — after PO decisions, build the pilot
  package on a worktree branch.
- `code-review` — before opening/merging the pilot PR.
- `handoff` — again, if the Kwantalk session needs another fresh agent.

A candidate skill `po-agent-loop-adr` (the PO↔implementer loop used here)
is staged in Skills → Pending review in this KiroCrew install; use it only
once approved/live. It is not required for the Kwantalk pilot.

## Redactions

No secrets, tokens, or personal data are included in this document. The
OAuth client ID for any future Google integration is public build config
by design; never copy real key material into docs or briefs.
