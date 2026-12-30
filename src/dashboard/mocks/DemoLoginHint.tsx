/** Demo-only login hint. Replaced by an empty component in production builds. */
export function DemoLoginHint() {
  if (process.env.NEXT_PUBLIC_API_MOCKING !== "enabled") return null;
  return (
    <p className="mt-6 rounded border border-slate-200 bg-white p-3 text-xs text-slate-600">
      Demo logins: analyst1, admin1, auditor1. Password: demo-password-123. Try locked.user to see the locked screen.
    </p>
  );
}
