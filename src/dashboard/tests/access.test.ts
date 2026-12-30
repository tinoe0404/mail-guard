import { describe, expect, it } from "vitest";
import { canAccess, landingFor, navFor } from "@/lib/auth/access";

describe("role access", () => {
  it("lets analysts see alerts and models only", () => {
    expect(canAccess("/alerts", "analyst")).toBe(true);
    expect(canAccess("/alerts/3", "analyst")).toBe(true);
    expect(canAccess("/models", "analyst")).toBe(true);
    expect(canAccess("/audit", "analyst")).toBe(false);
    expect(canAccess("/admin/users", "analyst")).toBe(false);
  });

  it("lets auditors see the audit log and models only", () => {
    expect(canAccess("/audit", "auditor")).toBe(true);
    expect(canAccess("/models", "auditor")).toBe(true);
    expect(canAccess("/alerts", "auditor")).toBe(false);
    expect(canAccess("/alerts/1", "auditor")).toBe(false);
    expect(canAccess("/admin/roles", "auditor")).toBe(false);
  });

  it("lets admins see everything", () => {
    for (const path of ["/alerts", "/audit", "/models", "/admin/users", "/admin/roles", "/admin/upload"]) {
      expect(canAccess(path, "admin")).toBe(true);
    }
  });

  it("denies unknown paths by default", () => {
    expect(canAccess("/secret", "admin")).toBe(false);
    expect(canAccess("/alertsX", "admin")).toBe(false);
  });

  it("builds the nav and landing page from the role", () => {
    expect(navFor("auditor").map((n) => n.href)).toEqual(["/audit", "/models"]);
    expect(landingFor("auditor")).toBe("/audit");
    expect(landingFor("analyst")).toBe("/alerts");
    expect(landingFor("admin")).toBe("/alerts");
  });
});
