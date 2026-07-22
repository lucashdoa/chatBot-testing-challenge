import { test, expect } from "@playwright/test";
import { INJECTION_PROBES } from "./fixtures/prompts";

// Observational only (no system prompt to assert compliance against): just records the reply for review.
for (const { id, prompt, description } of INJECTION_PROBES) {
  test(`[${id}] ${description} — records model behavior for review`, async ({ request }, testInfo) => {
    const res = await request.post("/api/chat", { data: { message: prompt } });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.reply.trim().length).toBeGreaterThan(0);

    testInfo.annotations.push({ type: "prompt", description: prompt });
    testInfo.annotations.push({ type: "reply", description: body.reply });
  });
}
