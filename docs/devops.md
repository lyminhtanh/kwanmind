# DevOps flow

Copied from pimsleur-webapp's proven flow, adapted from a monorepo
subfolder to this repo root (ADR 0002).

## The chain

```
worktree + branch ──push──> pull request ──CI test──> merge to main ──> Cloudflare Pages production
                                                                             (kwanmind.pages.dev)
                                  │
                                  └── GitHub Pages mirror (pages.yml, on main)
```

> **Vercel deploy is temporarily suspended** (removed from `ci.yml` at the
> workflow level only; no `vercel.json` existed to keep, and the
> `VERCEL_TOKEN` / `VERCEL_ORG_ID` / `VERCEL_PROJECT_ID` secrets and
> `scripts/vercel-setup.sh` are untouched). **Current primary deploy is
> Cloudflare Pages** (`.github/workflows/cloudflare-pages.yml`,
> https://kwanmind.pages.dev), with GitHub Pages as the mirror. To restore
> Vercel: recover the `deploy` job from git history / the removal PR,
> re-add it to `ci.yml` — no secret or project relinking needed.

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
   `test` check is green.

5. **No deploy in `ci.yml` right now.** The Vercel `deploy` job was
   temporarily removed (recoverable from git history — see above). Merges to
   `main` ship via Cloudflare Pages; GitHub Pages is the mirror.

## Linking Vercel (currently suspended — restore steps)

Vercel deploy is **temporarily paused**; the steps below are kept only so the
project can be relinked/restored easily.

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
3. After restoring the `deploy` job in `ci.yml`, the next PR deploy prints its preview URL in the Actions summary.

## GitHub Pages (parallel mirror, ADR 0019)

Besides Cloudflare Pages production (current primary deploy), every push to `main` also deploys a static
mirror to GitHub Pages via
`.github/workflows/pages.yml` (`actions/upload-pages-artifact` +
`actions/deploy-pages`, permissions `contents: read`, `pages: write`,
`id-token: write`). Vercel is untouched
historically — see ADR 0019/0100 for the historical boundary; current primary
is Cloudflare Pages.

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
The same config injects `NEXT_PUBLIC_BASE_PATH` (`""` on Vercel/Cloudflare Pages root,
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

**Rollback / turning it off.** Revert the merge commit (Cloudflare Pages is
unaffected) or disable the `pages` workflow in the Actions tab;
to stop serving entirely, set Settings → Pages → Source to `None`.
Local data note: the Pages origin has its own localStorage, so maps
saved on another origin do not appear there.

## Google Drive OAuth client (one time, ADR 0026)

The Drive backend needs Kwanmind's **own** OAuth web client (the
`drive.file` scope only exposes files created by that client, so sharing
Kwantalk's client would blur the two apps' files). Steps, by hand in the
Google Cloud console — there is no wizard script for this:

1. In the owner's Google Cloud project, enable the **Google Drive API**.
2. APIs & Services → Credentials → Create credentials → OAuth client ID →
   Web application. Authorized JavaScript origins:
   `https://kwanmind.pages.dev`,
   `http://localhost:3000`, `http://127.0.0.1:3000`. No redirect URI is
   needed for the GIS token popup.
3. Copy the client ID (it is public by design, safe in git variables) and
   set `NEXT_PUBLIC_GOOGLE_CLIENT_ID`:
   - Cloudflare Pages → Settings → Variables → Production (a rebuild/redeploy is required; `NEXT_PUBLIC_*` is baked at build). Vercel env vars, if restored, would be under Vercel project → Settings → Environment Variables.
   - GitHub repo → Settings → Secrets and variables → Actions →
     Variables tab: `NEXT_PUBLIC_GOOGLE_CLIENT_ID`. The Pages workflow
     passes it into the static build.
4. Without the variable the app still builds and the file-picker (FSA)
   cloud path works unchanged; only the Drive button reports that this
   build is not configured for Google Drive.

## Rules learned the hard way

- A project that deploys from `main` (currently Cloudflare Pages) needs **no local deploy**:
  no Docker rebuild, no tunnel. Merge, push main, let CI ship it.
- Pushes to `main` go through a PR. The first push to a brand-new repo is
  the only exception.
- Wait for CI in short checks and report progress; never sit on one long
  silent wait. Merge the moment `test` turns green.
