"use client";

import { useState } from "react";
import { ErrorNotice } from "@/components/Notices";
import { useIngest } from "@/lib/api/hooks";

export default function UploadPage() {
  const ingest = useIngest();
  const [file, setFile] = useState<File | null>(null);

  return (
    <section className="max-w-xl">
      <h1 className="text-xl font-semibold">Upload an email</h1>
      <p className="mt-1 text-sm text-slate-600">
        For demos: upload one email file (.eml or .txt). It is read as text only and never opened. Use made-up or public emails only, never real patient data.
      </p>
      <form
        className="mt-4 space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (file) ingest.mutate(file);
        }}
      >
        <input
          type="file"
          accept=".eml,.txt"
          aria-label="Email file"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="block text-sm"
        />
        {ingest.isError && <ErrorNotice error={ingest.error} />}
        {ingest.data && (
          <p role="status" className="rounded border border-slate-300 bg-white p-3 text-sm">
            {ingest.data.message}
          </p>
        )}
        <button disabled={!file || ingest.isPending} className="rounded bg-slate-900 px-4 py-2 text-sm text-white disabled:opacity-50">
          {ingest.isPending ? "Uploading…" : "Upload"}
        </button>
      </form>
    </section>
  );
}
