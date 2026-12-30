import { ApiFailure } from "@/lib/api/unwrap";

export function ErrorNotice({ error, retry }: { error: unknown; retry?: () => void }) {
  const message =
    error instanceof ApiFailure
      ? error.status === 0
        ? "Cannot reach the server. Check the connection and try again."
        : error.status === 404
          ? "That item does not exist."
          : error.message
      : "Something went wrong.";
  return (
    <div role="alert" className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-900">
      {message}
      {retry && (
        <button onClick={retry} className="ml-3 underline">
          Try again
        </button>
      )}
    </div>
  );
}

export function Forbidden() {
  return (
    <div role="alert" className="rounded border border-slate-300 bg-white p-6">
      <h1 className="text-lg font-semibold">You do not have access to this page</h1>
      <p className="mt-1 text-sm text-slate-600">Your account type cannot open it. The server checks this too.</p>
    </div>
  );
}

export function Loading({ label = "Loading…" }: { label?: string }) {
  return <p className="text-sm text-slate-500">{label}</p>;
}

export function Pagination({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  return (
    <nav aria-label="Pages" className="mt-3 flex items-center justify-between text-sm">
      <span className="text-slate-600">
        Page {page} of {pages} ({total} items)
      </span>
      <span className="flex gap-2">
        <button
          disabled={page <= 1}
          onClick={() => onPage(page - 1)}
          className="rounded border border-slate-300 bg-white px-3 py-1 disabled:opacity-40"
        >
          Previous
        </button>
        <button
          disabled={page >= pages}
          onClick={() => onPage(page + 1)}
          className="rounded border border-slate-300 bg-white px-3 py-1 disabled:opacity-40"
        >
          Next
        </button>
      </span>
    </nav>
  );
}
