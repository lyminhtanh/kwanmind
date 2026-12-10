# 0087 — Presentation can be scoped to one branch, with a next-branch jump and nearest-position resume

Status: PO decision (implementation pending). Supersedes nothing; narrows ADR 0028 (frozen preorder walk) and composes with ADR 0040 (branch focus) and ADR 0076 (presentation dim).

## Problem (EU round 2, flow 23, score 3)

`buildPresentationSteps` (`src/lib/mindmap.ts:684`) walks *every* topic at or below the entry Mức in preorder, including descendants of collapsed branches, regardless of scope. A presenter who only wants to show one Nhánh must still step through the whole Bản đồ, diving into collapsed hậu duệ, with no way to jump to the next nhánh and no memory of where they stopped (`presentationStartIndex`, `src/lib/mindmap.ts:413`, only starts at the selected topic or Tổng quan). Entry is a single whole-map button (`src/components/mindmap-studio.tsx:4659`, `enterPresentation` at `:2443` builds steps from the full map at `:2450`).

## Decision

### 1. Three presentation scopes, chosen at entry — never by editing mid-walk

| Scope | Root of the walk | Overview step shows |
|---|---|---|
| **Cả Bản đồ** (whole map) | all roots — today's behaviour | whole visible Bản đồ as at entry (ADR 0028) |
| **Một Nhánh** (one branch) | the branch root (see resolution below) + descendants | only that branch, exactly as at entry (collapsed flags preserved) |
| **Từ Chủ đề đang chọn** (from selected topic) | the selected Chủ đề + descendants | only that subtree, as at entry |

`buildPresentationSteps(state, maxLevel, collapsedAtEntry, scopeRootId?)` gains an optional scope root: absent = Cả Bản đồ (byte-identical to today); present = preorder walk confined to that subtree, still filtered by entry `maxLevel`. The frozen-snapshot, prefix-recompute (`presentationVirtualState`, `src/lib/mindmap.ts:708`) and restore-on-exit contracts of ADR 0028 are unchanged *within* the scope: virtual expansion may only expand ancestors **inside** the scope (ancestors of the scope root are never expanded, never shown as steps), and the snapshot is never mutated.

Scope resolution (deterministic, no dialogs):

- **Từ Chủ đề đang chọn**: the selected Chủ đề itself.
- **Một Nhánh**: if branch focus is active (ADR 0040, `focusedBranchId`) that branch root; else the top-level ancestor of the selected Chủ đề (the con of the Bản đồ root on its path — the same "branch" `branchFocusRoles` in `src/lib/branch-focus.ts` keeps clear); else (nothing selected, no focus) the entry is disabled with the reason in its tooltip/title, mirroring the blocked-Undo pattern, rather than silently presenting the whole map.
- Entry points: the existing whole-map Trình bày button keeps scope = Cả Bản đồ; the floatbar / node menu on a topic gains "Trình bày nhánh này" and "Trình bày từ đây"; the ⋯ menu keeps the whole-map entry (GLOSSARY.md:29, "Làm với Bản đồ này" group). Scope is shown in the presentation bar (e.g. "Nhánh: <root label> · 3/12") so the presenter always knows the phạm vi.

### 2. Collapsed branches: frozen at entry, in-scope only

Per ADR 0028 the step list never skips collapsed topics. Scoping does not change that: the Tổng quan of a scope respects collapsed-at-entry inside the scope; stepping into a collapsed descendant virtually expands it (and only it, on the clone). Topics **outside** the scope — collapsed or not — produce no steps and are never virtually expanded. If the scope root itself is collapsed at entry, its Tổng quan step shows it collapsed (children hidden) and its first topic step expands it.

### 3. "Nhánh tiếp theo" (next branch) button

The presentation bar (`src/components/mindmap-studio.tsx:5651` prev / `:5672` next) gains a third control between them: **Nhánh tiếp theo** (`presentNextBranch`). From any step it jumps to the first topic step of the next sibling branch at the scope's branch level (next child of the same parent as the current scope-root line; in Cả Bản đồ scope: next top-level branch; in Một Nhánh / Từ Chủ đề scope: next sibling subtree of the scope root. At the last sibling there is no next branch: the button shows dimmed with the reason "Đã ở nhánh cuối" (blocked-button pattern, GLOSSARY **Nút bị chặn**: `aria-disabled`, focusable/clickable to read the reason) and `B` is a no-op — it must never silently end the walk; only pressing Tiếp at the final step ends the walk, and scope is never widened). This is the escape from the "đi xuyên cả hậu duệ nhánh đã thu gọn" trap: one tap leaves the current branch without stepping through every descendant. Keyboard: `B` (unmodified, outside edit — presentation is read-only) beside the existing arrows/Space. Previous-branch is not added: đi ngược (ADR 0028 prefix recompute) already returns to earlier steps, and one extra button keeps the bar at three actions.

### 4. Nearest-position resume (lưu vị trí gần nhất), session-only

On exit, the session remembers, per Bản đồ + scopeRootId, the last presented topic step (topicId, not index — indices shift if Mức changes between entries). On re-entry to the same scope of the same Bản đồ it starts at that remembered step if it is still in the new frozen list at or below the new entry Mức; otherwise at the nearest surviving ancestor step inside the scope; otherwise the scope root step; otherwise Tổng quan. Priority on entry: (1) remembered position for that scope, (2) the currently selected Chủ đề if in scope (`presentationStartIndex` semantics, ADR 0071), (3) scope root, (4) Tổng quan. No persistence: nothing is written to the File bản đồ or storage (ADR 0028 "no presentation state is persisted" stands; this is in-memory session state like `focusedBranchId` in ADR 0040), and switching Bản đồ drops it.

### 5. Dim and chrome

ADR 0076 presentation dim (non-current topics at 25%, current keeps accent ring) applies unchanged within a scope; out-of-scope topics are not rendered in the scoped virtual state at all (the walk is confined), so no extra dim role is needed. Branch focus remains inert during presentation (ADR 0040); entering a scoped presentation does not set `focusedBranchId`.

## Glossary

Add/update in `GLOSSARY.md` at implementation time (not this ADR-only PR): **Phạm vi trình bày** (presentation scope — Cả Bản đồ / Một Nhánh / Từ Chủ đề đang chọn), **Nhánh tiếp theo** (button jumping to the next sibling branch step). *Avoid*: "slide nhánh", "chapter".

## Consequences / follow-ups (implementation ticket, not this PR)

- `buildPresentationSteps` optional scope param + `presentationVirtualState` scope-clamped ancestor expansion; pure-function tests for: scope confinement, collapsed scope root, next-branch at last sibling ends walk, resume nearest-survivor.
- Entry-point wiring (floatbar/node menu, ⋯ menu unchanged), present-bar scope label + third button, `B` key, VI/EN strings via the design-token/strings system (no hardcoded colours; dim reuses ADR 0076 tokens).
- V1 limits kept from ADR 0028/0040: no persisted position, no scope switch mid-walk (exit and re-enter), no previous-branch button.
