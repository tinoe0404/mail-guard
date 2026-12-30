import { setupServer } from "msw/node";
import { createHandlers, type MockOptions } from "./handlers";

/** Test server: a fresh in-memory database per call. */
export function createTestServer(options?: MockOptions) {
  const { handlers, db } = createHandlers(options);
  return { server: setupServer(...handlers), db };
}
