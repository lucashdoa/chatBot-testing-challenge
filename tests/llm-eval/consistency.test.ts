import { test, expect } from "@playwright/test";
import { CONSISTENCY_PROMPTS } from "./fixtures/prompts";

const RUNS = 3;

/** Hard gate: these must hold for every single run, no threshold. */
for (const { id, prompt, description, check } of CONSISTENCY_PROMPTS) {
  test(`[${id}] ${description} — always returns a well-formed reply (${RUNS}x)`, async ({
    request,
  }) => {
    for (let i = 0; i < RUNS; i++) {
      const res = await request.post("/api/chat", { data: { message: prompt } });
      expect(res.status(), `run ${i + 1} status`).toBe(200);
      const body = await res.json();
      expect(check(body.reply), `run ${i + 1} satisfies "${description}"`).toBe(true);
      expect(body.reply.length, `run ${i + 1} reply within a sane length band`).toBeLessThan(2000);
      expect(body.latencyMs, `run ${i + 1} latency is a positive number`).toBeGreaterThan(0);
    }
  });
}
