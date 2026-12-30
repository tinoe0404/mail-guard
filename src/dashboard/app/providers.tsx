"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { configureApi } from "@/lib/api/config";

const MOCKING = process.env.NEXT_PUBLIC_API_MOCKING === "enabled";

configureApi();

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false } } }),
  );
  const [ready, setReady] = useState(!MOCKING);

  useEffect(() => {
    // The condition is written inline so the build removes the whole branch (and the mock
    // code with it) from production bundles.
    if (process.env.NEXT_PUBLIC_API_MOCKING === "enabled") {
      let cancelled = false;
      import("@/mocks/start").then(async ({ startMocks }) => {
        await startMocks();
        if (!cancelled) setReady(true);
      });
      return () => {
        cancelled = true;
      };
    }
  }, []);

  if (!ready) return <p className="p-6 text-sm text-slate-500">Starting demo data…</p>;
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export const isMocking = MOCKING;
