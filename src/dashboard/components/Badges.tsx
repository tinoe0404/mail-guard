import type { Band, Status } from "@/lib/api/generated";
import { BAND_LABEL, STATUS_LABEL, formatSeverity } from "@/lib/format";

const BAND_STYLE: Record<Band, string> = {
  low: "bg-emerald-100 text-emerald-900 ring-emerald-300",
  medium: "bg-amber-100 text-amber-900 ring-amber-300",
  high: "bg-red-100 text-red-900 ring-red-300",
};

export function SeverityBadge({ value, band }: { value: number; band: Band }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-sm font-semibold ring-1 ring-inset ${BAND_STYLE[band]}`}
    >
      {formatSeverity(value)}
      <span className="text-xs font-medium">{BAND_LABEL[band]}</span>
    </span>
  );
}

const STATUS_STYLE: Record<Status, string> = {
  held: "bg-slate-200 text-slate-800",
  released: "bg-sky-100 text-sky-900",
  confirmed: "bg-red-100 text-red-900",
};

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`rounded px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}
