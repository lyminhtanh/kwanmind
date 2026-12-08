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

## GitHub Pages (parallel mirror, ADR 0019)

Besides Vercel production, every push to `main` also deploys a static
mirror to **https://lyminhtanh.github.io/kwanmind/** via
`.github/workflows/pages.yml` (`actions/upload-pages-artifact` +
`actions/deploy-pages`, permissions `contents: read`, `pages: write`,
`id-token: write`). Vercel is untouched: `ci.yml`, its secrets and the
root-path build behave exactly as before.

**Enabling Pages (one time).** If the site is not live yet, a repo admin
opens **Settings → Pages → Build and deployment → Source: GitHub
Actions** (the repo is currently private; the API returns 422
"Your current plan does not support GitHub Pages for this repository",
so Pages may first need a public repo or a plan that allows it).
The deploy job only runs for real on `main` (or manual
`workflow_dispatch`); it never runs for PRs.

**How the build differs.** `next.config.ts` switches only when the
Pages workflow sets `GITHUB_PAGES=true`: `output: 'export'`,
`basePath: '/kwanmind'`, `images.unoptimized`, and `cacheComponents` /
`partialPrefetching` off (unsupported with static exports in Next 16).
The same config injects `NEXT_PUBLIC_BASE_PATH` (`""` on Vercel,
`/kwanmind` on Pages) so absolute public URLs — service-worker
registration, the PDF font fetch, the guide setup file fetch, and the
manifest/icon links in the layout — resolve under both bases. The
service worker derives its prefix from its own URL and
`manifest.webmanifest` / `offline.html` use relative URLs, so one
static file serves both deployments.

**Build-time env is baked in.** `NEXT_PUBLIC_*` values are inlined into
the JS bundle at build time; changing them needs a rebuild/redeploy,
and nothing secret may ever go through them. The Pages build needs no
secrets at all (the codebase reads no other `NEXT_PUBLIC_*` variable).

**Verifying the export locally:**

```bash
GITHUB_PAGES=true npm run build
grep -o 'src="[^"]*"' out/index.html   # assets under /kwanmind/_next/
ls out/setup/cloud-guide-worker.js     # guide setup file present
```

**Rollback / turning it off.** Revert the merge commit (Vercel is
unaffected) or disable the `pages` workflow in the Actions tab;
to stop serving entirely, set Settings → Pages → Source to `None`.
Local data note: the Pages origin has its own localStorage, so maps
saved on Vercel do not appear there.

## Rules learned the hard way

- A project that deploys to Vercel from `main` needs **no local deploy**:
  no Docker rebuild, no tunnel. Merge, push main, let CI ship it.
- Pushes to `main` go through a PR. The first push to a brand-new repo is
  the only exception.
- Wait for CI in short checks and report progress; never sit on one long
  silent wait. Merge the moment `test` turns green.
