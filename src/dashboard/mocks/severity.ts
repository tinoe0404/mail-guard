/**
 * Mock-only copy of the design formula: severity = 10 x likelihood x impact, one decimal.
 * Integer arithmetic with round-half-up, so 0.95-style float errors cannot appear.
 * The dashboard never calculates severity itself; it shows what the API returns.
 * NOTE for the backend: Python's round() uses float and banker's rounding. Specify the same
 * rounding (half up, on exact decimals) there, or scores will differ by 0.1 at ties.
 */
export function severity(likelihood: number, impact: number): number {
  const product = Math.round(likelihood * 100) * Math.round(impact * 100);
  return Math.floor(product / 100 + 0.5) / 10;
}

export type BandName = "low" | "medium" | "high";

export function bandOf(value: number): BandName {
  if (value < 4) return "low";
  if (value < 7) return "medium";
  return "high";
}
