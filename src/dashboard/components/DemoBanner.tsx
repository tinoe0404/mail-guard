const MOCKING = process.env.NEXT_PUBLIC_API_MOCKING === "enabled";

/** Shown whenever the screens run on made-up data. Never hide it. */
export function DemoBanner() {
  if (!MOCKING) return null;
  return (
    <div role="status" className="bg-amber-400 px-4 py-1.5 text-center text-sm font-semibold text-amber-950">
      DEMO DATA: made-up emails and scores. Not a result. Nothing here has been measured.
    </div>
  );
}
