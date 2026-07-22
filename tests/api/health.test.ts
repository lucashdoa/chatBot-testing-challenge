import { test, expect } from "@playwright/test";
import { startTestServer } from "../helpers/testApp";

test.describe("GET /api/health", () => {
  test("returns ok status and the configured model", async ({ request }) => {
    const server = await startTestServer();
    try {
      const res = await request.get(`${server.baseURL}/api/health`);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body).toEqual({ status: "ok", model: expect.any(String) });
    } finally {
      await server.close();
    }
  });
});

test.describe("GET /api/openapi.json", () => {
  test("returns a spec describing /api/chat", async ({ request }) => {
    const server = await startTestServer();
    try {
      const res = await request.get(`${server.baseURL}/api/openapi.json`);
      expect(res.status()).toBe(200);
      const body = await res.json();
      expect(body.paths).toHaveProperty("/api/chat");
    } finally {
      await server.close();
    }
  });
});

test.describe("GET /api/docs", () => {
  test("serves the Swagger UI HTML page", async ({ request }) => {
    const server = await startTestServer();
    try {
      const res = await request.get(`${server.baseURL}/api/docs`);
      expect(res.status()).toBe(200);
      expect(res.headers()["content-type"]).toContain("text/html");
    } finally {
      await server.close();
    }
  });
});
