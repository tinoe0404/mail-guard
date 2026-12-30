import type { Band, Property, Status, ThreatType, DashboardRole } from "@/lib/api/generated";

export const THREAT_LABEL: Record<ThreatType, string> = {
  credential_harvesting: "Credential-harvesting",
  impersonation: "Impersonation",
  malicious_attachment: "Malicious attachment",
  other_phishing: "Other phishing",
  spam: "Spam",
};

export const PROPERTY_LABEL: Record<Property, string> = {
  confidentiality: "Confidentiality",
  integrity: "Integrity",
  availability: "Availability",
  none: "Fixed low impact (spam)",
};

export const BAND_LABEL: Record<Band, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

export const STATUS_LABEL: Record<Status, string> = {
  held: "Held",
  released: "Released",
  confirmed: "Confirmed threat",
};

export const ACCOUNT_LABEL: Record<DashboardRole, string> = {
  analyst: "Analyst",
  admin: "Admin",
  auditor: "Auditor",
};

/** Fixed locale and zone so the same time reads the same everywhere. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return (
    new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    }).format(date) + " UTC"
  );
}

export function formatSeverity(value: number): string {
  return value.toFixed(1);
}
