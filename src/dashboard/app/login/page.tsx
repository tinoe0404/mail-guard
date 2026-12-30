"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DemoBanner } from "@/components/DemoBanner";
import { DemoLoginHint } from "@/mocks/DemoLoginHint";
import { useLogin } from "@/lib/api/hooks";
import { ApiFailure } from "@/lib/api/unwrap";
import { landingFor } from "@/lib/auth/access";

export default function LoginPage() {
  const router = useRouter();
  const login = useLogin();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const error = login.error instanceof ApiFailure ? login.error : null;

  return (
    <>
      <DemoBanner />
      <main className="mx-auto mt-16 max-w-sm px-4">
        <h1 className="text-xl font-semibold">MailGuard Health</h1>
        <p className="mt-1 text-sm text-slate-600">Sign in to the email threat dashboard.</p>
        <form
          className="mt-6 space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            login.mutate(
              { username, password },
              { onSuccess: (me) => router.replace(landingFor(me.dashboard_role)) },
            );
          }}
        >
          <label className="block text-sm">
            Username
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              required
              className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2"
            />
          </label>
          {error && (
            <p role="alert" className="text-sm text-red-700">
              {error.status === 423
                ? "This account is locked. Ask an administrator."
                : error.status === 401
                  ? "Wrong username or password."
                  : error.status === 0
                    ? "Cannot reach the server."
                    : error.message}
            </p>
          )}
          <button
            type="submit"
            disabled={login.isPending}
            className="w-full rounded bg-slate-900 px-3 py-2 text-white disabled:opacity-50"
          >
            {login.isPending ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <DemoLoginHint />
      </main>
    </>
  );
}
