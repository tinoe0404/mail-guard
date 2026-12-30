"use client";

import Link from "next/link";
import { useState } from "react";
import { SeverityBadge, StatusBadge } from "@/components/Badges";
import { ErrorNotice, Loading, Pagination } from "@/components/Notices";
import type { Band, Status, ThreatType } from "@/lib/api/generated";
import { PAGE_SIZE, useAlerts } from "@/lib/api/hooks";
import { BAND_LABEL, STATUS_LABEL, THREAT_LABEL, formatDateTime } from "@/lib/format";

function Select<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T | "";
  options: Record<T, string>;
  onChange: (v: T | "") => void;
}) {
  return (
    <label className="text-sm">
      <span className="mr-2 text-slate-600">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T | "")}
        className="rounded border border-slate-300 bg-white px-2 py-1"
      >
        <option value="">All</option>
        {(Object.keys(options) as T[]).map((k) => (
          <option key={k} value={k}>
            {options[k]}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function AlertsPage() {
  const [band, setBand] = useState<Band | "">("");
  const [threat, setThreat] = useState<ThreatType | "">("");
  const [status, setStatus] = useState<Status | "">("");
  const [page, setPage] = useState(1);
  const query = useAlerts({
    band: band || undefined,
    threat_type: threat || undefined,
    status: status || undefined,
    page,
  });

  const reset = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPage(1);
  };

  return (
    <section>
      <h1 className="text-xl font-semibold">Alerts</h1>
      <p className="mt-1 text-sm text-slate-600">Held emails, highest severity first.</p>
      <div className="mt-4 flex flex-wrap gap-4">
        <Select label="Band" value={band} options={BAND_LABEL} onChange={reset(setBand)} />
        <Select label="Threat type" value={threat} options={THREAT_LABEL} onChange={reset(setThreat)} />
        <Select label="Status" value={status} options={STATUS_LABEL} onChange={reset(setStatus)} />
      </div>

      <div className="mt-4">
        {query.isPending && <Loading />}
        {query.isError && <ErrorNotice error={query.error} retry={() => query.refetch()} />}
        {query.data && query.data.items.length === 0 && (
          <p className="rounded border border-slate-200 bg-white p-6 text-sm text-slate-600">
            No alerts match these filters.
          </p>
        )}
        {query.data && query.data.items.length > 0 && (
          <>
            <div className="overflow-x-auto rounded border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-100 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2">Severity</th>
                    <th className="px-3 py-2">Subject</th>
                    <th className="px-3 py-2">Receiver</th>
                    <th className="px-3 py-2">Threat type</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Received</th>
                  </tr>
                </thead>
                <tbody>
                  {query.data.items.map((a) => (
                    <tr key={a.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                      <td className="px-3 py-2">
                        <SeverityBadge value={a.severity} band={a.band} />
                      </td>
                      <td className="px-3 py-2">
                        <Link href={`/alerts/${a.id}`} className="font-medium text-slate-900 underline">
                          {a.subject}
                        </Link>
                        <div className="text-xs text-slate-500">{a.sender}</div>
                      </td>
                      <td className="px-3 py-2">
                        {a.receiver_name}
                        <div className="text-xs text-slate-500">{a.receiver_role}</div>
                      </td>
                      <td className="px-3 py-2">{THREAT_LABEL[a.threat_type]}</td>
                      <td className="px-3 py-2">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-600">{formatDateTime(a.received_at)}</td>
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
