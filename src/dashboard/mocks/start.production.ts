// Production replacement for ./start (see next.config.ts): the mock code is not bundled.
export async function startMocks() {
  throw new Error("Mock API is disabled in production builds.");
}
