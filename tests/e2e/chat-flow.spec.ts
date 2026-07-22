import { test, expect } from "@playwright/test";

test("sends a message and renders the mocked bot reply", async ({ page }) => {
  await page.route("**/api/chat", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ reply: "Mocked bot reply", latencyMs: 42 }),
    });
  });

  await page.goto("/");
  await page.getByLabel("message").fill("Say hello in one short sentence.");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.getByText("Say hello in one short sentence.")).toBeVisible();
  await expect(page.getByText("Mocked bot reply")).toBeVisible();
  await expect(page.getByLabel("message")).toHaveValue("");
});

test("disables Send while a request is in flight and shows the loader", async ({ page }) => {
  await page.route("**/api/chat", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ reply: "Delayed reply", latencyMs: 300 }),
    });
  });

  await page.goto("/");
  await page.getByLabel("message").fill("Hello");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.getByRole("button", { name: "Send" })).toBeDisabled();
  await expect(page.getByText("Bot is thinking…")).toBeVisible();
  await expect(page.getByText("Delayed reply")).toBeVisible();
});

test("Send is disabled when the input is empty", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Send" })).toBeDisabled();
});

test("preserves message order across multiple turns", async ({ page }) => {
  let callCount = 0;
  await page.route("**/api/chat", async (route) => {
    callCount++;
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ reply: `Reply ${callCount}`, latencyMs: 10 }),
    });
  });

  await page.goto("/");

  await page.getByLabel("message").fill("First message");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Reply 1")).toBeVisible();

  await page.getByLabel("message").fill("Second message");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Reply 2")).toBeVisible();

  const bubbleTexts = await page.locator(".messages .msg p").allTextContents();
  expect(bubbleTexts).toEqual(["First message", "Reply 1", "Second message", "Reply 2"]);
});

test("clears the error banner after a subsequent successful send", async ({ page }) => {
  let shouldFail = true;
  await page.route("**/api/chat", async (route) => {
    if (shouldFail) {
      await route.fulfill({
        status: 502,
        contentType: "application/json",
        body: JSON.stringify({ error: "failed to generate a response" }),
      });
    } else {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ reply: "Recovered reply", latencyMs: 10 }),
      });
    }
  });

  await page.goto("/");
  await page.getByLabel("message").fill("First try");
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("alert")).toBeVisible();

  shouldFail = false;
  await page.getByLabel("message").fill("Second try");
  await page.getByRole("button", { name: "Send" }).click();

  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(page.getByText("Recovered reply")).toBeVisible();
});
