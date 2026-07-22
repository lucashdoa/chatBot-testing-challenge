import { defineConfig, devices } from "@playwright/test";

/**
 * Browser-driven UI tests. Most specs mock /api/chat via page.route(), so
 * Ollama isn't required except for specs tagged @smoke (see npm scripts).
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  // 2 workers caused real timeouts under load (Ollama resident in memory); 1 is reliable.
  workers: 1,
  reporter: process.env.CI
    ? [["html", { outputFolder: "playwright-report/e2e", open: "never" }]]
    : "list",
  retries: 1, // absorbs transient browser-launch flakiness
  use: {
    baseURL: "http://localhost:5173",
    ...devices["Desktop Chrome"],
  },
  webServer: {
    command: "npm run dev",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
