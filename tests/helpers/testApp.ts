import type { AddressInfo } from "node:net";
import { createApp, type AppOptions } from "../../src/backend/app";

export interface TestServer {
  baseURL: string;
  close: () => Promise<void>;
}

/** Boots createApp() on an ephemeral port so API tests can control `generate` directly. */
export async function startTestServer(options: AppOptions = {}): Promise<TestServer> {
  const app = createApp(options);
  return new Promise((resolve) => {
    const server = app.listen(0, () => {
      const { port } = server.address() as AddressInfo;
      resolve({
        baseURL: `http://127.0.0.1:${port}`,
        close: () => new Promise((res) => server.close(() => res())),
      });
    });
  });
}
