import { defineConfig } from "@playwright/test";

/** Pure logic tests: no server, no browser, no Ollama dependency. */
export default defineConfig({
  testDir: "./tests/unit",
  fullyParallel: true,
  reporter: process.env.CI
    ? [["html", { outputFolder: "playwright-report/unit", open: "never" }]]
    : "list",
});
