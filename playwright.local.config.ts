import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  use: { baseURL: "http://127.0.0.1:45223", locale: "vi-VN" },
  webServer: {
    command: "npm run build && npx next start -H 127.0.0.1 -p 45223",
    url: "http://127.0.0.1:45223/",
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
