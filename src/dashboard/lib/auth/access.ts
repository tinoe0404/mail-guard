import type { DashboardRole } from "@/lib/api/generated";

/**
 * Which account types may open which screens. This mirrors section 8 of the system design.
 * The API enforces it; the dashboard only mirrors it. Hiding a link is never the protection.
 */
const ACCESS: Array<{ prefix: string; roles: DashboardRole[] }> = [
  { prefix: "/alerts", roles: ["analyst", "admin"] },
  { prefix: "/audit", roles: ["auditor", "admin"] },
  { prefix: "/models", roles: ["analyst", "auditor", "admin"] },
  { prefix: "/admin/users", roles: ["admin"] },
  { prefix: "/admin/roles", roles: ["admin"] },
  { prefix: "/admin/upload", roles: ["admin"] },
];

export function canAccess(path: string, role: DashboardRole): boolean {
  const rule = ACCESS.find(
    (r) => path === r.prefix || path.startsWith(`${r.prefix}/`),
  );
  return rule ? rule.roles.includes(role) : false;
}

export const NAV: Array<{ href: string; label: string }> = [
  { href: "/alerts", label: "Alerts" },
  { href: "/audit", label: "Audit log" },
  { href: "/models", label: "Model results" },
  { href: "/admin/users", label: "Users" },
  { href: "/admin/roles", label: "Role table" },
  { href: "/admin/upload", label: "Upload email" },
];

export function navFor(role: DashboardRole) {
  return NAV.filter((item) => canAccess(item.href, role));
}

export function landingFor(role: DashboardRole): string {
  return role === "auditor" ? "/audit" : "/alerts";
}
