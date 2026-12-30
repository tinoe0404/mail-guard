import { http, HttpResponse } from "msw";
import type { DashboardRole, Me, StaffRole, Status } from "@/lib/api/generated";
import { addAudit, createDb, type MockDb } from "./db";
import { MOCK_ACCOUNTS, MOCK_PASSWORD, MODEL_RESULTS } from "./fixtures";

/**
 * Mock API. It imitates the status codes and role checks of the real API so the screens can
 * be built against them. It proves nothing about security: no real cookies, CSRF or sessions.
 */
const BASE = "http://localhost:8000";
const SESSION_KEY = "mock-session-user";

export type MockOptions = {
  /** Where the mock keeps "who is signed in". Browser: sessionStorage. Tests: memory. */
  session?: { get(): string | null; set(v: string | null): void };
};

function memorySession() {
  let value: string | null = null;
  return { get: () => value, set: (v: string | null) => void (value = v) };
}

export function browserSession() {
  return {
    get: () => {
      try {
        return window.sessionStorage.getItem(SESSION_KEY);
      } catch {
        return null;
      }
    },
    set: (v: string | null) => {
      try {
        if (v === null) window.sessionStorage.removeItem(SESSION_KEY);
        else window.sessionStorage.setItem(SESSION_KEY, v);
      } catch {
        /* mock only */
      }
    },
  };
}

const err = (status: number, code: string, message: string) =>
  HttpResponse.json({ code, message }, { status });

export function createHandlers(options: MockOptions = {}, dbOverride?: MockDb) {
  const db = dbOverride ?? createDb();
  const session = options.session ?? memorySession();

  function current(): Me | null {
    const name = session.get();
    if (!name) return null;
    const user = db.users.find((u) => u.username === name);
    return user ? { username: user.username, dashboard_role: user.dashboard_role } : null;
  }

  /** Returns the user, or an error response (401 not signed in, 403 wrong role). */
  function guard(roles: DashboardRole[] | null): { me: Me } | { response: Response } {
    const me = current();
    if (!me) return { response: err(401, "not_signed_in", "Sign in to continue.") };
    if (roles && !roles.includes(me.dashboard_role))
      return { response: err(403, "forbidden", "Your account type cannot do this.") };
    return { me };
  }

  const paged = <T,>(items: T[], url: URL) => {
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1) || 1);
    const size = Math.min(100, Math.max(1, Number(url.searchParams.get("page_size") ?? 25) || 25));
    return { items: items.slice((page - 1) * size, page * size), page, page_size: size, total: items.length };
  };

  const handlers = [
    http.post(`${BASE}/login`, async ({ request }) => {
      const body = (await request.json().catch(() => null)) as { username?: string; password?: string } | null;
      if (!body?.username || !body?.password) return err(422, "invalid_input", "Enter a username and password.");
      const user = db.users.find((u) => u.username === body.username);
      if (user?.locked) return err(423, "account_locked", "This account is locked. Ask an administrator.");
      const known = MOCK_ACCOUNTS.some((a) => a.username === body.username);
      if (!user || !known || body.password !== MOCK_PASSWORD) {
        if (user) {
          user.failed_attempts += 1;
          addAudit(db, user.username, "login_failed", "session", "-", `Wrong password (attempt ${user.failed_attempts})`);
        }
        // Same message either way, so it never reveals which field was wrong.
        return err(401, "invalid_credentials", "Wrong username or password.");
      }
      user.failed_attempts = 0;
      session.set(user.username);
      addAudit(db, user.username, "login", "session", "-", "Signed in");
      return HttpResponse.json({ username: user.username, dashboard_role: user.dashboard_role });
    }),

    http.post(`${BASE}/logout`, () => {
      const me = current();
      if (me) addAudit(db, me.username, "logout", "session", "-", "Signed out");
      session.set(null);
      return new HttpResponse(null, { status: 204 });
    }),

    http.get(`${BASE}/me`, () => {
      const g = guard(null);
      return "response" in g ? g.response : HttpResponse.json(g.me);
    }),

    http.get(`${BASE}/alerts`, ({ request }) => {
      const g = guard(["analyst", "admin"]);
      if ("response" in g) return g.response;
      const url = new URL(request.url);
      const band = url.searchParams.get("band");
      const threat = url.searchParams.get("threat_type");
      const status = url.searchParams.get("status");
      const rows = db.alerts
        .filter((a) => (!band || a.band === band) && (!threat || a.threat_type === threat) && (!status || a.status === status))
        .sort((a, b) => b.severity - a.severity || b.received_at.localeCompare(a.received_at))
        .map((a) => ({
          id: a.id,
          received_at: a.received_at,
          receiver_name: a.receiver_name,
          receiver_role: a.receiver_role,
          sender: a.sender,
          subject: a.subject,
          threat_type: a.threat_type,
          likelihood: a.likelihood,
          severity: a.severity,
          band: a.band,
          status: a.status,
        }));
      return HttpResponse.json(paged(rows, url));
    }),

    http.get(`${BASE}/alerts/:id`, ({ params }) => {
      const g = guard(["analyst", "admin"]);
      if ("response" in g) return g.response;
      const alert = db.alerts.find((a) => a.id === Number(params.id));
      if (!alert) return err(404, "not_found", "That alert does not exist.");
      addAudit(db, g.me.username, "view_alert", "alert", String(alert.id), "Opened alert");
      return HttpResponse.json(alert);
    }),

    ...(["release", "confirm"] as const).map((kind) =>
      http.post(`${BASE}/alerts/:id/${kind}`, async ({ params, request }) => {
        const g = guard(["analyst", "admin"]);
        if ("response" in g) return g.response;
        const alert = db.alerts.find((a) => a.id === Number(params.id));
        if (!alert) return err(404, "not_found", "That alert does not exist.");
        const body = (await request.json().catch(() => null)) as { note?: string } | null;
        const note = body?.note?.trim() ?? "";
        if (note.length < 10) return err(422, "note_too_short", "The note must be at least 10 characters.");
        if (alert.status !== "held") return err(409, "already_decided", "Someone has already decided this alert.");
        const status: Status = kind === "release" ? "released" : "confirmed";
        alert.status = status;
        alert.decision = { decided_by: g.me.username, decided_at: new Date().toISOString(), note };
        addAudit(db, g.me.username, kind, "alert", String(alert.id), note);
        return HttpResponse.json(alert);
      }),
    ),

    http.get(`${BASE}/audit`, ({ request }) => {
      const g = guard(["auditor", "admin"]);
      if ("response" in g) return g.response;
      const url = new URL(request.url);
      const user = url.searchParams.get("user");
      const action = url.searchParams.get("action");
      const rows = db.audit
        .filter((r) => (!user || r.username.includes(user)) && (!action || r.action === action))
        .sort((a, b) => b.id - a.id);
      return HttpResponse.json(paged(rows, url));
    }),

    http.get(`${BASE}/audit/verify`, () => {
      const g = guard(["auditor", "admin"]);
      if ("response" in g) return g.response;
      // Mock: always intact. The real check recomputes the hash chain.
      return HttpResponse.json({ intact: true, rows_checked: db.audit.length, first_broken_row: null });
    }),

    http.get(`${BASE}/users`, () => {
      const g = guard(["admin"]);
      return "response" in g ? g.response : HttpResponse.json(db.users);
    }),

    http.post(`${BASE}/users`, async ({ request }) => {
      const g = guard(["admin"]);
      if ("response" in g) return g.response;
      const body = (await request.json().catch(() => null)) as
        | { username?: string; password?: string; dashboard_role?: DashboardRole }
        | null;
      if (!body?.username || !body.dashboard_role || (body.password?.length ?? 0) < 12)
        return err(422, "invalid_input", "Username, role and a password of at least 12 characters are required.");
      if (db.users.some((u) => u.username === body.username))
        return err(409, "username_taken", "That username already exists.");
      const user = {
        id: db.nextUserId++,
        username: body.username,
        dashboard_role: body.dashboard_role,
        failed_attempts: 0,
        locked: false,
      };
      db.users.push(user);
      addAudit(db, g.me.username, "create_user", "user", String(user.id), `Created ${user.username}`);
      return HttpResponse.json(user, { status: 201 });
    }),

    http.patch(`${BASE}/users/:id`, async ({ params, request }) => {
      const g = guard(["admin"]);
      if ("response" in g) return g.response;
      const user = db.users.find((u) => u.id === Number(params.id));
      if (!user) return err(404, "not_found", "That user does not exist.");
      const body = (await request.json().catch(() => ({}))) as { dashboard_role?: DashboardRole; locked?: boolean };
      if (body.dashboard_role) user.dashboard_role = body.dashboard_role;
      if (typeof body.locked === "boolean") {
        user.locked = body.locked;
        if (!body.locked) user.failed_attempts = 0;
      }
      addAudit(db, g.me.username, "update_user", "user", String(user.id), JSON.stringify(body));
      return HttpResponse.json(user);
    }),

    http.get(`${BASE}/roles`, () => {
      const g = guard(["admin"]);
      return "response" in g ? g.response : HttpResponse.json(db.roles);
    }),

    http.put(`${BASE}/roles`, async ({ request }) => {
      const g = guard(["admin"]);
      if ("response" in g) return g.response;
      const body = (await request.json().catch(() => null)) as StaffRole[] | null;
      const valid =
        Array.isArray(body) &&
        body.every((r) =>
          [r.confidentiality_weight, r.integrity_weight, r.availability_weight].every(
            (w) => typeof w === "number" && w >= 0 && w <= 1,
          ),
        );
      if (!valid) return err(422, "invalid_weights", "Each weight must be a number from 0 to 1.");
      db.roles = body!.map((r) => ({ ...r }));
      addAudit(db, g.me.username, "update_roles", "roles", "-", "Role-access table changed");
      return HttpResponse.json(db.roles);
    }),

    http.get(`${BASE}/models`, () => {
      const g = guard(["analyst", "auditor", "admin"]);
      return "response" in g ? g.response : HttpResponse.json(MODEL_RESULTS);
    }),

    http.post(`${BASE}/emails/ingest`, async ({ request }) => {
      const g = guard(["admin"]);
      if ("response" in g) return g.response;
      const form = await request.formData().catch(() => null);
      const file = form?.get("file");
      if (!(file instanceof File)) return err(422, "invalid_input", "Choose an email file (.eml or .txt).");
      addAudit(db, g.me.username, "ingest", "email", "-", `Uploaded ${file.name}`);
      // Mock: the file is accepted but NOT scored. No alert is created.
      return HttpResponse.json({ accepted: 1, message: "Mock: file accepted but not scored." }, { status: 202 });
    }),
  ];

  return { handlers, db };
}
