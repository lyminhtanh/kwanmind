// Builds the downloadable guide Worker file from its source and writes its
// SHA-256 checksum. Run by `npm run build` (prebuild). With --check it only
// verifies that committed outputs are current.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sha = (text) => createHash("sha256").update(text).digest("hex");
const read = (path) => readFileSync(join(root, path), "utf8");

const worker = read("cloud-guide/worker/index.js");
const workerHash = sha(worker);
const checksums = `${JSON.stringify({ worker: workerHash }, null, 2)}\n`;

const outputs = {
  "public/setup/cloud-guide-worker.js": worker,
  "src/lib/cloud-guide-checksums.json": checksums,
};

if (process.argv.includes("--check")) {
  const stale = Object.entries(outputs).filter(
    ([path, text]) => !existsSync(join(root, path)) || read(path) !== text,
  ).map(([path]) => path);
  if (stale.length) {
    console.error(`Out of date, run npm run sync:cloud-guide: ${stale.join(", ")}`);
    process.exit(1);
  }
  console.log("cloud guide worker files are current");
} else {
  mkdirSync(join(root, "public/setup"), { recursive: true });
  for (const [path, text] of Object.entries(outputs)) writeFileSync(join(root, path), text);
  console.log(`worker ${workerHash}`);
}
