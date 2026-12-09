// Bundle budget gate (ADR 0045, PO perf audit): gzip size of the JS the
// entry page loads up front must stay <= INITIAL_BUDGET_KB. Lazy chunks
// (dynamic import) are listed but not counted. No dependencies.
import { readFileSync, existsSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { join } from "node:path";

const BUDGET_KB = Number(process.env.BUNDLE_BUDGET_KB || 250);
const root = ".next/static";
const manifestPath = ".next/build-manifest.json";
if (!existsSync(manifestPath)) {
  console.error(`bundle:check: ${manifestPath} not found — run \`npm run build\` first.`);
  process.exit(1);
}
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
const pages = manifest.pages || {};
// App Router: entry page JS = rootMainFiles + any page files in the manifest.
const entry = [...(manifest.rootMainFiles || []), ...Object.values(pages).flat()];
const js = entry.filter((f) => f.endsWith(".js"));
let total = 0;
for (const f of js) {
  const path = join(root, f.replace(/^static\//, ""));
  if (!existsSync(path)) continue;
  const gz = gzipSync(readFileSync(path)).length;
  total += gz;
  console.log(`  initial ${String(gz).padStart(8)} gz  ${f}`);
}
const kb = total / 1024;
console.log(`bundle:check: initial JS gzip = ${kb.toFixed(1)} KB (budget ${BUDGET_KB} KB, ${js.length} files)`);
if (kb > BUDGET_KB) {
  console.error(`bundle:check: FAIL — initial JS ${kb.toFixed(1)} KB exceeds ${BUDGET_KB} KB budget. Lazy-load via dynamic import() (ADR 0027/0045).`);
  process.exit(1);
}
console.log("bundle:check: PASS");
