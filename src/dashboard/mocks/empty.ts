// Server-pass stub for "msw/browser" (see next.config.ts). Never runs: the mock worker
// is started only in the browser.
export function setupWorker(): never {
  throw new Error("The mock service worker only runs in the browser.");
}
