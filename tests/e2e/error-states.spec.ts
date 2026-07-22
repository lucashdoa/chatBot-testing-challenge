import { test, expect } from "@playwright/test";

const cases = [
  { status: 400, error: "message must not be empty", expectedText: "message must not be empty" },
  {
    status: 429,
    error: "the model rate limit was reached, please wait a moment and try again",
    expectedText: "the model rate limit was reached, please wait a moment and try again",
  },
  {
    status: 503,
    error: "the local model service is temporarily unavailable, please try again later",
    expectedText: "the local model service is temporarily unavailable, please try again later",
  },
  {
    status: 504,
    error: "the model took too long to respond",
    expectedText: "the model took too long to respond",
  },
  {
    status: 502,
    error: "failed to generate a response",
    expectedText: "failed to generate a response",
  },
];

for (const { status, error, expectedText } of cases) {
  test(`shows the backend error message on a ${status} response`, async ({ page }) => {
    await page.route("**/api/chat", async (route) => {
      await route.fulfill({
        status,
        contentType: "application/json",
        body: JSON.stringify({ error }),
      });
    });

    await page.goto("/");
    await page.getByLabel("message").fill("Hello");
    await page.getByRole("button", { name: "Send" }).click();

    await expect(page.getByRole("alert")).toHaveText(expectedText);
  });
}

test("falls back to a generic message when the error body isn't valid JSON", async ({ page }) => {
  await page.route("**/api/chat", async (route) => {
    await route.fulfill({ status: 502, contentType: "text/plain", body: "gateway exploded" });
  });

  await page.goto("/");
  await page.getByLabel("message").fill("Hello");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.getByRole("alert")).toHaveText(
    "The model could not generate a response right now. Please try again.",
  );
});
