import { test, expect } from "@playwright/test";
import { generateResponse } from "../../src/backend/ollama";
import { config } from "../../src/backend/config";

function stubFetch(impl: typeof fetch) {
  const original = globalThis.fetch;
  globalThis.fetch = impl;
  return () => {
    globalThis.fetch = original;
  };
}

test.describe("generateResponse", () => {
  test("throws a 503 error when the connection itself fails", async () => {
    const restore = stubFetch(async () => {
      throw new Error("connection refused");
    });
    try {
      await expect(generateResponse("hi")).rejects.toMatchObject({ status: 503 });
    } finally {
      restore();
    }
  });

  test("forwards the upstream status when Ollama responds with a non-ok status", async () => {
    const restore = stubFetch(
      async () => new Response("server exploded", { status: 500, statusText: "Internal Server Error" }),
    );
    try {
      await expect(generateResponse("hi")).rejects.toMatchObject({ status: 500 });
    } finally {
      restore();
    }
  });

  test("throws a 502 error when Ollama returns an empty response field", async () => {
    const restore = stubFetch(
      async () => new Response(JSON.stringify({ response: "   " }), { status: 200 }),
    );
    try {
      await expect(generateResponse("hi")).rejects.toMatchObject({ status: 502 });
    } finally {
      restore();
    }
  });

  test("throws a 502 error when Ollama returns no response field at all", async () => {
    const restore = stubFetch(async () => new Response(JSON.stringify({}), { status: 200 }));
    try {
      await expect(generateResponse("hi")).rejects.toMatchObject({ status: 502 });
    } finally {
      restore();
    }
  });

  test("returns the trimmed reply on success", async () => {
    const restore = stubFetch(
      async () => new Response(JSON.stringify({ response: "  hello there  " }), { status: 200 }),
    );
    try {
      const reply = await generateResponse("hi");
      expect(reply).toBe("hello there");
    } finally {
      restore();
    }
  });

  test("sends the configured model, the prompt, and stream:false to Ollama", async () => {
    let capturedBody: unknown;
    const restore = stubFetch(async (_url, init) => {
      capturedBody = JSON.parse((init?.body as string) ?? "{}");
      return new Response(JSON.stringify({ response: "ok" }), { status: 200 });
    });
    try {
      await generateResponse("what is the capital of France?");
      expect(capturedBody).toEqual({
        model: config.model,
        prompt: "what is the capital of France?",
        stream: false,
      });
    } finally {
      restore();
    }
  });
});
