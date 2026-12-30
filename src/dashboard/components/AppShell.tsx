"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useLogout, useMe } from "@/lib/api/hooks";
import { canAccess, navFor } from "@/lib/auth/access";
import { ACCOUNT_LABEL } from "@/lib/format";
import { DemoBanner } from "./DemoBanner";
import { Forbidden, Loading } from "./Notices";

/** Signed-in frame: redirects to /login without a session, shows role-based nav and a 403 page. */
export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: me, isPending } = useMe();
  const logout = useLogout();

  useEffect(() => {
    if (!isPending && !me) router.replace("/login");
  }, [me, isPending, router]);

  if (isPending || !me) {
    return (
      <div className="p-6">
        <Loading />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <DemoBanner />
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <div className="flex items-center gap-6">
            <span className="font-semibold">MailGuard Health</span>
            <nav aria-label="Main" className="flex flex-wrap gap-4 text-sm">
              {navFor(me.dashboard_role).map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={pathname.startsWith(item.href) ? "page" : undefined}
                  className={pathname.startsWith(item.href) ? "font-semibold text-slate-900" : "text-slate-600 hover:text-slate-900"}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-600">
              {me.username} ({ACCOUNT_LABEL[me.dashboard_role]})
            </span>
            <button
              onClick={() => logout.mutate(undefined, { onSettled: () => router.replace("/login") })}
              className="rounded border border-slate-300 px-3 py-1 hover:bg-slate-100"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
        {canAccess(pathname, me.dashboard_role) ? children : <Forbidden />}
      </main>
    </div>
  );
}
