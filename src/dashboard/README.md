# MailGuard Health dashboard (mock phase, F0 to F3 + admin pages)

Runs entirely on made-up data. A yellow "DEMO DATA" banner shows while mocking is on.

## Run it (Mac, Node 22 or newer)
```
cd src/dashboard
npm install
npm run dev          # http://localhost:3000  (mocking is on via .env.development)
```
Demo logins (password `demo-password-123`): `analyst1`, `admin1`, `auditor1`. `locked.user` shows the locked-account screen.

## Checks
```
npm run lint
npm run typecheck
npm test             # 25 tests (Vitest + MSW)
npm run build        # production build; mock code is not bundled
npm run generate     # regenerate the typed client from ../../contract/openapi.yaml
```

## What this proves and what it does not
Proves: screens, role-based menus, 403/404/409/422/423 handling, the decision flow, plain-text rendering of email content.
Does NOT prove: real cookies, CSRF, session revocation, real permission refusals, the audit hash chain, or any accuracy figure. Those need the backend (phase F5).

## Rules
- Fixtures are hand-written, `.example` domains only. Never paste real emails (Enron, Nazario, CEAS, SpamAssassin, Hugging Face) into `mocks/`.
- Model results stay "to be measured" until real numbers exist.
- The API client in `lib/api/generated` is generated. Never edit it. Change `contract/openapi.yaml` instead.
- Do not run `npm audit fix --force` blindly. `npm audit` lists 6 findings, all in dev tooling (code generator); `npm audit --omit=dev` reports 0.
