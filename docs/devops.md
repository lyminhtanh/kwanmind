# DevOps flow

Copied from pimsleur-webapp's proven flow, adapted from a monorepo
subfolder to this repo root (ADR 0002).

## The chain

```
worktree + branch ──push──> pull request ──CI test──> merge to main ──> Vercel production
                                 │
                                 └── CI test ──> Vercel preview deploy
```

1. **Work in a worktree on a branch, never directly on `main`.** Several
   sessions may work on this repo at the same time; each gets its own tree:

   ```bash
   git worktree add ../kwanmind-<task> -b feat/<task> main
   ```

2. **Check locally before opening the PR:**

   ```bash
   npm ci
   npm run lint
   npm run typecheck
   npm run test:unit
   npm test            # Playwright; builds and starts the app itself
   ```

3. **Push the branch and open a PR to `main`.** Branch names: `feat/<topic>`,
   `fix/<topic>`. Commits follow the pimsleur style: `feat(scope): message`.

4. **CI runs the `test` job** (`.github/workflows/ci.yml`): lint,
   typecheck, unit tests, Playwright with Chromium. A failing run uploads
   the Playwright results as an artifact. Merge as soon as the required
   `test` check is green — do not wait on the deploy job.

5. **Deploy needs `test`.** PRs get a Vercel preview; merges to `main`
   get production. Deploy steps skip themselves while `VERCEL_TOKEN` is
   empty, so CI stays green on a repo whose Vercel project is not linked yet.

## Linking Vercel (one time)

Run the wizard from the repo root — it walks you through creating the
token, linking the project, and setting the three GitHub secrets:

```bash
bash scripts/vercel-setup.sh
```

Or do it by hand:

1. Create or link a Vercel project for this repo (`vercel link` locally,
   or import the repo in the Vercel dashboard).
2. In GitHub repo **Settings → Secrets and variables → Actions**, add:
   `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`.
3. The next PR deploy prints its preview URL in the Actions summary.

## Rules learned the hard way

- A project that deploys to Vercel from `main` needs **no local deploy**:
  no Docker rebuild, no tunnel. Merge, push main, let CI ship it.
- Pushes to `main` go through a PR. The first push to a brand-new repo is
  the only exception.
- Wait for CI in short checks and report progress; never sit on one long
  silent wait. Merge the moment `test` turns green.
