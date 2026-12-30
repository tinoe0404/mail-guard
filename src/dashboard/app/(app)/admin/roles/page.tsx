"use client";

import { useState } from "react";
import { ErrorNotice, Loading } from "@/components/Notices";
import type { StaffRole } from "@/lib/api/generated";
import { useRoles, useUpdateRoles } from "@/lib/api/hooks";

type Key = "confidentiality_weight" | "integrity_weight" | "availability_weight";
const COLUMNS: Array<{ key: Key; label: string }> = [
  { key: "confidentiality_weight", label: "Confidentiality" },
  { key: "integrity_weight", label: "Integrity" },
  { key: "availability_weight", label: "Availability" },
];

function RolesForm({ initial }: { initial: StaffRole[] }) {
  const save = useUpdateRoles();
  const [draft, setDraft] = useState<StaffRole[]>(() => initial.map((r) => ({ ...r })));
  const invalid = draft.some((r) => COLUMNS.some((c) => !(r[c.key] >= 0 && r[c.key] <= 1)));

  return (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate(draft);
            }}
          >
            <div className="overflow-x-auto rounded border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-100 text-xs uppercase text-slate-600">
                  <tr>
                    <th className="px-3 py-2">Staff role</th>
                    {COLUMNS.map((c) => (
                      <th key={c.key} className="px-3 py-2">
                        {c.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {draft.map((r, i) => (
                    <tr key={r.id} className="border-b border-slate-100 last:border-0">
                      <td className="px-3 py-2 font-medium">{r.name}</td>
                      {COLUMNS.map((c) => (
                        <td key={c.key} className="px-3 py-2">
                          <input
                            type="number"
                            step="0.1"
                            min={0}
                            max={1}
                            aria-label={`${r.name} ${c.label}`}
                            value={r[c.key]}
                            onChange={(e) =>
                              setDraft(draft.map((x, j) => (j === i ? { ...x, [c.key]: Number(e.target.value) } : x)))
                            }
                            className="w-20 rounded border border-slate-300 px-2 py-1"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {invalid && <p className="mt-2 text-sm text-red-700">Each weight must be between 0 and 1.</p>}
            {save.isError && (
              <div className="mt-2">
                <ErrorNotice error={save.error} />
              </div>
            )}
            {save.isSuccess && <p role="status" className="mt-2 text-sm text-emerald-800">Saved. New scores use these weights. Past scores are not recalculated.</p>}
            <button disabled={save.isPending || invalid} className="mt-3 rounded bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50">
              Save weights
            </button>
          </form>
  );
}

export default function RolesPage() {
  const query = useRoles();
  return (
    <section>
      <h1 className="text-xl font-semibold">Role-access table</h1>
      <p className="mt-1 text-sm text-slate-600">
        How much patient data each staff role can reach, per security property (0 to 1). These weights set the impact in every severity score. Current values are placeholders until a hospital IT officer reviews them.
      </p>
      <div className="mt-4">
        {query.isPending && <Loading />}
        {query.isError && <ErrorNotice error={query.error} retry={() => query.refetch()} />}
        {query.data && <RolesForm initial={query.data} />}
      </div>
    </section>
  );
}
