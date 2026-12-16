---
name: auto/po-agent-loop-adr
description: Run a product-owner grill loop that ends in verified implementation PRs with migration-ready ADRs
triggers: PO session, product owner, grill with PO, mở phiên PO, PO decisions, ADR stop condition
source: auto
session_key: dashboard:chat-68-1796619751
created_at: 2026-12-08T01:04:54+00:00
---

# po-agent-loop-adr (auto-generated)

## When to use

The user wants product decisions made through a PO (product owner) agent and then implemented, instead of the orchestrator deciding alone. Use for: a new feature area needing a spec, a UX/architecture revision, a batch of independent features needing one decision session each, or a follow-up that reopens shipped decisions. Do not use for a one-line bug fix with no product choice, or when the user has already made the ruling in their own words — then implement directly and record an ADR if the repo rules require one.

## Roles

- **Orchestrator (you)** — owns briefs, sequence, verification, and the user-facing report. Only you talk to the user; specialists never loop on each other.
- **PO agent** — reads the brief, evidence, code and prior ADRs; returns numbered decisions only. It does not write code, docs, or the ADR file itself.
- **Implementer agent** — checks the PO frontier, then implements one bounded batch in a worktree, opens a PR, merges on green required checks, and verifies the result live. It may not invent product decisions: anything ambiguous goes back to the PO as numbered questions.

## Steps

1. **Ground before briefing.** Read the repo's rules (AGENTS.md equivalent), glossary/terminology, existing ADRs in the touched area, and the current spec/backlog section. Pull the working tree to latest origin first — a stale checkout silently produces decisions against old code.
2. **Check resources before any spawn wave.** Call the host resource-status tool. Read-only PO sessions are light; implementation runs (installs, builds, browser tests) are heavy. Serialize heavy runs; allow at most two read-only PO sessions in parallel, and only when memory headroom is ample.
3. **Pass the session model explicitly** on every spawn/continue, so workers inherit this session's model instead of a gateway default. Prefer continuing the previous PO run (it carries the decision history) over fresh parallel spawns.
4. **Brief the PO as a decision contract.** Each brief states: the one question (one feature per session), ready inputs (file paths, screenshots, research, prior ADR numbers), hard constraints and red lines from earlier rulings, and the exact output shape — numbered decisions (`PO-<letter><n>`), one verdict label per item, acceptance criteria, parked/deferred items named explicitly, and the ADR the implementation must land. Tell it to inspect the real code/evidence and cite files; no invented analytics.
5. **Read the PO result in full** (transcript file), not just the preview. Check it against the current code and prior ADRs; where it conflicts with an ADR or glossary term, that conflict must be explicit (supersede, don't quietly edit).
6. **Forward to the implementer with a frontier check.** The brief names the PO output path, the exact batch scope (one PR), out-of-scope items, and the stop condition. Instruct: if any decision is genuinely ambiguous, stop and return numbered questions for the PO — do not guess and do not start coding.
7. **Implementation rules for the implementer** (put these in every brief):
   - Work in its own git worktree on a named feature branch; never commit to the default branch. Several sessions may share the repo.
   - Run the repo's full gate set before opening the PR (lint, typecheck, unit, e2e — adapt names to the repo), or state exactly which gate is red and why. Update e2e locators/coverage for moved UI instead of deleting coverage.
   - Land the ADR **in the same PR** (see checklist below). If the PO drafted ADR text verbatim, save it verbatim and verify the file exists before reporting done.
   - Open the PR, merge only when the required check is green (short polls, never one long blocking wait), then verify the deployed/live result (HTTP status, a marker string, or a screenshot) before claiming success.
8. **Loop per feature, serialize implementations.** After each merge, report, then brief the next PO session or next implementation in queue order. Parked items stay parked until the user or a later PO session with new evidence reopens them.
9. **Report to the user per batch:** PR link (full markdown URL), checks actually run with counts, one screenshot or live-verification line, what is explicitly not done yet, and the next queued item. Never report status from memory — re-read PR/CI/live state in the turn you report it.

## ADR checklist (migration-ready)

A PO session is **not done** until its decisions land as an ADR file in the implementation PR. A chat transcript, a spec paragraph, or a sub-agent result file does not count. Verify the ADR file exists on the target branch before saying done.

Write each ADR so the product can be ported to another platform (e.g. Flutter, Swift) without reading the current implementation:

- **Portable core** — the decision stated implementation-free: data model and file formats, state machines (states/events/transitions/guards), interaction semantics, design tokens (values, not class names), and error/edge behaviour.
- **Platform adapters** — a short list naming what is specific to the current stack (UI framework, storage API, build/deploy) and what a port must re-implement behind the same interfaces.
- **Supersession** — which earlier ADR sentences it replaces, verbatim scope; never silently edit an old ADR to match a new decision.
- **Numbering** — use the next free number at implementation time; parallel PO sessions must not hard-code a number that collides.
- Match the repo's existing ADR format (filename pattern, length, tone) — read the last two ADRs before drafting.

## Gotchas

- **Fresh parallel spawns die under memory pressure.** Several dedicated-process sub-agents started together have been SIGKILLed mid-run and returned nothing. Continue the existing PO conversation instead, one heavy run at a time; if a run is killed, rerun it serially with a shorter brief rather than re-parallelizing.
- **A busy conversation cannot be continued.** `conversation_busy` means wait for its completion event; do not spawn a duplicate for the same topic.
- **Stale checkout, stale decisions.** Sub-agents share the workspace; if local main lags origin, their reads are against old code. Fetch/pull (fast-forward only, on a clean tree) before briefing.
- **PO decisions are not implementation.** A PO verdict like "do X next" still needs the implementer's frontier check, worktree, gates, and PR. Never report a feature done from a PO answer alone.
- **Scope creep is the default failure.** Every brief needs an explicit out-of-scope list and a "stop after this batch" condition; parked items (with the evidence that would reopen them) go in the report, not in the code.
- **Secrets and placement:** briefs must state what may never enter the repo or a client bundle (API keys, tokens); server-side names may be mentioned, values never read or printed.
