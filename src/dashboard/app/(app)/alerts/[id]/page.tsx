"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { SeverityBadge, StatusBadge } from "@/components/Badges";
import { EmailText, UntrustedList } from "@/components/EmailText";
import { ErrorNotice, Loading } from "@/components/Notices";
import type { AlertDetail } from "@/lib/api/generated";
import { useAlert, useDecision } from "@/lib/api/hooks";
import { ApiFailure } from "@/lib/api/unwrap";
import { PROPERTY_LABEL, THREAT_LABEL, formatDateTime } from "@/lib/format";

const MIN_NOTE = 10;

function DecisionForm({ alert }: { alert: AlertDetail }) {
  const [note, setNote] = useState("");
  const release = useDecision(alert.id, "release");
  const confirm = useDecision(alert.id, "confirm");
  const busy = release.isPending || confirm.isPending;
  const tooShort = note.trim().length < MIN_NOTE;
  const error = release.error ?? confirm.error;

  return (
    <div className="rounded border border-slate-200 bg-white p-4">
      <h2 className="font-semibold">Your decision</h2>
      <p className="mt-1 text-sm text-slate-600">
        This email is held. Nothing is deleted: release it to the receiver, or confirm it as a threat (it stays in quarantine).
      </p>
      <label className="mt-3 block text-sm">
        Note (required, at least {MIN_NOTE} characters)
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          className="mt-1 w-full rounded border border-slate-300 px-3 py-2"
        />
      </label>
      {error && (
        <div className="mt-2">
          <ErrorNotice error={error} />
          {error instanceof ApiFailure && error.status === 409 && (
            <p className="mt-1 text-xs text-slate-600">The alert has been reloaded with the other decision.</p>
          )}
        </div>
      )}
      <div className="mt-3 flex gap-3">
        <button
          disabled={tooShort || busy}
          onClick={() => release.mutate(note.trim())}
          className="rounded border border-slate-400 bg-white px-4 py-2 text-sm disabled:opacity-40"
        >
          Release to receiver
        </button>
        <button
          disabled={tooShort || busy}
          onClick={() => confirm.mutate(note.trim())}
          className="rounded bg-red-700 px-4 py-2 text-sm text-white disabled:opacity-40"
        >
          Confirm threat
        </button>
      </div>
    </div>
  );
}

export default function AlertDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const query = useAlert(id);

  if (query.isPending) return <Loading />;
  if (query.isError) {
    return (
      <div className="space-y-3">
        <ErrorNotice error={query.error} />
        <Link href="/alerts" className="text-sm underline">
          Back to alerts
        </Link>
      </div>
    );
  }
  const a = query.data;
  const maxWeight = Math.max(...a.top_words.map((w) => Math.abs(w.weight)), 0.01);

  return (
    <article className="space-y-6">
      <Link href="/alerts" className="text-sm underline">
        Back to alerts
      </Link>

      <header className="rounded border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <SeverityBadge value={a.severity} band={a.band} />
          <StatusBadge status={a.status} />
          <span className="text-sm text-slate-600">{THREAT_LABEL[a.threat_type]}</span>
        </div>
        <h1 className="mt-2 text-lg font-semibold">{a.subject}</h1>
        <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          <dt className="text-slate-500">From</dt>
          <dd className="break-all">{a.sender}</dd>
          {a.reply_to && (
            <>
              <dt className="text-slate-500">Reply-to</dt>
              <dd className="break-all font-medium text-red-800">{a.reply_to}</dd>
            </>
          )}
          <dt className="text-slate-500">To</dt>
          <dd>
            {a.receiver_name} ({a.receiver_role})
          </dd>
          <dt className="text-slate-500">Received</dt>
          <dd>{formatDateTime(a.received_at)}</dd>
        </dl>
      </header>

      <section className="rounded border border-slate-200 bg-white p-4">
        <h2 className="font-semibold">Why this score</h2>
        <p className="mt-2 text-sm">{a.explanation_text}</p>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-slate-500">Likelihood</dt>
            <dd className="font-medium">{a.likelihood.toFixed(2)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Property at risk</dt>
            <dd className="font-medium">{PROPERTY_LABEL[a.property_at_risk]}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Impact (receiver role)</dt>
            <dd className="font-medium">{a.impact.toFixed(2)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Model</dt>
            <dd className="font-medium">{a.model_version}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs text-slate-500">
          Severity = 10 × likelihood × impact. The same email scores differently for different receivers.
        </p>
        <h3 className="mt-4 text-sm font-semibold">Rules fired</h3>
        {a.rules_fired.length === 0 ? (
          <p className="text-sm text-slate-500">No rule fired. Only the model flagged this email.</p>
        ) : (
          <ul className="list-disc pl-5 text-sm">
            {a.rules_fired.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        )}
        <h3 className="mt-4 text-sm font-semibold">Top words behind the model score</h3>
        <ul className="mt-1 space-y-1">
          {a.top_words.map((w) => (
            <li key={w.word} className="flex items-center gap-3 text-sm">
              <span className="w-24 font-mono text-xs">{w.word}</span>
              <span
                className="h-2 rounded bg-slate-700"
                style={{ width: `${Math.round((Math.abs(w.weight) / maxWeight) * 160)}px` }}
              />
              <span className="text-xs text-slate-500">{w.weight.toFixed(2)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded border border-slate-200 bg-white p-4">
        <h2 className="font-semibold">Email content (plain text, untrusted)</h2>
        <div className="mt-2">
          <EmailText text={a.body_text} />
        </div>
        <h3 className="mt-4 text-sm font-semibold">Links (shown as text, not clickable)</h3>
        <UntrustedList items={a.links} empty="No links." />
        <h3 className="mt-4 text-sm font-semibold">Attachments (names only, never stored)</h3>
        <UntrustedList items={a.attachment_names} empty="No attachments." />
      </section>

      {a.status === "held" ? (
        <DecisionForm alert={a} />
      ) : (
        a.decision && (
          <section className="rounded border border-slate-200 bg-white p-4">
            <h2 className="font-semibold">Decision</h2>
            <p className="mt-1 text-sm">
              {a.status === "confirmed" ? "Confirmed as a threat" : "Released"} by {a.decision.decided_by} on{" "}
              {formatDateTime(a.decision.decided_at)}.
            </p>
            <p className="mt-1 text-sm text-slate-700">Note: {a.decision.note}</p>
          </section>
        )
      )}
    </article>
  );
}
