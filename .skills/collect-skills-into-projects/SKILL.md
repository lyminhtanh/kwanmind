---
name: collect-skills-into-projects
description: Vendor every skill a project actually uses into that project's own `.skills/` directory so the setup travels to any machine. Use when the user says "save skills into this project", "/collect-skills-into-projects", "copy skills into the repo", or asks that future work on another machine keep the same skills (orchestrator-pool, wireframe, screenshot-audit, grill, etc.).
---

# Collect skills into projects

Copy the skills a project has actually used — global ones included — into
`<repo>/.skills/<skill-name>/` so a fresh machine can install them from the
repo alone. The vendored copies are snapshots; the global originals remain
the source of truth upstream.

## 1. Inventory what was used

Collect from, in order:

1. The current conversation: every `$skill-name`, skill invocation, and
   skill the user named ("such as orchestrator, wireframe, ...").
2. Project history if available: handoff/audit docs in the repo that name
   skills (`docs/audits/`, `docs/handoffs/`), pool/PO reports.
3. Memory/lessons tools if present (previous sessions' skill usage).

Do not vendor the entire global library. Only skills with evidence of use
in this project. When unsure about a borderline skill, list it as a
candidate in the PR body instead of silently copying.

## 2. Locate sources

Check both homes (first hit wins):

- `~/.kiro/crew/skills/<name>/` and nested groups (`auto/<name>/`,
  `kirocrew-dev/<name>/`, `skillsh/<name>/`)
- `~/.agents/skills/<name>/`

Record the exact source path per skill for the README table. A skill found
by `skill_search` whose key differs from its folder name: copy the folder,
keep the folder name as the vendored name.

## 3. Copy

Into a fresh worktree of the project (never commit straight to the default
branch; several sessions may share the repo):

```
cp -r <source> <worktree>/.skills/<name>/
```

Exclude: `node_modules/`, `.git/`, `__pycache__/`, build output, local
state files. Verify each target contains `SKILL.md`.

## 4. Secret scan

Grep copied files before committing for credential shapes
(`AKIA[0-9A-Z]{16}`, `ghp_[A-Za-z0-9]{20,}`, `BEGIN .*PRIVATE KEY`,
long hex/base64 tokens next to "key"/"token"/"secret"). Exclude any
offending file and list exclusions in the README/PR. Never copy `.env*`
or credential files a skill folder may contain.

## 5. README

Write `.skills/README.md` (project language first): purpose, table of
skill → source path → where it was used in this project, exclusions,
snapshot date, and fresh-machine install steps:

1. Copy each `.skills/<name>/` to `~/.kiro/crew/skills/<name>/`
   (or `~/.agents/skills/<name>/`).
2. Restart the agent runtime so the skill index reloads.
3. Re-run this skill to refresh snapshots from upstream originals.

Note skills whose scripts hardcode absolute home paths — flag them, do
not rewrite upstream bodies silently.

## 6. Land it

1. Check `.gitignore` does not exclude `.skills/`; add a narrow exception
   if needed.
2. Repo gates (lint/typecheck/unit tests) — docs-only changes still run
   the required check.
3. Commit on a `docs/` branch in its own worktree, open PR to the default
   branch, merge when the required check is green (short polls, never one
   long wait).
4. Remove the worktree after merge.
5. Report: PR link (full markdown URL), skills vendored with source paths
   and sizes, exclusions, and anything skipped as "no evidence of use".

## Gotchas

- Name collision with an existing global skill folder on the target
  machine: install overwrites — warn in README, never auto-delete.
- Skills with sibling scripts/assets: copy the whole folder, not just
  `SKILL.md`, or scripts break.
- Nested group skills (`auto/po-agent-loop-adr`): vendor under the leaf
  name (`po-agent-loop-adr`) and record the group path in the README.
- A running pool may be mid-flight in the same repo: this change is
  docs-only; if a sibling agent is vendoring the same folder, coordinate
  through the orchestrator instead of racing commits.
