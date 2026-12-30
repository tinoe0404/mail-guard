# FRONTEND.md: Dashboard built first with mock data

Project: mailguard-health (hybrid email threat detection for healthcare).
This file is for any AI tool or developer building the dashboard. It is tool-agnostic.
Source of truth for behaviour: the "System design" doc, sections 8 (API and dashboard) and 9 (security).
If this file and the system design disagree, the system design wins. Report the disagreement; do not pick silently.

---

## 1. Purpose and the one big rule

Build the whole dashboard now, against a **mock API**, so the supervisor and Felly can click through the product before any backend exists. Then build the real backend to the same contract, and switch the dashboard from mocks to the real API.

**The one big rule: the mock must never pretend to be a result.**
- Mock alerts, scores and emails are made-up demo data. A visible "DEMO DATA" banner shows whenever mocking is on.
- The Model results page shows **"to be measured"** for every number, exactly as the design doc's results table does. No invented F1, false-positive rate or accuracy figures. A fake number in a screenshot can end up in the report.
- No real email text in fixtures. Not from Enron, Nazario, CEAS, SpamAssassin or Hugging Face. Write the fixtures by hand.

## 2. Time-box and order of work

This is a preview, not the project. The ML work (Objectives 1 to 3) is what gets graded and sold.
- Estimate (a guess, not a measurement): 3 to 5 working days for phases F0 to F3. Stop at the end of F3 even if it looks plain.
- Do not let this delay Stage 1 data prep. The design's cut list already says dashboard polish is cut second, after DistilBERT.
- Never polish before the contract (F0) is written.

| Phase | Work | Done when |
|---|---|---|
| F0 | Write `contract/openapi.yaml`, generate the typed client, set up mocks | Client compiles; every endpoint has a mock |
| F1 | App shell, login, role-based navigation, error pages | Each role sees only its own menu |
| F2 | Alert queue, email detail, release and confirm | Demo script steps 1, 2, 3 and 5 are clickable |
| F3 | Audit log, model results | Auditor and analyst views work |
| F4 | Admin: users, roles table, email upload (cut first if time runs short) | Admin can edit a role weight |
| F5 | Switch to the real backend (section 9) | Same screens work with mocking off |

## 3. Contract first

1. Write `contract/openapi.yaml` by hand from section 8 of the system design (new folder at the repo root; add it to the folder structure in the design doc).
2. Generate the typed client with `@hey-api/openapi-ts`. Never hand-write fetch calls or types for API data.
3. Mocks are **MSW (Mock Service Worker) v2** handlers, typed from the generated types, so a mock that drifts from the contract fails to compile.
4. When the FastAPI backend exists, compare its generated `openapi.json` with `contract/openapi.yaml`. Any difference is a bug in one of them. Schemathesis (already in the plan) tests the backend against the contract.
5. The AI tool building this must not invent endpoints or fields. If a screen needs something missing, add it to the contract in a separate, visible change and tell the human.

### Gaps found in the system design (resolved 2026-12-28)

These were missing from the first API table. All five are now written into the system design (section 8) and into `contract/openapi.yaml`. The table is kept so the reasons stay visible.

| # | Gap | Decision |
|---|---|---|
| 1 | No way to ask "who am I and what role do I have" after login. The token is in an HttpOnly cookie, so the page cannot read it. | Add `GET /me` returning `username` and `dashboard_role` (any signed-in user). |
| 2 | Section 8 says data-changing requests carry an anti-CSRF token, but not how the dashboard gets it. | Double-submit: login sets a readable `csrf_token` cookie; the client echoes it in an `X-CSRF-Token` header. The API compares the two. |
| 3 | `GET /alerts` has "filters" but no names, no paging. | Query params: `band`, `threat_type`, `status`, `page`, `page_size` (default 25), sorted by severity descending. Same for `GET /audit` (`user`, `action`, `from`, `to`, paging). |
| 4 | Error codes are undefined. | 401 not signed in or expired; 403 not allowed; 409 email already decided; 422 invalid input (for example missing note); 423 account locked; 5xx server error. All errors return `{ "code": "...", "message": "..." }`. |
| 5 | `GET /roles` returns role weights; staff (the receivers) are shown by name on alerts, but no staff endpoint exists. | Alerts embed `receiver_name` and `receiver_role`. No staff endpoint needed. |

## 4. Stack (libraries chosen because they are widely used and well known)

Next.js (App Router) with TypeScript, Tailwind CSS, TanStack Query, `@hey-api/openapi-ts`, MSW (v3 in the current build), Vitest with Testing Library. Pin exact versions in the lockfile. Add nothing else without asking.

Deviations from the first version of this file (decided during the build, 2026-12-30):
- **No shadcn/ui.** Components are small hand-written Tailwind components. Fewer moving parts, nothing to learn mid-project.
- **No Recharts yet.** The model results page is a table of "to be measured" cells. Add a chart only after real measurements exist (Stage 4 onward).
- **No Playwright yet.** The sandbox the first build ran in had no browser, so end-to-end tests were not written or run. Add one test per role when building on your Mac (acceptance checklist, section 11).
- **msw v3**, not v2. Same `http` / `HttpResponse` API. The option to ignore unknown requests is `onUnhandledFrame` (v2: `onUnhandledRequest`).

Folder (inside `src/dashboard/`):
```
app/            routes (login, alerts, alerts/[id], audit, models, admin/users, admin/roles, admin/upload)
components/     SeverityBadge, StatusBadge, RoleGate, EmailText, DemoBanner, ...
lib/api/        generated client (never edit by hand)
lib/auth/       current-user hook (calls GET /me), role-to-menu map
mocks/          MSW handlers, fixtures, severity helper
tests/          unit and end-to-end tests
```

## 5. Screens and who sees them

Access comes from section 8 of the design. The API enforces it; the UI only mirrors it. Hiding a button is never the protection.

| Screen | Route | Analyst | Admin | Auditor |
|---|---|---|---|---|
| Login | /login | yes | yes | yes |
| Alert queue | /alerts | yes | yes | no |
| Email detail | /alerts/[id] | yes | yes | no |
| Audit log (+ verify) | /audit | no | yes | yes |
| Model results | /models | yes | yes | yes |
| Users | /admin/users | no | yes | no |
| Role-access table | /admin/roles | no | yes | no |
| Upload email | /admin/upload | no | yes | no |

Landing page after login: analyst and admin go to /alerts; auditor goes to /audit.
A user who opens a route they are not allowed to see gets a plain "Not allowed" page (403), not a blank screen.

### Alert queue
- Table sorted by severity, highest first. Columns: severity (number plus band label), threat type, receiver and role, sender, subject, status, received time.
- Filters: band, threat type, status. Default filter: status = held.
- Severity badge shows the number **and** the word Low, Medium or High. Never rely on colour alone.
- Bands: 0 to 3.9 Low, 4 to 6.9 Medium, 7 to 10 High.

### Email detail
- Header: severity, band, threat type, receiver and role, status.
- "Why this score": the plain-English reason from the API, rules that fired, top words, property at risk (confidentiality, integrity or availability), impact weight, likelihood, model version.
- Email content: sender, reply-to, subject, body, links, attachment names (names only).
- Buttons: **Release** and **Confirm**. Each opens a form with a required note (non-empty after trimming; minimum length is a proposal, 10 characters). Buttons are disabled once status is not held. A 409 shows "Already decided by someone else" and reloads.
- Neither button deletes anything. The page says so.

### Audit log
Table: time, user, action, target, details. A "Verify log" button calls `GET /audit/verify` and shows either "Chain intact" or "First broken row: N".

### Model results
Rows v1, v2, v3. Columns as in the design's results table (F1 on clean emails, false-positive rate, accuracy on A and B, accuracy on C and D). Every value reads "to be measured" until real results exist. Add a calibration chart slot (empty state) for later.

### Admin
Users: list, create, change account type, lock or unlock. Roles table: edit the three weights (0 to 1) per role, with a warning that changes affect future scores. Upload: choose a `.eml` file, send to `POST /emails/ingest`. Every admin write needs the CSRF header.

## 6. Handling untrusted email content (security, applies from day one)

- Show subject, body, sender and links as **plain text** through normal React rendering.
- `dangerouslySetInnerHTML` is banned. Add an ESLint rule that fails the build if it appears.
- Links are shown as text, not `<a>` tags. Do not make them clickable. Show them in a monospace block.
- Never render attachments or images. Show attachment names only.
- Never put email text in the page title, a URL, local storage or a log message.
- The body area keeps line breaks (`white-space: pre-wrap`) and has a maximum height with scrolling.

## 7. Mock data (all made up)

Mock severity must come from one helper that mirrors the design formula: `severity = round(10 x likelihood x impact, 1)`. Use integer arithmetic (for example round(likelihood*100 x impact*100 / 1000) / 10) so 0.95-style rounding errors cannot appear. A unit test checks the first five rows below against the design's worked examples.

Impact: confidentiality, integrity or availability weight of the receiver's role, chosen by threat type. Spam is a fixed 0.1.
Role weights (C / I / A): General staff 0.2/0.1/0.1; Billing 0.7/0.6/0.2; Nurse 0.8/0.5/0.2; Doctor 0.9/0.9/0.3; IT administrator 1.0/1.0/1.0. These are placeholders (design section 7).

| # | Threat type | Receiver role | Likelihood | Property | Expected severity | Band |
|---|---|---|---|---|---|---|
| 1 | Credential-harvesting | General staff | 0.9 | Confidentiality | 1.8 | Low |
| 2 | Credential-harvesting | Billing | 0.9 | Confidentiality | 6.3 | Medium |
| 3 | Credential-harvesting | Doctor | 0.9 | Confidentiality | 8.1 | High |
| 4 | Impersonation | Billing | 0.9 | Integrity | 5.4 | Medium |
| 5 | Malicious attachment | IT administrator | 0.9 | Availability | 9.0 | High |
| 6 | Spam | Nurse | 0.9 | fixed 0.1 | 0.9 | Low |
| 7 | Other phishing | Nurse | 0.75 | Confidentiality | 6.0 | Medium |
| 8 | Impersonation | Doctor | 0.8 | Integrity | 7.2 | High |
| 9 | Credential-harvesting | Nurse | 0.6 | Confidentiality | 4.8 | Medium |
| 10 | Malicious attachment | Billing | 0.7 | Availability | 1.4 | Low |

Add about 20 more rows, mixed statuses (held, released, confirmed), so paging and filters have something to do.
Rows 1 to 3 use the same made-up phishing text sent to three different receivers, so the demo can show "same email, different score" (demo script step 3).
Also include fixtures for: an empty queue, a 403, a 409 on decision, a 423 locked account, and a slow response (2 seconds) to test loading states.
Mock logins: one account per type (analyst, admin, auditor). Mock passwords go in the mock file only and are never real passwords.

## 8. What mocks cannot prove (do not claim these are done)

Mock mode cannot test and must not be reported as testing:
- The HttpOnly, Secure, SameSite=Strict cookie (MSW runs in the browser and cannot set an HttpOnly cookie).
- The anti-CSRF check, session revocation on logout, and account lockout.
- That the API really refuses a role (the mock only imitates 403).
- The audit hash chain and its verification.
- Anything about accuracy, false-positive rate, calibration or red-team results.

All of these are tested in phase F5 against the real API, and in the security tests in section 9 of the design.
In mock mode the "signed-in user" is held in memory only. Real mode never stores a token in the page.

## 9. Switching to the real backend (F5)

1. Mocking is on only when `NEXT_PUBLIC_API_MOCKING=enabled` in `.env.development`. A production build fails if that flag is set.
2. Point the generated client at the API base URL from an environment variable.
3. Requests send cookies (`credentials: include`). Data-changing requests send `X-CSRF-Token`.
4. Delete nothing from the mocks; keep them for tests.
5. Re-run the end-to-end test for each role against the real API.
6. Run the design's dashboard security tests (admin endpoint as analyst, changed IDs, injection text, repeated wrong passwords, expired token, script tags in an email, audit log edit attempt, directly edited audit row) and an OWASP ZAP scan. Record every result, including failures.

## 10. Handling errors and empty states

| Situation | What the user sees |
|---|---|
| 401 | Redirect to login with "Session ended, please sign in again" |
| 403 | "Not allowed" page, with a link back to their landing page |
| 409 on release or confirm | "Already decided by someone else", then reload the alert |
| 422 | Show the field error (for example "A note is required") |
| 423 on login | "Account locked. Try again later or ask an admin." (never say whether the username exists) |
| 5xx or network error | "Something went wrong. The email is still held." plus a retry button |
| Empty queue | "No held emails" |
| Loading | Skeleton rows, not a blank page |

Login errors never reveal whether the username or the password was wrong.

## 11. Acceptance checklist for the mock phase (end of F3)

- [ ] `DEMO DATA` banner visible on every page while mocking is on.
- [ ] Rows 1 to 5 of the table in section 7 show 1.8, 6.3, 8.1, 5.4 and 9.0.
- [ ] Each of the three accounts sees only its own menu and lands on the right page.
- [ ] Opening a forbidden route shows the 403 page.
- [ ] Release and Confirm both require a note and neither deletes anything.
- [ ] Email text appears as plain text; links are not clickable; the ESLint ban is active.
- [ ] Model results page shows "to be measured" and no invented numbers.
- [ ] Generated client compiles; no hand-written API types.
- [ ] Production build fails if mocking is enabled.
- [ ] Demo script steps 1, 2, 3 and 5 can be clicked through end to end.
- [ ] Section 8 limits are written into the final report, not hidden.

## 12. Instructions for the AI tool building this

- Read this file and the system design (sections 8 and 9) before writing code.
- Build one phase at a time (F0 to F5). Stop after each phase and show the result.
- Do not add libraries, endpoints, roles or fields that are not listed here.
- Do not put secrets, tokens or real email text anywhere in the code.
- When something is unclear, ask. Do not guess about security behaviour.
