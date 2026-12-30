import { worker } from "./browser";

/** Starts the mock service worker. Only imported when NEXT_PUBLIC_API_MOCKING=enabled. */
export async function startMocks() {
  await worker.start({ onUnhandledFrame: "bypass", quiet: true });
}
