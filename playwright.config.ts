import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:3010",
    channel: "chrome",
    headless: true,
    acceptDownloads: true,
  },
  webServer: {
    command: "npm --workspace=apps/admin-web run start -- -p 3010",
    url: "http://127.0.0.1:3010/login",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
