import { test, expect } from "@playwright/test";

// Real backend + real Ollama, no mocking; run via `test:smoke`, not in CI.
test("@smoke a real message round-trips through Ollama and renders", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("message").fill("Say hello in one short sentence.");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.getByText("Bot is thinking…")).toBeVisible();
  await expect(page.locator(".msg-bot p")).toBeVisible({ timeout: 30_000 });
  await expect(page.getByRole("alert")).toHaveCount(0);
});
