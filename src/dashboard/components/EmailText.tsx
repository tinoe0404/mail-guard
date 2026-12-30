/**
 * Email content is untrusted. It is rendered as plain text only (React escapes it), links are
 * shown as text and never clickable, and attachments are names only.
 */
export function EmailText({ text }: { text: string }) {
  return (
    <pre className="whitespace-pre-wrap break-words rounded border border-slate-200 bg-slate-50 p-3 font-sans text-sm">
      {text}
    </pre>
  );
}

export function UntrustedList({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) return <p className="text-sm text-slate-500">{empty}</p>;
  return (
    <ul className="space-y-1 text-sm">
      {items.map((item) => (
        <li key={item} className="break-all font-mono text-xs">
          {item}
        </li>
      ))}
    </ul>
  );
}
