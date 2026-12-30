"use client";

import { useState } from "react";
import { ErrorNotice, Loading, Pagination } from "@/components/Notices";
import { PAGE_SIZE, useAudit, useVerifyAudit } from "@/lib/api/hooks";
import { formatDateTime } from "@/lib/format";

export default function AuditPage() {
  const [user, setUser] = useState("");
  const [action, setAction] = useState("");
  const [page, setPage] = useState(1);
  const query = useAudit({ user, action, page });
  const verify = useVerifyAudit();

  return (
    <section>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Audit log</h1>
          <p className="mt-1 text-sm text-slate-600">Append-only record of who did what. Newest first.</p>
        </div>
        <button
          onClick={() => verify.mutate()}
          disabled={verify.isPending}
          className="rounded bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50"
        >
          {verify.isPending ? "Checking…" : "Verify log"}
        </button>
      </div>

      {verify.isError && (
        <div className="mt-3">
          <ErrorNotice error={verify.error} />
        </div>
      )}
      {verify.data && (
        <p
          role="status"
          className={`mt-3 rounded border p-3 text-sm ${
            verify.data.intact ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-red-300 bg-red-50 text-red-900"
          }`}
        >
          {verify.data.intact
            ? `Log intact: ${verify.data.rows_checked} rows checked.`
            : `Log has been changed. First broken row: ${verify.data.first_broken_row}.`}
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-4 text-sm">
        <label>
          <span className="mr-2 text-slate-600">User</span>
          <input
            value={user}
            onChange={(e) => {
              setUser(e.target.value);
              setPage(1);
            }}
            className="rounded border border-slate-300 bg-white px-2 py-1"
          />
        </label>
        <label>
          <span className="mr-2 text-slate-600">Action</span>
          <input
            value={action}
            onChange={(e) => {
              setAction(e.target.value);
              setPage(1);
            }}
            placeholder="e.g. confirm"
            className="rounded border border-slate-300 bg-white px-2 py-1"
          />
        </label>
      </div>

      <div className="mt-4">
        {query.isPending && <Loading />}
        {query.isError && <ErrorNotice error={query.error} retry={() => query.refetch()} />}
        {query.data && query.data.items.length === 0 && (
          <p className="rounded border border-slate-200 bg-white p-6 text-sm text-slate-600">No entries match.</p>
        )}
        {query.data && query.data.items.length > 0 && (
          <>
            <div className="overflow-x-auto rounded border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-100 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2">When</th>
                    <th className="px-3 py-2">User</th>
                    <th className="px-3 py-2">Action</th>
                    <th className="px-3 py-2">Target</th>
                    <th className="px-3 py-2">Details</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.items.map((r) => (
                    <tr key={r.id} className="border-b border-slate-100 last:border-0">
                      <td className="px-3 py-2 text-xs text-slate-600">{formatDateTime(r.timestamp)}</td>
                      <td className="px-3 py-2">{r.username}</td>
                      <td className="px-3 py-2 font-mono text-xs">{r.action}</td>
                      <td className="px-3 py-2 text-xs">
                        {r.target_type} {r.target_id !== "-" ? `#${r.target_id}` : ""}
                      </td>
                      <td className="px-3 py-2">{r.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={query.data.page} pageSize={PAGE_SIZE} total={query.data.total} onPage={setPage} />
          </>
        )}
      </div>
    </section>
  );
}
