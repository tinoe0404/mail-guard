"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMe } from "@/lib/api/hooks";
import { landingFor } from "@/lib/auth/access";

export default function Home() {
  const router = useRouter();
  const { data: me, isPending } = useMe();
  useEffect(() => {
    if (isPending) return;
    router.replace(me ? landingFor(me.dashboard_role) : "/login");
  }, [me, isPending, router]);
  return <p className="p-6 text-sm text-slate-500">Loading…</p>;
}
