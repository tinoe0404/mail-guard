# PROJECT BRIEF: Hybrid Email Threat Detection for Healthcare

Paste this file at the start of every AI session (any tool). Then say which stage you are working on. For dashboard work also paste FRONTEND.md; for data work also paste data/README.md.

## 1. What we are building
An email filter for a hospital. It flags spam and phishing, then scores each threat from 0 to 10 by how much it endangers patient data, based on **who received it**. A secure dashboard lets IT staff review the ranked threats.

**Main innovation:** the risk score depends on the receiver's role (a phishing email to a doctor scores higher than the same email to general staff).

## 2. Objectives (what must work and be demonstrable)
1. Detector: flags spam and phishing emails, wrongly flags under 1% of genuine emails. (Confidentiality, availability)
2. Red-team test: alters phishing emails to fool the detector, then retrain and show it catches more. (Integrity)
3. Risk score: 0 to 10 per flagged email, based on the receiver's role, with a plain-English reason. (Confidentiality, integrity, availability)
4. Secure dashboard: login, role-based access, tamper-evident audit log, quarantine, ranked by score. (Confidentiality, integrity, availability)

## 3. Hard rules (never break these)
- **Never use test emails for training or retraining.** Split first, then never touch the test set.
- Remove duplicates before splitting. Strip clues that reveal which dataset an email came from (dates, header details).
- **Never delete a flagged email.** Change its status (held, released, confirmed).
- **Audit log is append-only and tamper-evident.** Database triggers block UPDATE and DELETE on it, and each row stores a hash of the previous row (hash chain). A verification check names the first broken row. Be honest in reports: this shows tampering, it does not make tampering impossible.
- Passwords stored only as salted hashes (Argon2). Never plain text.
- Permissions are checked **in the API** on every request, deny by default. Hiding a button is not security.
- Untrusted email content is shown as plain text only. Never render HTML, never run scripts, never open or store attachments (store names only).
- Use parameterised database queries only.
- If scoring fails, **hold the email for review**. Never silently deliver it.
- No real patient data. Only public or made-up emails.
- Handle malicious samples as text only. Never open them in an email client or browser. Never put dataset files in Git.
- Write the hospital-style synthetic emails **before** the rules, and keep them out of rule tuning and training. They are for the demo and a final check only.
- Reviewers who rate emails for Objective 3 never see the system's likelihood or score.
- The red-team module only alters existing emails. It never writes new phishing from scratch.
- **Do not invent results.** Any number in a report must come from a real run. Write "to be measured" until then. Run experiments with 3 random seeds and report the average.
- Role weights are placeholders to be tuned later. Do not present them as facts.

## 4. Stack (free and open-source only)
Python, pandas, scikit-learn (TF-IDF + logistic regression), SHAP, nlpaug (alterations), datasketch (near-duplicates), Faker and Jinja2 (synthetic hospital emails), scipy (Spearman), FastAPI with Pydantic, pwdlib[argon2] and PyJWT (passwords and tokens), sqlite3 from the standard library, pytest and Schemathesis (tests), Next.js with TypeScript and @hey-api/openapi-ts (dashboard and generated API client), OWASP ZAP in Docker, Git. Runs on one computer.
**Use only these libraries.** Do not add another without checking it is maintained and documented. Do not copy older FastAPI auth examples that use passlib or python-jose. OAuth2PasswordBearer does not verify tokens by itself, so write the verification.
TextAttack is **not** used for the main red-team attacks: its attacks read the model's predictions, and our attacker cannot see scores.
The Next.js dashboard only calls the API. All login, session and permission logic lives in the API, not in the dashboard. Hiding a screen in the dashboard is never the only protection.

## 5. Folder structure
```
contract/    openapi.yaml: the API contract that the dashboard mocks and the backend both follow
data/        raw, cleaned, split emails (data/README.md describes each source; never in Git)
src/ingest/  mail source (imaplib, .eml upload) and parser
src/detect/  rules, features, model, combiner
src/redteam/ alteration attacks, retraining, evaluation
src/risk/    role table, scoring, explainer
src/api/     FastAPI app, login, permissions, audit log
src/dashboard/  Next.js (TypeScript) front end
models/      saved v1, v2 and v3
tests/       unit tests and security tests
reports/     results tables, rating sheets
```

## 6. Pipeline
Offline: data prep -> train and red-team -> model files (v1, v2, v3).
Online: mail source -> parser -> hybrid detector -> risk engine (uses role table) -> explainer -> database -> API -> dashboard. Login, permissions and audit log sit around the API.

## 7. Detection spec (Objective 1)
1. Clean text: strip HTML, lowercase, keep URLs as separate items.
2. Rule layer: each rule that fires adds a weight. Sum capped at 1 = rule score. Rules also pick the threat type.
3. ML layer: TF-IDF on words and two-word phrases, plus link features (number of links, link-text mismatch, shortened links, sender/reply-to mismatch). Logistic regression with class weights. Output = probability of threat.
4. Combiner: likelihood = weighted mix of rule score and ML probability. Choose the weights and the cut-off on a **validation set** so that under 1% of genuine emails are flagged. Then **calibrate** the score (Platt scaling: a one-feature LogisticRegression, or CalibratedClassifierCV, fitted on a separate part of the validation data) so 0.9 means about nine in ten. Report a calibration curve.
5. Label: below cut-off = genuine (inbox). At or above = held, with threat type. If only the model flagged it and no rule fired, the type defaults to **Other phishing** (confidentiality weight) and the explanation says so.

Example rules (starting weights, to be tuned): asks for password plus has a link (credential-harvesting); link text shows one site but real address differs (phishing); shortened link or look-alike domain (phishing); sender and reply-to differ (phishing); risky attachment .exe, .zip, macro document (malicious attachment); display name matches a staff member but address does not (impersonation); urgent or threatening wording, blacklisted sender (spam or phishing).

Split: dedupe, then 80/20 stratified, validation set taken from the 80%. Also train on some collections and test on others. Repeat with 3 seeds.
Compare against: rules only, ML only, SpamAssassin on the same test emails (default settings, and again with its Bayes filter trained on our training split; it needs the original raw files with headers).
Measure: precision, recall, F1, false-positive rate, with 95% bootstrap confidence intervals. Also report precision on a second test set with a realistic mix (for example 1 threat to 10 genuine emails). Targets: FPR under 1% (reported with its interval), F1 above both baselines.
Datasets: all five required sets are downloaded and verified (2026-12-27) in data/raw/. Facts, checksums and cautions are in data/README.md.
- SpamAssassin: 6,047 emails with raw headers (easy_ham 2,500; easy_ham_2 1,400; hard_ham 250; spam 500; spam_2 1,397). The only source with headers.
- Enron (CMU, May 7 2015): 517,401 genuine emails, 150 users. Real people's email: research use only, no redistribution, no personal details in reports. Sample a few thousand.
- CEAS 2008 (Zenodo curated CSV, CC BY 4.0): 39,154 emails, label 1 = spam (21,842), 0 = genuine (17,312). No raw headers.
- Nazario (Zenodo curated CSV, CC BY 4.0): 1,565 emails, all phishing, old, with non-email junk rows to drop. Column order differs from CEAS (urls before label): read columns by name.
- Hugging Face `zefang-liu/phishing-email-dataset`: 18,650 rows, pre-processed text, overlaps Enron and other sources, its phishing label includes spam. Supplementary training only, after de-duplication; never the test set.
- Optional, not downloaded: Nigerian fraud letters. Not used: Ling-Spam.
- Hospital-style emails: synthetic, about 200, still to be written (before the rules; kept out of rule tuning and training).
Known risk: a model could learn the source (Nazario era vs Enron) instead of phishing. The Stage 1 shortcut check must test this.

## 8. Red-team spec (Objective 2)
Attacker: an outsider who can change email wording but cannot see rules, model, training data or scores.
| Type | Example | Use |
|---|---|---|
| A look-alike characters | password -> passw0rd | training |
| B synonym swaps | verify -> confirm | training |
| C typos and spacing | missing letters, extra spaces | **test only** |
| D filler or reordering | harmless extra sentences | **test only** |

Tools: A = nlpaug OcrAug; B = SynonymAug; C = KeyboardAug, RandomCharAug, SplitAug; D = RandomWordAug plus our own filler-sentence script.
Process: alter phishing emails at several strengths (5%, 10%, 20%) -> measure v1 on altered test emails and on genuine emails -> build v3, the standard cheap defence (v1 model with a text-cleaning step in front: look-alike characters mapped back to letters, inserted spaces and punctuation removed, lowercase; optionally also character n-gram TF-IDF) -> build v2 by retraining on the training data plus altered training emails of types A and B, **plus altered genuine emails labelled genuine** -> measure v2 on A and B (seen), C and D (unseen), and clean data -> measure v3 the same way -> save all three models and results. Alterations are made by fixed rules and random choice and never read the model's scores.
Results table columns: F1 clean, false-positive rate, accuracy on A and B, accuracy on C and D, for v1, v2 and v3.
Expect clear gains on A and B, smaller on C and D. v3 may beat v2 on A and lose on B. Report which defence wins on each type, and whatever else is found.

## 9. Risk spec (Objective 3)
`severity = round(10 * likelihood * impact, 1)`
- likelihood (0 to 1) from the detector, calibrated.
- impact (0 to 1) = the receiver's weight for the property the threat mainly attacks.

| Threat type | Property attacked |
|---|---|
| Credential-harvesting, other phishing | Confidentiality |
| Impersonation | Integrity |
| Malicious attachment | Availability |
| Spam | fixed impact 0.1 |

Starting role weights (confidentiality / integrity / availability): General staff 0.2/0.1/0.1; Billing 0.7/0.6/0.2; Nurse 0.8/0.5/0.2; Doctor 0.9/0.9/0.3; IT admin 1.0/1.0/1.0.
Check: likelihood 0.9 credential-harvesting to General staff = 1.8; to Billing = 6.3; to Doctor = 8.1. Impersonation to Billing = 5.4. Malicious attachment to IT admin = 9.0.
Bands: 0 to 3.9 low, 4 to 6.9 medium, 7 to 10 high.
Explanation: built from a template using SHAP top words, rules fired, receiver role and property at risk. Example: "Severity 8.1, high. Rules fired: asks for a password and contains a link. Words such as verify and account raised the model's score. The main risk is to confidentiality, because the receiver is a doctor with full access to patient records."
Validation: about 100 emails (written before scoring) rated 0 to 10 by 3 to 5 security reviewers using the same written instructions. Reviewers see the email and the receiver's role, never any system score. Compare with the system score using Spearman correlation with 95% bootstrap confidence intervals, and report reviewer agreement. Compare against three baselines: likelihood alone; likelihood times a yes/no flag for whether the role can open patient records; role weight alone. The claim holds only if the full score beats all three. Tune on one half, test on the other, then swap halves. Because reviewers see the role, role-aware scores start ahead, so report the baseline comparison even if the gain is small.

## 10. Database (SQLite)
- roles: id, name, confidentiality_weight, integrity_weight, availability_weight (0 to 1)
- staff: id, name, email_address, role_id
- users: id, username, password_hash, dashboard_role, failed_attempts, locked_until
- sessions: jti, user_id, issued_at, expires_at, revoked
- emails: id, received_at, staff_id, sender, reply_to, subject, body_text, links, attachment_names, source
- detections: id, email_id, rule_score, ml_probability, likelihood, label, threat_type, model_version
- risk_scores: id, detection_id, property_at_risk, impact, severity, band, explanation_text, top_words
- quarantine: email_id, status (held, released, confirmed), decided_by, decided_at, note
- audit_log: id, timestamp, user_id, action, target_type, target_id, details, prev_hash, row_hash (append-only, hash-chained)
- model_versions: version, trained_at, false_positive_rate, f1, adversarial_accuracy

## 11. API and dashboard (Objective 4)
Accounts: Analyst (see ranked alerts, read reasons, release or confirm held emails). Admin (all analyst actions, plus manage users and role table). Auditor (read-only audit log and model results).
Screens: login, alert queue (ranked by severity, filter by band, threat type, status), email detail (reason, rules fired, top words, receiver role, Release and Confirm buttons, note required), audit log, admin pages (users, role table, upload test emails), model results (v1, v2 and v3, each value "to be measured" until real results exist).
Endpoints: POST /login, POST /logout; GET /me (any signed-in user: username and account type); GET /alerts (filters band, threat_type, status; page, page_size 25; sorted by severity) and GET /alerts/{id} (analyst, admin); POST /alerts/{id}/release and /confirm (analyst, admin, note required); GET /audit and GET /audit/verify (auditor, admin); GET, POST, PATCH /users (admin); GET, PUT /roles (admin); GET /models (analyst, auditor, admin); POST /emails/ingest (admin or mail poller).
Errors return a code and a message with status 401, 403, 409 (already decided), 422, 423 (locked) or 5xx. Data-changing requests send an X-CSRF-Token header that must match the csrf_token cookie set at login (double submit). Every endpoint checks account type. Anything not listed is denied. Every read of an email and every change writes an audit row.

## 12. Security design
- Account lock after repeated failures (for example 5). Log failed and successful logins.
- Signed session tokens that expire (for example 30 minutes), kept in an HttpOnly, Secure, SameSite=Strict cookie, never in local storage. Each token has an id in the sessions table, so logout, password change and account lock revoke it, and every request checks it. Requests that change data also need an anti-CSRF token. Signing secret from the environment, never in code.
- Audit hash chain: save the latest hash outside the database (for example in the report), because someone with full access could rewrite the whole chain.
- HTTPS between dashboard and API (self-signed certificate for the demo).
Tests to write and record: analyst calls an admin-only endpoint (refused, logged); changing an ID in the address to read another record (refused); injection text in login and search fields (rejected or plain text); repeated wrong passwords (locked); expired token reused (refused); email body with script tags opened (plain text, nothing runs); attempt to edit or delete the audit log (blocked); a row changed directly in the database file (chain check names it); a logged-out token reused (refused); OWASP ZAP scan (no high-risk findings left unfixed).

## 13. Build order
0. **Frontend first (decided 2026-12-28).** Build the dashboard against a mock API before Stage 1 continues: phases F0 to F3 in FRONTEND.md, time-boxed to about 3 to 5 working days (an estimate). It never replaces a gate. The mock uses made-up data under a DEMO DATA banner and cannot test cookies, CSRF, revocation, real permission refusals or the audit chain. Those are tested after the switch to the real API.
1. Week 1: repo, download/clean/dedupe/split data, write the hospital-style emails, rules-only filter, SpamAssassin set up. Done when clean splits exist and both baselines run.
2. Week 2: TF-IDF model, combiner and threshold, compare with baselines, first simple risk score with role table, recruit reviewers. Done when the Objective 1 results table is complete.
3. Week 3: alteration attacks, v1 measurements, v2 retraining, v3 text-cleaning baseline, unseen-type test. Done when the Objective 2 results table is complete.
4. Week 4: repeat with 3 seeds, fix problems, collect reviewer ratings. Done when results are repeatable.
5. After: tune the risk score, create the database schema, build API and dashboard, run security tests, rehearse demo. Done when the demo script runs end to end.

If time runs short, cut in this order: optional DistilBERT comparison, dashboard polish (admin pages first, analyst screens stay), optional datasets. Never cut the Objective 1 to 3 tests, the audit log or the permission checks. The project deadline is not yet known.

## 14. Demo script (the final thing must do this)
1. Send three emails: a genuine lab result to a doctor, a generic spam message, a credential-harvesting email.
2. Show them classified and ranked on the dashboard. Open the credential email and read its reason.
3. Send the same phishing email to a billing clerk and to general staff. Show different scores.
4. Alter a blocked phishing email with an unseen change type. Show v1 missing it and v2 catching it, then show the full results table.
5. As an analyst, release a wrongly held email and show the audit entry. Then show an analyst refused on an admin page.

## 15. How to work with the AI tool
- Work on **one stage at a time**. Ask it to restate the stage and its "done when" before writing code.
- Ask for tests with the code. Run them yourself.
- Do not let it change a hard rule (section 3) or a target without telling you why.
- If it gives a metric, ask which run and which seed produced it. If it cannot say, do not use it.
- Paste real error output when something fails. Do not paraphrase.
