import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3100";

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
    command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
    url: baseURL,
    reuseExistingServer: false,
  },
});
