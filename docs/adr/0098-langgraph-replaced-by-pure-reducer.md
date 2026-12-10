# Replace LangGraph with pure reducers behind the existing interfaces

Status: Proposed (supersedes the engine sentence of ADR 0015; ADR 0014's "pure
reducer, not a graph runtime" restored in substance).

## Evidence (origin/main cabd7a3, measured 2026-12-10)

- `@langchain/langgraph` ^1.7.7 (`package.json:21`) is imported by exactly two
  files: `src/lib/guide/first-map-machine.ts:7` and
  `src/lib/guide/setup-machine.ts:5` (both `Annotation, END, START, StateGraph`
  from `@langchain/langgraph/web`, plus `RunnableConfig` type-only from
  `@langchain/core/runnables` at `first-map-machine.ts:8`,
  `setup-machine.ts:6`). Transitive in `package-lock.json`:
  `@langchain/langgraph-checkpoint`, `@langchain/langgraph-sdk`, `@langchain/core`.
- Neither graph uses any LangGraph runtime feature beyond one-shot invoke:
  every node edge goes straight to `END` (`first-map-machine.ts:146-155`,
  `setup-machine.ts:138-144`), one conditional edge out of `START` routes by
  `event.type` (`first-map-machine.ts:124-145`, `setup-machine.ts:122-137`),
  then `graph.invoke({...state, event}, {configurable:{services}})` at
  `first-map-machine.ts:164` / `setup-machine.ts:151`. No checkpointing,
  interrupts, streaming, subgraphs, or multi-step node chains. Each node body
  is already a plain `(state, services) => Partial<state>` function — the
  `go()` history helper (`first-map-machine.ts:33-38`,
  `setup-machine.ts:73-77`) is copied identically in both files.
- This contradicts ADR 0014 (`docs/adr/0014-assistant-first-map-guide.md:3`:
  "the state machine is a pure reducer behind one services interface, not a
  graph runtime"), which ADR 0015 superseded for the engine only, cloning
  flows from a reference app. The states, events, and services interfaces
  never changed — only the engine wrapping them did.
- Bundle: on-disk `@langchain/langgraph` 6.0M, `@langchain/core` 14M,
  `langgraph-sdk` 7.9M, `langgraph-checkpoint` 804K (node_modules of the main
  clone). Built chunk containing `StateGraph` (main clone `.next`, indicative,
  not this worktree): 1,015,106 bytes raw / 275,186 bytes gzip.
- Lazy loading today is only half-true: first-map is dynamically imported at
  first flow event (`src/components/mindmap-studio.tsx:4479`), but
  `GuideSetupCard` statically imports values from `setup-machine`
  (`src/components/studio/GuideSetupCard.tsx:5-11`,
  `loadSetup`/`saveSetupState`), and `GuideSetupCard` itself is statically
  imported by `GuidePanel` (`src/components/studio/GuidePanel.tsx:12`).
  So the setup graph rides along whenever the guide panel chunk loads,
  despite the `loadMachine()` dynamic import at `GuideSetupCard.tsx:35-37`.

## Options

1. **Keep LangGraph as-is.** Cost: ~275 KB gzip of runtime+SDK+checkpoint
   pulled for a single `switch(event.type)`, two heavy transitive deps,
   upstream breaking-change surface (LangGraph JS pre-2.0 churn) for zero
   features used, and the ADR 0014/0015 contradiction stays. Benefit: none
   currently exercised; only pays off if a future flow genuinely needs
   checkpoint/resume mid-event — persistence is already hand-rolled
   (`first-map-machine.ts` returns clean state stripped by caller;
   `setup-machine.ts:163-214` versioned localStorage with `checking` reset).
2. **Replace with hand-written pure reducers (recommended).** Convert each
   node to a function and the `START` conditional edge to a `switch` — the
   node bodies need no logic change, only the `config.configurable.services`
   plumbing becomes a plain second argument. Keep public signatures
   `runFirstMap(state, event, services)` (`first-map-machine.ts:157-161`) and
   `runSetup(state, event, services)` (`setup-machine.ts:146-150`) so callers
   (`mindmap-studio.tsx:4479-4480`, `GuideSetupCard.tsx:54-55`) and existing
   tests (`first-map.test.mjs`, `setup-machine.test.mjs`) are untouched.
   Move persistence helpers (already separable, `setup-machine.ts:161-214`)
   into `setup-persistence.ts` so `GuideSetupCard`'s static import no longer
   drags the machine. Cost: ~1 focused PR rewriting 391 lines across two
   files, mechanical, covered by existing tests. Risk: low — no behaviour
   surface; `busy` guard (`first-map-machine.ts:162`) and `AbortController`
   timeout race (`:89-105`) move verbatim. Gain: remove 4 packages
   (langgraph, core, checkpoint, sdk) and ~275 KB gzip; ADR 0014 substance
   restored; lazy-load question becomes moot for setup.
3. **Lazy-load only (fix the split, keep LangGraph).** Split
   persistence/state types out of `setup-machine.ts` so
   `GuideSetupCard.tsx:5-11` imports only light modules, keep the dynamic
   `loadMachine()` for the graph. Cost: small PR, keeps deps and churn risk;
   users who open the guide still pay ~275 KB gzip on a slow connection for
   an event router. This is a fallback if Option 2 is rejected, and its
   persistence-split step is worth doing under Option 2 anyway.

## Decision

Adopt Option 2: replace both StateGraphs with pure reducers behind the
unchanged `runFirstMap`/`runSetup` interfaces, extract setup persistence,
drop `@langchain/langgraph` (+ core/checkpoint/sdk transitive) from
`package.json`. No feature-code behaviour change; this ADR is the only
change in its PR. Implementation follows in a separate PR with existing
`first-map.test.mjs` / `setup-machine.test.mjs` as the acceptance check,
plus a bundle diff showing the removed chunk.
