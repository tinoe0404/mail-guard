"use client";

import { useState } from "react";
import { ErrorNotice, Loading } from "@/components/Notices";
import type { DashboardRole } from "@/lib/api/generated";
import { useCreateUser, usePatchUser, useUsers } from "@/lib/api/hooks";
import { ACCOUNT_LABEL } from "@/lib/format";

const ROLES = Object.keys(ACCOUNT_LABEL) as DashboardRole[];

export default function UsersPage() {
  const users = useUsers();
  const create = useCreateUser();
  const patch = usePatchUser();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<DashboardRole>("analyst");

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Users</h1>
        <p className="mt-1 text-sm text-slate-600">Dashboard accounts. Passwords are stored only as salted hashes.</p>
      </div>

      {users.isPending && <Loading />}
      {users.isError && <ErrorNotice error={users.error} retry={() => users.refetch()} />}
      {patch.isError && <ErrorNotice error={patch.error} />}
      {users.data && (
        <div className="overflow-x-auto rounded border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-100 text-xs uppercase text-slate-600">
              <tr>
                <th className="px-3 py-2">Username</th>
                <th className="px-3 py-2">Account type</th>
                <th className="px-3 py-2">Failed logins</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {users.data.map((u) => (
                <tr key={u.id} className="border-b border-slate-100 last:border-0">
                  <td className="px-3 py-2 font-medium">{u.username}</td>
                  <td className="px-3 py-2">
                    <select
                      aria-label={`Account type for ${u.username}`}
                      value={u.dashboard_role}
                      onChange={(e) => patch.mutate({ id: u.id, patch: { dashboard_role: e.target.value as DashboardRole } })}
                      className="rounded border border-slate-300 bg-white px-2 py-1"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ACCOUNT_LABEL[r]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2">{u.failed_attempts}</td>
                  <td className="px-3 py-2">{u.locked ? "Locked" : "Active"}</td>
                  <td className="px-3 py-2 text-right">
                    <button
                      onClick={() => patch.mutate({ id: u.id, patch: { locked: !u.locked } })}
                      className="rounded border border-slate-300 px-3 py-1 text-xs hover:bg-slate-100"
                    >
                      {u.locked ? "Unlock" : "Lock"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form
        className="rounded border border-slate-200 bg-white p-4"
        onSubmit={(e) => {
          e.preventDefault();
          create.mutate(
            { username, password, dashboard_role: role },
            {
              onSuccess: () => {
                setUsername("");
                setPassword("");
              },
            },
          );
        }}
      >
        <h2 className="font-semibold">Create a user</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <label className="text-sm">
            Username
            <input value={username} onChange={(e) => setUsername(e.target.value)} required className="mt-1 w-full rounded border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm">
            Password (at least 12 characters)
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={12} required autoComplete="new-password" className="mt-1 w-full rounded border border-slate-300 px-3 py-2" />
          </label>
          <label className="text-sm">
            Account type
            <select value={role} onChange={(e) => setRole(e.target.value as DashboardRole)} className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2">
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ACCOUNT_LABEL[r]}
                </option>
              ))}
            </select>
          </label>
        </div>
        {create.isError && (
          <div className="mt-3">
            <ErrorNotice error={create.error} />
          </div>
        )}
        <button disabled={create.isPending} className="mt-3 rounded bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50">
          Create user
        </button>
      </form>
    </section>
  );
}
