import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  // Returning-user seed (ADR 0113): the "Thay đổi gần đây" dialog auto-shows
  // once per version in every fresh context and blocks the canvas, timing out
  // unrelated specs. Pre-seed its last-seen stamp so tests run as a returning
  // user; the stamp must track package.json version (guarded by the
  // recent-changes unit test). No e2e spec asserts the auto-show itself.
  use: { baseURL: "http://127.0.0.1:3210", locale: "vi-VN", storageState: "e2e/seed-state.json" },
  webServer: {
    command: "npm run build && npx next start -H 127.0.0.1 -p 3210",
    url: "http://127.0.0.1:3210/",
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
