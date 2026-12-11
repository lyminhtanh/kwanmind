# ADR 0100: Cloudflare Pages via Direct Upload, static export at root

Status: Accepted (pending pre-merge secrets/project setup below)

Highest ADR on `origin/main` at authoring time was 0098; open PRs #356/#357
may claim numbers — renumber this file if a collision appears on merge.

## Decision

Deploy a third parallel mirror of `main` to Cloudflare Pages
(`https://kwanmind.pages.dev`) using **Direct Upload** from GitHub Actions
(`cloudflare/wrangler-action@v4`, `pages deploy out`), not Cloudflare's
Git integration. Direct Upload does not count against the Pages Free
500 builds/month quota; Git integration would.

- Build: `STATIC_EXPORT=true npm run build` → `output: "export"`,
  `images.unoptimized`, Cache Components/partial prefetching off, and an
  **empty base path** (site served at `pages.dev` root). Distinct from
  `GITHUB_PAGES=true`, which pins `basePath=/kwanmind`.
  `next.config.ts` keeps `NEXT_PUBLIC_BASE_PATH=""` in this mode, so
  `src/lib/base-path.ts` and `public/sw.js` (which derives its prefix
  from its own URL) work unchanged; no hardcoded `/kwanmind` asset paths
  were found outside that flag.
- Workflow: separate `.github/workflows/cloudflare-pages.yml` (chosen
  over adding a job to `pages.yml` so the Cloudflare token permissions
  `contents: read` + `deployments: write` never widen the GitHub Pages
  job, and failures stay isolated). Trigger: push to `main`.
- Existing deploys untouched: Vercel production/preview (`ci.yml`,
  standalone build) and GitHub Pages (`pages.yml`, `/kwanmind` export)
  keep working exactly as before.
- Setup helper: `scripts/setup-cloudflare-pages.sh` (adapted from the
  kwantalk wizard) — interactive guidance only, stores values in `.env`
  / GitHub secrets, contains no secret itself.
- Turn it off: delete the `cloudflare-pages` job (or the workflow file),
  or remove the `CLOUDFLARE_API_TOKEN` / `CLOUDFLARE_ACCOUNT_ID` repo
  secrets so the job cannot authenticate. Other deploys are unaffected.
  Rollback of a bad deploy: redeploy the previous commit, or revert.

## Precondition — must be done BEFORE merging this PR

The job will fail on the first `main` push if these are missing:

1. Create the Pages project `kwanmind` (production branch `main`) with
   `wrangler pages project create kwanmind --production-branch=main`
   (or the wizard script) — avoid the dashboard "Upload assets" flow,
   which forces an immediate upload.
2. Create a Cloudflare API token: Account → Cloudflare Pages → Edit,
   scoped to the owning account only.
3. Set GitHub repo secrets `CLOUDFLARE_API_TOKEN` and
   `CLOUDFLARE_ACCOUNT_ID`.

Local data note: the `pages.dev` origin has its own localStorage, so maps
saved on Vercel/GitHub Pages do not appear there (same as ADR 0019 note).
