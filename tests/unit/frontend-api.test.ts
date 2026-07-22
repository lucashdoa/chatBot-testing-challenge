import { test, expect } from "@playwright/test";
import { sendChat } from "../../src/frontend/api";

function stubFetch(response: Response) {
  const original = globalThis.fetch;
  globalThis.fetch = (async () => response) as typeof fetch;
  return () => {
    globalThis.fetch = original;
  };
}

test.describe("sendChat", () => {
  test("returns the parsed reply and latency on success", async () => {
    const restore = stubFetch(
      new Response(JSON.stringify({ reply: "hi there", latencyMs: 123 }), { status: 200 }),
    );
    try {
      const result = await sendChat("hello");
      expect(result).toEqual({ reply: "hi there", latencyMs: 123 });
    } finally {
      restore();
    }
  });

  const backendErrors: Array<[number, string]> = [
    [400, "message must not be empty"],
    [429, "the model rate limit was reached, please wait a moment and try again"],
    [502, "failed to generate a response"],
    [503, "the local model service is temporarily unavailable, please try again later"],
    [504, "the model took too long to respond"],
  ];

  for (const [status, serverMessage] of backendErrors) {
    test(`surfaces the backend's own error message on a ${status} response`, async () => {
      const restore = stubFetch(new Response(JSON.stringify({ error: serverMessage }), { status }));
      try {
        await expect(sendChat("hello")).rejects.toThrow(serverMessage);
      } finally {
        restore();
      }
    });
  }

  const fallbackMessages: Array<[number, string]> = [
    [429, "The model rate limit was reached. Wait a moment and try again."],
    [503, "The local model service is unavailable. Confirm Ollama is running and try again."],
    [504, "The model took too long to respond. Please try again."],
    [502, "The model could not generate a response right now. Please try again."],
  ];

  for (const [status, expectedMessage] of fallbackMessages) {
    test(`falls back to the default ${status} message when the body isn't valid JSON`, async () => {
      const restore = stubFetch(new Response("not json", { status }));
      try {
        await expect(sendChat("hello")).rejects.toThrow(expectedMessage);
      } finally {
        restore();
      }
    });
  }

  test("falls back to a generic message for an undocumented status code", async () => {
    const restore = stubFetch(new Response("teapot", { status: 418 }));
    try {
      await expect(sendChat("hello")).rejects.toThrow("request failed (418)");
    } finally {
      restore();
    }
  });
});
