import { test, expect } from "@playwright/test";
import { validateMessage, MAX_MESSAGE_LENGTH } from "../../src/backend/validation";

test.describe("validateMessage", () => {
  test("accepts a normal message and trims surrounding whitespace", () => {
    const result = validateMessage("  hello there  ");
    expect(result.ok).toBe(true);
    expect(result.ok && result.value).toBe("hello there");
  });

  for (const input of [undefined, null, 42, {}, [], true]) {
    test(`rejects non-string input: ${JSON.stringify(input)}`, () => {
      const result = validateMessage(input);
      expect(result.ok).toBe(false);
    });
  }

  test("rejects an empty string", () => {
    expect(validateMessage("").ok).toBe(false);
  });

  test("rejects a whitespace-only string", () => {
    expect(validateMessage("   ").ok).toBe(false);
  });

  test(`accepts exactly ${MAX_MESSAGE_LENGTH} characters`, () => {
    const message = "a".repeat(MAX_MESSAGE_LENGTH);
    expect(validateMessage(message).ok).toBe(true);
  });

  test(`rejects ${MAX_MESSAGE_LENGTH + 1} characters`, () => {
    const message = "a".repeat(MAX_MESSAGE_LENGTH + 1);
    const result = validateMessage(message);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toContain(String(MAX_MESSAGE_LENGTH));
  });
});
