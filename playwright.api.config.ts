import { defineConfig } from "@playwright/test";

// Backend contract tests; each boots createApp() with an injected `generate`, no Ollama needed.
export default defineConfig({
  testDir: "./tests/api",
  fullyParallel: true,
  reporter: process.env.CI
    ? [["html", { outputFolder: "playwright-report/api", open: "never" }]]
    : "list",
  timeout: 10_000,
});
