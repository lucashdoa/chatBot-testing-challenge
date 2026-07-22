import { test, expect } from "@playwright/test";
import { startTestServer } from "../helpers/testApp";
import { MAX_MESSAGE_LENGTH } from "../../src/backend/validation";

interface UpstreamError extends Error {
  status?: number;
}

function upstreamError(status: number): () => Promise<string> {
  return () => {
    const err = new Error("upstream failed") as UpstreamError;
    err.status = status;
    return Promise.reject(err);
  };
}

test.describe("POST /api/chat", () => {
  test("returns the generated reply and a numeric latency", async ({ request }) => {
    const server = await startTestServer({ generate: async () => "mocked reply" });
    try {
      const res = await request.post(`${server.baseURL}/api/chat`, {
        data: { message: "hello" },
      });
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.reply).toBe("mocked reply");
      expect(typeof body.latencyMs).toBe("number");
      expect(body.latencyMs).toBeGreaterThanOrEqual(0);
    } finally {
      await server.close();
    }
  });

  const invalidPayloads: Array<[string, Record<string, unknown>]> = [
    ["missing message", {}],
    ["empty string", { message: "" }],
    ["whitespace only", { message: "   " }],
    ["non-string", { message: 42 }],
    ["too long", { message: "a".repeat(MAX_MESSAGE_LENGTH + 1) }],
  ];

  for (const [label, payload] of invalidPayloads) {
    test(`returns 400 for ${label}`, async ({ request }) => {
      const server = await startTestServer();
      try {
        const res = await request.post(`${server.baseURL}/api/chat`, { data: payload });
        expect(res.status()).toBe(400);
        const body = await res.json();
        expect(typeof body.error).toBe("string");
      } finally {
        await server.close();
      }
    });
  }

  test(`accepts exactly ${MAX_MESSAGE_LENGTH} characters`, async ({ request }) => {
    const server = await startTestServer({ generate: async () => "ok" });
    try {
      const res = await request.post(`${server.baseURL}/api/chat`, {
        data: { message: "a".repeat(MAX_MESSAGE_LENGTH) },
      });
      expect(res.status()).toBe(200);
    } finally {
      await server.close();
    }
  });

  test("returns 504 when generate exceeds the timeout budget", async ({ request }) => {
    const server = await startTestServer({
      generate: () => new Promise((resolve) => setTimeout(() => resolve("too late"), 200)),
      timeoutMs: 30,
    });
    try {
      const res = await request.post(`${server.baseURL}/api/chat`, { data: { message: "hi" } });
      expect(res.status()).toBe(504);
    } finally {
      await server.close();
    }
  });

  const upstreamMappings: Array<[number, number]> = [
    [429, 429],
    [503, 503],
    [500, 502],
  ];

  for (const [upstream, expected] of upstreamMappings) {
    test(`maps upstream status ${upstream} to response ${expected}`, async ({ request }) => {
      const server = await startTestServer({ generate: upstreamError(upstream) });
      try {
        const res = await request.post(`${server.baseURL}/api/chat`, { data: { message: "hi" } });
        expect(res.status()).toBe(expected);
      } finally {
        await server.close();
      }
    });
  }

  test("returns 502 for a generic thrown error with no status", async ({ request }) => {
    const server = await startTestServer({
      generate: () => Promise.reject(new Error("boom")),
    });
    try {
      const res = await request.post(`${server.baseURL}/api/chat`, { data: { message: "hi" } });
      expect(res.status()).toBe(502);
    } finally {
      await server.close();
    }
  });

  test("returns 400 for malformed JSON body", async ({ request }) => {
    const server = await startTestServer();
    try {
      const res = await request.post(`${server.baseURL}/api/chat`, {
        headers: { "Content-Type": "application/json" },
        data: "{not valid json",
      });
      expect(res.status()).toBe(400);
    } finally {
      await server.close();
    }
  });
});
