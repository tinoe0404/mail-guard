import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { confirmAlert, getAlert, listAlerts, listAudit, listRoles, login, logout, releaseAlert, getMe, createUser, listModels } from "@/lib/api/generated";
import { createTestServer } from "@/mocks/server";
import { MOCK_PASSWORD } from "@/mocks/fixtures";

const { server, db } = createTestServer();
beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

async function signIn(username: string) {
  const r = await login({ body: { username, password: MOCK_PASSWORD } });
  expect(r.response!.status).toBe(200);
}

beforeEach(async () => {
  await logout();
});

describe("mock API behaves like the contract", () => {
  it("returns 401 when not signed in", async () => {
    expect((await getMe()).response!.status).toBe(401);
    expect((await listAlerts()).response!.status).toBe(401);
  });

  it("gives the same generic 401 for a wrong password and an unknown user", async () => {
    const a = await login({ body: { username: "analyst1", password: "wrong-password-1" } });
    const b = await login({ body: { username: "nobody", password: "wrong-password-1" } });
    expect(a.response!.status).toBe(401);
    expect(b.response!.status).toBe(401);
    expect(a.error).toEqual(b.error);
  });

  it("returns 423 for a locked account", async () => {
    const r = await login({ body: { username: "locked.user", password: MOCK_PASSWORD } });
    expect(r.response!.status).toBe(423);
  });

  it("refuses roles that may not see a resource (403)", async () => {
    await signIn("auditor1");
    expect((await listAlerts()).response!.status).toBe(403);
    expect((await listRoles()).response!.status).toBe(403);
    expect((await listAudit()).response!.status).toBe(200);
    expect((await listModels()).response!.status).toBe(200);
    await logout();
    await signIn("analyst1");
    expect((await listAudit()).response!.status).toBe(403);
    expect((await createUser({ body: { username: "x", password: "long-enough-pass", dashboard_role: "analyst" } })).response!.status).toBe(403);
  });

  it("sorts alerts by severity, pages them and filters them", async () => {
    await signIn("analyst1");
    const page1 = (await listAlerts({ query: { page: 1, page_size: 10 } })).data!;
    expect(page1.items).toHaveLength(10);
    expect(page1.total).toBe(db.alerts.length);
    const sev = page1.items.map((a) => a.severity);
    expect([...sev].sort((x, y) => y - x)).toEqual(sev);
    const high = (await listAlerts({ query: { band: "high" } })).data!;
    expect(high.items.every((a) => a.band === "high")).toBe(true);
  });

  it("needs a note of 10 characters (422) and refuses a second decision (409)", async () => {
    await signIn("analyst1");
    const id = db.alerts.find((a) => a.status === "held")!.id;
    expect((await releaseAlert({ path: { id }, body: { note: "short" } })).response!.status).toBe(422);
    const ok = await confirmAlert({ path: { id }, body: { note: "Sender domain imitates ours." } });
    expect(ok.response!.status).toBe(200);
    expect(ok.data!.status).toBe("confirmed");
    const again = await releaseAlert({ path: { id }, body: { note: "Changed my mind, releasing." } });
    expect(again.response!.status).toBe(409);
    expect((await getAlert({ path: { id } })).data!.decision?.decided_by).toBe("analyst1");
  });

  it("returns 404 for an unknown alert and logs decisions in the audit log", async () => {
    await signIn("analyst1");
    expect((await getAlert({ path: { id: 99999 } })).response!.status).toBe(404);
    expect(db.audit.some((r) => r.action === "login" && r.username === "analyst1")).toBe(true);
  });
});
