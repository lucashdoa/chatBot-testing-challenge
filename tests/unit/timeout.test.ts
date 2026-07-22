import { test, expect } from "@playwright/test";
import { withTimeout, TimeoutError } from "../../src/backend/timeout";

test.describe("withTimeout", () => {
  test("resolves with the underlying value when it finishes in time", async () => {
    const value = await withTimeout(Promise.resolve("done"), 1000);
    expect(value).toBe("done");
  });

  test("rejects with TimeoutError once the budget elapses", async () => {
    const neverResolves = new Promise(() => {});
    await expect(withTimeout(neverResolves, 20)).rejects.toBeInstanceOf(TimeoutError);
  });

  test("propagates rejection from the underlying promise", async () => {
    await expect(withTimeout(Promise.reject(new Error("boom")), 1000)).rejects.toThrow("boom");
  });
});
