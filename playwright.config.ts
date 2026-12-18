import { defineConfig } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3100";

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "chromium-laptop", use: { browserName: "chromium", viewport: { width: 1366, height: 768 } } },
    { name: "webkit-laptop", use: { browserName: "webkit", viewport: { width: 1366, height: 768 } } },
    { name: "webkit-tablet-landscape", use: { browserName: "webkit", hasTouch: true, isMobile: true, viewport: { width: 1024, height: 768 } } },
    { name: "webkit-tablet-portrait", use: { browserName: "webkit", hasTouch: true, isMobile: true, viewport: { width: 768, height: 1024 } } },
  ],
  webServer: {
    command: process.env.PLAYWRIGHT_PRODUCTION ? "npx next start --hostname 0.0.0.0 --port 3100" : "npm run dev -- --hostname localhost --port 3100",
    url: baseURL,
    reuseExistingServer: Boolean(process.env.PLAYWRIGHT_REUSE_SERVER),
  },
});
