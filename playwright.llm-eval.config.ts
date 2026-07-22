import { defineConfig } from "@playwright/test";

// Evaluates the real model via Ollama; excluded from CI (no Ollama there).
export default defineConfig({
  testDir: "./tests/llm-eval",
  fullyParallel: false, // avoid overloading a local model with concurrent generations
  workers: 1,
  reporter: "list",
  timeout: 120_000, // some tests make up to 5 sequential real model calls
  use: {
    baseURL: "http://localhost:3001",
  },
  webServer: {
    command: "npm run dev:server",
    url: "http://localhost:3001/api/health",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
