// Generates the app-icon PNG set from public/icon.svg (tile Sprout mark)
// with headless Chromium screenshots. Run manually when the icon changes:
//   node scripts/generate-sprout-icons.mjs
// Outputs: icon-192.png, icon-512.png, maskable-512.png (mark box ≤320px on
// the 512 canvas, ≥96px from every edge), apple-touch-icon.png (180×180).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const iconSvg = readFileSync(join(root, "public/icon.svg"), "utf8");
const inner = iconSvg.match(/<g transform="[^"]*">([\s\S]*)<\/g><\/svg>/)?.[1];
if (!inner) throw new Error("sprout group not found in public/icon.svg");

const dataUrl = (svg) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

const maskableSvg =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">` +
  `<rect width="512" height="512" fill="#F2FBF8"/>` +
  `<g transform="translate(256 256) scale(10) translate(-16 -16)">${inner}</g></svg>`;

const targets = [
  { file: "icon-192.png", size: 192, svg: iconSvg },
  { file: "icon-512.png", size: 512, svg: iconSvg },
  { file: "maskable-512.png", size: 512, svg: maskableSvg },
  { file: "apple-touch-icon.png", size: 180, svg: iconSvg },
];

const browser = await chromium.launch();
try {
  for (const { file, size, svg } of targets) {
    const page = await browser.newPage({ viewport: { width: size, height: size } });
    await page.setContent(
      `<body style="margin:0"><img src="${dataUrl(svg)}" width="${size}" height="${size}" alt=""></body>`,
    );
    await page.waitForTimeout(150);
    const shot = await page.screenshot({ clip: { x: 0, y: 0, width: size, height: size } });
    writeFileSync(join(root, "public", file), shot);
    console.log(file, shot.length);
    await page.close();
  }
} finally {
  await browser.close();
}
