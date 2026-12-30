import type { AlertDetail, AuditEntry, StaffRole, UserAccount } from "@/lib/api/generated";
import { buildAlerts, buildAudit, buildUsers, SEED_ROLES } from "./fixtures";

/** In-memory mock database. Resets on page reload. Mock only: the real API uses SQLite. */
export type MockDb = {
  alerts: AlertDetail[];
  audit: AuditEntry[];
  users: UserAccount[];
  roles: StaffRole[];
  nextUserId: number;
  nextAuditId: number;
};

export function createDb(): MockDb {
  const roles = SEED_ROLES.map((r) => ({ ...r }));
  const audit = buildAudit();
  return {
    alerts: buildAlerts(roles),
    audit,
    users: buildUsers(),
    roles,
    nextUserId: 100,
    nextAuditId: audit.length + 1,
  };
}

export function addAudit(
  db: MockDb,
  username: string,
  action: string,
  targetType: string,
  targetId: string,
  details: string,
) {
  db.audit.push({
    id: db.nextAuditId++,
    timestamp: new Date().toISOString(),
    username,
    action,
    target_type: targetType,
    target_id: targetId,
    details,
  });
}
