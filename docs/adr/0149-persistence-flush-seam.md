# 0149: Persistence flush behind one library seam

## Decision

All flush-then-mutate library operations go through the pure seam in
`src/lib/library-flush.ts`. Callers express intent (rename/add/remove/move
an entry, folder CRUD, trash, switch, lock, layout) and pass a
`FlushContext { lib, map, activeUpdatedAt }`; the seam flushes the
in-flight session map via `withActiveState` first, then applies the
mutation. No studio call site hand-assembles `withActiveState` +
`setLibEdited` any more.

This is the AGENTS.md rule ("pure map rules in `src/lib`, the component
renders") applied to the persistence seam: the "never lose the active
edit" invariant lives in one place instead of at ~20 call sites.

## Portable core and platform adapters

- Portable core: `src/lib/library-flush.ts` — pure `LibraryState`/`MapState`
  in, `LibraryState` out; no React, no DOM, no storage. It depends only on
  the existing pure rules (`mindmap.ts` entry ops, `library.ts` folder/trash
  ops), so it carries to another platform unchanged.
- Adapters: the React hooks (`useDeleteMap`, `useTemplates`,
  `useSharedMap`, `useCloudLink`) and `mindmap-studio.tsx` only supply the
  context, call an intent function, and hand the result to the existing
  `setLibEdited` persistence path. A different host (Flutter/Swift) would
  keep the seam and swap the adapter.

## Preserved semantics

Behaviour is identical to the hand-assembled sites:

- **updatedAt rule:** the default flush stamps the active entry's stored
  `updatedAt` (no bump). Sites that previously flushed at `Date.now()`
  (new-map creation from a template, persist effect) opt in explicitly via
  `opts.updatedAt`.
- **Trash:** deleting the active entry flushes at `now`; deleting another
  entry flushes at the stored `updatedAt`; the ≥1 live-entry blank floor is
  enforced inside `trashEntry`.
- **Undo:** untouched — the seam never creates history steps; session undo
  behaviour is unchanged because it operates on `SessionState`, not the
  library.
- **Folder cap:** `createFolder` returns `null` at the cap and writes
  nothing, exactly as the inline guard did.

## Tests

`src/lib/studio.test.mjs` (ADR0149 tests) covers the protocol as pure
state transitions: flush-before-mutate keeps the in-flight edit, the
updatedAt default/explicit rules, trashEntry's active-vs-other rule and
blank floor, and switch/lock/folder intent.
