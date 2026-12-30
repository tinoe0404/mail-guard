# System design: Hybrid email threat detection for healthcare

Prepared for Felly · 22 December 2026

## 1. Goals, Constraints and Scope of the Design

**Purpose.** This document explains how the system in the Chapter 1 proposal will be built, from an email arriving to an analyst’s decision.

**Security goals (the CIA triad).** Confidentiality: only the right people can see patient information. Integrity: information and decisions cannot be changed without permission and a record. Availability: genuine emails and systems keep working, so patient care is not delayed. Each objective in the proposal protects at least one of these, and section 9 shows how.

**Design goals.**

- Catch spam and phishing emails while wrongly flagging fewer than 1% of genuine emails.
- Rank each threat by its risk to patient data, with a reason in plain English.
- Never delete an email automatically. Everything stays reviewable and logged.
- Keep the dashboard itself secure.

**Constraints.**

- One developer, and about one month for the first two objectives.
- Free and open-source tools only. The system runs on one computer or a hospital’s local network.
- No real patient data. Only public and made-up emails are used.
- A small model (TF-IDF with logistic regression), so training takes minutes and results can be repeated.

**Out of scope.** Automatic blocking, cloud use by many organisations, attacks by staff inside the hospital, and attacks on the email server itself.

## 2. Architecture and Data Flow

The system has two paths that meet in one database. The offline path prepares data and trains the model. The online path scores every incoming email and shows the result to an analyst.

*Diagram: Two paths feed one database: training offline, scoring every email online (system architecture · offline and online paths, 1 database)*

Offline: build and harden the model\
Online: every incoming email\
Security layer: login, permissions, audit log\
Data prep · public + made-up\
Train + red-team · attack, retrain\
Model files · v1, v2 and v3\
Role-access · staff access levels\
Mail source · mailbox or file\
Parser · text, links, sender\
Hybrid detector · rules + ML model\
Risk engine · likelihood × impact\
Explainer · SHAP + rules fired\
Database · SQLite: all records\
API · FastAPI\
Dashboard · ranked alerts\
loads one version\
= main innovation (risk score)

A mailbox or uploaded file feeds the parser. The hybrid detector gives a likelihood, the risk engine combines it with the receiver’s access level, and the explainer adds the reasons. Everything is saved in the database. The API serves the dashboard, and every request passes through login, permissions and the audit log.

## 3. Components and Technology

| Component | What it does | Tools | Objective |
| --- | --- | --- | --- |
| Mail source | Reads new emails from a test mailbox or from uploaded .eml files | Python (imaplib, email) | 1 |
| Parser | Pulls out the text, subject, sender, reply-to address, links and attachment names | Python (email, regex) | 1 |
| Rule engine | Keyword, link and blacklist checks that give a rule score and a threat type | Python | 1 |
| ML classifier | Gives the chance that an email is a threat | scikit-learn (TF-IDF, logistic regression) | 1 |
| Combiner | Joins the rule score and the model’s chance into one calibrated likelihood, and sets a default threat type when only the model flags an email | Python | 1 |
| Red-team module | Alters phishing emails, measures the accuracy drop, retrains the model (v2) and compares it with a text-cleaning defence (v3) | Python, nlpaug, own scripts | 2 |
| Risk engine | Combines likelihood and impact into a 0 to 10 score | Python | 3 |
| Role-access table | Lists each staff role and its weights for confidentiality, integrity and availability | SQLite table | 3 |
| Explainer | Turns the top words, rules fired and receiver role into a plain sentence | SHAP | 3 |
| Database | Stores emails, scores, quarantine status, users and the audit log | SQLite | 4 |
| API | Serves data, checks login and permissions, writes the audit log | FastAPI | 4 |
| Dashboard | Ranked alerts, email detail, release or confirm, audit view, admin pages | Next.js (TypeScript) | 4 |

**Dashboard choice.** The dashboard is a Next.js (TypeScript) app that calls the FastAPI backend. It makes no permission decisions of its own: login, sessions and permission checks stay in the API, and the dashboard only shows what the API allows. Next.js gives full control over login, session cookies and role-based screens, which Objective 4 depends on.

## 4. Data Design

All records live in one SQLite database. Only public and made-up emails are stored, and attachments are never saved, only their names.

| Table | Main columns | Purpose |
| --- | --- | --- |
| roles | id, name, confidentiality\_weight, integrity\_weight, availability\_weight (each 0 to 1) | Staff roles and how much each could affect confidentiality, integrity and availability |
| staff | id, name, email\_address, role\_id | Who receives email, and in which role |
| users | id, username, password\_hash, dashboard\_role, failed\_attempts, locked\_until | Dashboard accounts (admin, analyst, auditor) |
| sessions | jti (token id), user\_id, issued\_at, expires\_at, revoked | Lets logout, password change and account lock cancel a token before it expires |
| emails | id, received\_at, staff\_id, sender, reply\_to, subject, body\_text, links, attachment\_names, source | One row per incoming email |
| detections | id, email\_id, rule\_score, ml\_probability, likelihood, label, threat\_type, model\_version | What the detector decided |
| risk\_scores | id, detection\_id, property\_at\_risk, impact, severity (0 to 10), band, explanation\_text, top\_words | The risk score and its plain-English reason |
| quarantine | email\_id, status (held, released, confirmed), decided\_by, decided\_at, note | The analyst’s decision on each flagged email |
| audit\_log | id, timestamp, user\_id, action, target\_type, target\_id, details, prev\_hash, row\_hash | Every action by every user |
| model\_versions | version, trained\_at, false\_positive\_rate, f1, adversarial\_accuracy | Results for v1, v2 and v3, shown on the robustness page |

**Rules for the data**

- The audit log is append-only and tamper-evident. Database triggers block any update or delete on it, and each row stores a hash of the previous row, so a change made outside the application breaks the chain and is found by a verification check.
- Passwords are stored only as salted hashes, never as plain text.
- A flagged email is never deleted. Its status changes from held to released or confirmed.
- Each detection records the model version, so results can be traced to v1 or v2.

## 5. Detection Design (Objective 1)

**Steps for every email**

1. **Clean the text.** Strip HTML, make lowercase, and keep web addresses as separate items. In training data, also remove dates, header details and other clues that show which collection an email came from.
2. **Rule layer.** Each rule that fires adds a weight. The sum, capped at 1, is the rule score. Rules also decide the threat type.
3. **ML layer.** Features are TF-IDF scores for words and two-word phrases, plus link features. A logistic regression model turns them into a probability that the email is a threat. Class weights handle the fact that genuine emails outnumber threats.
4. **Combiner.** Likelihood = a weighted mix of the rule score and the model’s probability. The weights and the cut-off are chosen on a validation set so that fewer than 1% of genuine emails are flagged. The score is then calibrated (a one-feature logistic regression, called Platt scaling, fitted on a separate part of the validation data), so that a likelihood of 0.9 means about nine in ten such emails are threats. A calibration curve is reported.
5. **Label.** Below the cut-off the email is genuine and goes to the inbox. At or above it, the email is held and labelled with the threat type. If only the model flagged it and no rule fired, the type defaults to Other phishing, which uses the confidentiality weight. This is the safe assumption for a hospital and is stated in the explanation.

**Example rules** (the weights are starting values to be tuned)

| Rule | Threat type it suggests |
| --- | --- |
| Asks for a password or login and contains a link | Credential-harvesting |
| Link text shows one site but the real address is another | Phishing |
| Link is shortened, or the domain imitates a known name | Phishing |
| Sender address and reply-to address differ | Phishing |
| Attachment type is risky, such as .exe, .zip or a macro document | Malicious attachment |
| Sender’s display name matches a known staff member but the address does not | Impersonation |
| Urgent or threatening wording, or a blacklisted sender | Spam or phishing |

**Link features for the model:** number of links, link-text mismatch, shortened links, sender and reply-to mismatch.

**Data and splits**

- Remove duplicates first, then split 80/20, keeping the same share of threats in each part. Take a validation set out of the 80%.
- Also train on some collections and test on others, to measure how well results carry over to new data.

  The made-up hospital-style emails (about 200) are written before the rules are written. They are kept out of rule tuning and training, and are used only for the demo and a final check, so the rules are not tested on their own author’s examples.
- Repeat every run with 3 different random seeds and report the average.

**What it is compared with**

| Compared system | Why |
| --- | --- |
| Rules only | Shows what machine learning adds |
| ML model only | Shows what the rules add |
| SpamAssassin, run on the same test emails, with default settings and again with its Bayes filter trained on our training split (untrained, it is an easy baseline) | A widely used free filter |

**Measures:** precision, recall, F1 score and false-positive rate (genuine emails wrongly flagged). **Targets:** a false-positive rate under 1%, and a higher F1 score than both baselines.

Also report precision on a second test set with a realistic mix (for example 1 threat to 10 genuine emails), because a balanced test set makes precision look better than it would be in a real inbox. Give 95% confidence intervals (bootstrap) for the false-positive rate. With fewer than 1,000 genuine test emails, “under 1%” is reported with its interval, not as a single number.

## 6. Red-Team Design (Objective 2)

**The attacker we test against.** An outsider who can send emails and change their wording. This attacker cannot see the rules, the model, the training data or the scores. The module protects the integrity of the detector’s decisions, meaning an attacker should not be able to steer them with small wording changes.

Alterations are made by fixed rules and random choice. The module never reads the model’s scores to choose them, so the attacker stays as defined.

**Four kinds of alteration**

| Type | Example | Used for |
| --- | --- | --- |
| A. Look-alike characters | “password” becomes “passw0rd” | Training |
| B. Synonym swaps | “verify” becomes “confirm” | Training |
| C. Typos and spacing tricks | Missing letters, extra spaces, inserted punctuation | Held back for testing only |
| D. Filler or reordering | Harmless extra sentences, reordered phrases | Held back for testing only |

Types C and D are never used in retraining. That is what lets us claim the model handles attacks it has not seen.

**Process**

1. Alter phishing emails at several strengths, such as 5%, 10% and 20% of the words or characters changed.
2. Measure the first model (v1) on the altered test emails, and on genuine emails to check for false alarms.
3. Build v2: retrain on the training data plus altered training emails of types A and B. Also add altered genuine emails labelled genuine, so the model does not learn to flag everything that looks odd.
4. Measure v2 on types A and B (seen) and on types C and D (unseen), and on the clean test set to confirm nothing was lost.
5. Build v3, the standard cheap defence: keep the v1 model but clean every email first (turn look-alike characters back into letters, remove spaces and punctuation inserted inside words, lowercase). Measure it the same way as v2. Optionally also try character n-gram TF-IDF. Save all three models and their results. The dashboard shows the comparison.

**Results table to produce**

| Model | F1 on clean emails | False-positive rate | Accuracy on A and B | Accuracy on C and D |
| --- | --- | --- | --- | --- |
| v1 | to be measured | to be measured | to be measured | to be measured |
| v2 | to be measured | to be measured | to be measured | to be measured |
| v3 (text cleaning only) | to be measured | to be measured | to be measured | to be measured |

**Rules for honest results**

- Test emails are never used in retraining.
- The module only alters existing emails. It does not write new phishing from scratch, and it stays in the test environment.
- Expect clear gains on A and B and smaller gains on C and D. v3 may do well on look-alike characters (A) and badly on synonyms (B). Report which defence wins on each type, and whatever else is found.

## 7. Risk Scoring Design (Objective 3)

**Formula.** Severity = 10 × likelihood × impact, rounded to one decimal place.

- **Likelihood (0 to 1)** comes from the hybrid detector. It is calibrated (section 5), so it can be read as a probability.
- **Impact (0 to 1)** is the receiver’s weight for the property the threat mainly attacks: confidentiality, integrity or availability.

**CIA weights by role.** Each role has a weight for confidentiality (how much patient data it can read), integrity (how much it can change records or orders) and availability (how much hospital systems depend on it). These are starting values, set with hospital IT staff and then checked against expert ratings. The threat type decides which weight is used.

| Receiver’s role | Confidentiality (reads patient data) | Integrity (changes records or orders) | Availability (systems depend on the role) |
| --- | --- | --- | --- |
| General staff | 0.2 | 0.1 | 0.1 |
| Billing | 0.7 | 0.6 | 0.2 |
| Nurse | 0.8 | 0.5 | 0.2 |
| Doctor | 0.9 | 0.9 | 0.3 |
| IT administrator | 1.0 | 1.0 | 1.0 |

| Threat type | Property it mainly attacks |
| --- | --- |
| Credential-harvesting | Confidentiality |
| Impersonation | Integrity (for example, a fake request to change an order or a payment) |
| Malicious attachment | Availability (for example, ransomware that locks systems) |
| Other phishing | Confidentiality |
| Spam | Fixed low impact of 0.1 |

**Worked examples (illustrative).** Each email below has a likelihood of 0.9, so the receiver’s role changes the score:

| Email | Receiver | Property at risk | Calculation | Severity |
| --- | --- | --- | --- | --- |
| Credential-harvesting | General staff | Confidentiality | 10 × 0.9 × 0.2 | 1.8 |
| Credential-harvesting | Billing | Confidentiality | 10 × 0.9 × 0.7 | 6.3 |
| Credential-harvesting | Doctor | Confidentiality | 10 × 0.9 × 0.9 | 8.1 |
| Impersonation | Billing | Integrity | 10 × 0.9 × 0.6 | 5.4 |
| Malicious attachment | IT administrator | Availability | 10 × 0.9 × 1.0 | 9.0 |

**Bands.** 0 to 3.9 is low, 4 to 6.9 is medium, and 7 to 10 is high.

**Plain-English reason** (built from a template). Example: “Severity 8.1, high. Rules fired: asks for a password and contains a link. Words such as verify and account raised the model’s score. The main risk is to confidentiality, because the receiver is a doctor with full access to patient records.”

**How the score is checked**

1. Choose about 100 emails covering different threat types and receiver roles. Write them before any scoring is run.
2. Ask 3 to 5 security reviewers to rate each from 0 to 10, using the same written instructions. Reviewers see the email and the receiver’s role and access, but never the system’s likelihood or score, and each rates alone.
3. Compare the average rating with the system score using Spearman correlation. Report 95% confidence intervals (bootstrap) and how well the reviewers agree with each other.
4. Compare with three simpler scores: likelihood alone; likelihood times a yes/no flag for whether the role can open patient records; and the role weight alone. The claim holds only if the full score matches the reviewers better than all three.
5. Tune the weights on one half of the emails and test on the other half, then swap the halves, so every email is tested once and the weights are never fitted to the emails they are tested on.
6. If the full score does not beat the baselines, report that as the result.

**Limit.** The role table must be filled in for each hospital. The system supports it but cannot guess it. Because reviewers see the role, any role-aware score has an advantage over likelihood alone. The two role-based baselines show whether the three-weight design adds anything beyond role information.

## 8. API and Dashboard Design (Objective 4)

**Dashboard accounts**

| Account | Can do |
| --- | --- |
| Analyst | See ranked alerts, read the reasons, release or confirm held emails |
| Admin | Everything an analyst can do, plus manage users and the role-access table |
| Auditor | Read-only access to the audit log and the model results |

**Screens**

1. **Login.**
2. **Alert queue.** Flagged emails ranked from highest to lowest severity, with filters for severity band, threat type and status.
3. **Email detail.** The plain-English reason, the rules that fired, the top words, the receiver’s role, and the Release and Confirm buttons. A note is required for each decision.
4. **Audit log.** Who did what and when.
5. **Admin pages.** Users, the role-access table, and an upload page for test emails.
6. **Model results.** v1, v2 and v3: F1, false-positive rate and accuracy on altered emails. Every value reads “to be measured” until real results exist.

**API endpoints**

| Endpoint | Who can use it | Purpose |
| --- | --- | --- |
| POST /login, POST /logout | Anyone, then signed-in users | Start and end a session |
| GET /me | Any signed-in user | Username and account type, so the dashboard shows the right menu |
| GET /alerts | Analyst, admin | Ranked list, filtered by band, threat type and status, 25 per page |
| GET /alerts/{id} | Analyst, admin | Detail and reason |
| POST /alerts/{id}/release | Analyst, admin | Release a held email, note required |
| POST /alerts/{id}/confirm | Analyst, admin | Confirm a threat, note required |
| GET /audit | Auditor, admin | Read the audit log |
| GET /audit/verify | Auditor, admin | Re-check the audit log hash chain |
| GET, POST, PATCH /users | Admin | Manage dashboard accounts |
| GET, PUT /roles | Admin | Manage the role-access table |
| GET /models | Analyst, auditor, admin | v1, v2 and v3 results |
| POST /emails/ingest | Admin or the mail poller | Add emails from a mailbox or uploaded file |

**Rules**

- Every endpoint checks the user’s account type. Anything not listed is denied.
- Every request that reads an email or changes data writes a row to the audit log.
- Releasing an email changes its status. It never deletes it.

* Login sets an HttpOnly, Secure, SameSite=Strict cookie. The token is never kept in browser local storage.
* Each token has an id in the sessions table. Logout, a password change or an account lock marks it revoked, and every request checks it.
* Requests that change data also need an anti-CSRF token.
* Audit log verification recomputes the hash chain and names the first row that does not match.

- The anti-CSRF token is delivered by double submit. Login also sets a readable csrf\_token cookie, and the dashboard repeats its value in an X-CSRF-Token header on every data-changing request. The API compares the two.
- Lists are paged with page and page\_size (default 25). GET /alerts filters by band, threat\_type and status and is sorted by severity, highest first. GET /audit filters by user, action, from and to.
- Errors return a code and a message, with status 401 (not signed in or expired), 403 (not allowed), 409 (email already decided), 422 (invalid input, for example a missing note), 423 (account locked) or 5xx. Login errors never reveal whether the username exists.

## 9. Security Design

**What the system protects:** patient information, staff logins, and the integrity of the audit trail. **Attacker:** an outsider who can send emails and try to reach the dashboard. Inside attackers and attacks on the email server are out of scope.

| Area | Design decision |
| --- | --- |
| Passwords | Stored only as salted hashes (Argon2). A minimum length is enforced. |
| Login protection | Lock the account for a period after repeated failures (for example 5). Failed and successful logins are logged. |
| Sessions | Signed tokens that expire after a short time (for example 30 minutes), kept in an HttpOnly, Secure, SameSite=Strict cookie and never in local storage. Each token has an id in the sessions table, so logout and account lock can cancel it before it expires. Requests that change data also carry an anti-CSRF token. The signing secret is read from the environment, never from the code. |
| Permissions | Checked in the API on every request, with deny by default. Hiding a button in the dashboard is never the only protection. |
| Untrusted email content | Shown as plain text only. HTML is never rendered and scripts never run. Links are shown but not clickable. Attachments are never opened or stored. |
| Database access | Parameterised queries only, so input cannot change the query. |
| Data in transit | HTTPS between the dashboard and the API, with a self-signed certificate for the demo. |
| Audit log | Append-only and tamper-evident. Records logins, email views, decisions, and user and role changes, each with the time and the user. Each row stores a hash of the previous row, and a verification check reports the first row that does not match. This shows edits made directly in the database file. It cannot stop someone with full access from rewriting the whole chain, so the latest hash is also saved outside the database, for example in the report. |
| Safe failure | If scoring fails, the email is held for review and an alert is logged. It is not silently delivered. |
| Real data | None. Only public and made-up emails are used. |

**Security tests on the dashboard**

| Test | Expected result |
| --- | --- |
| An analyst calls an admin-only endpoint | Refused and logged |
| A user changes an ID in the address to read another record they should not see | Refused |
| Login and search fields are given injection text | Rejected or treated as plain text |
| Repeated wrong passwords | Account is locked |
| An expired session token is reused | Refused |
| An email body containing script tags is opened | Shown as plain text, nothing runs |
| Someone tries to edit or delete the audit log | Blocked |
| A row of the audit log is changed directly in the database file | Verification check reports the first broken row |
| OWASP ZAP automated scan | No high-risk findings left unfixed |

Record each test’s result in the final report, including failures and how they were fixed.

**How the design covers the CIA triad**

| Property | What it means here | Controls |
| --- | --- | --- |
| Confidentiality | Only the right people see patient information and emails | Detection of password-stealing emails, login, role-based permissions, plain-text display of untrusted email, no real patient data |
| Integrity | Data and decisions cannot be changed without permission and a record | Red-team hardening of the detector, tamper-evident audit log, hashed passwords, every release or confirm decision needs a note |
| Availability | Genuine email and the system keep working | Under 1% of genuine emails flagged, quarantine instead of deletion, fast release by an analyst, held for review if scoring fails |

## 10. Evaluation Plan and Demo

| Objective | What is measured | Target | How |
| --- | --- | --- | --- |
| 1. Detect | Precision, recall, F1, false-positive rate | False-positive rate under 1%; F1 above rules-only and SpamAssassin | 80/20 split, plus training on some collections and testing on others; a second test set with a realistic mix; 3 random seeds; confidence intervals |
| 2. Harden | Accuracy on altered emails (seen and unseen types), and on clean emails | Higher accuracy on unseen types for v2 than v1, with no loss on clean emails, and a fair comparison with the v3 text-cleaning defence | v1, v2 and v3 on the results table in section 6 |
| 3. Score | Spearman correlation with reviewers’ ratings | Closer match than all three simpler scores | About 100 rated emails, 3 to 5 reviewers blind to system scores, tuning and testing on separate halves, 95% confidence intervals |
| 4. Dashboard | Security tests and the demo path | All tests in section 9 pass or are fixed | Manual checks plus an OWASP ZAP scan |

No improvement figure is promised for Objective 2 before it is measured.

**Demo script**

1. Send three emails: a genuine lab result to a doctor, a generic spam message, and a credential-harvesting email.
2. Show them classified and ranked on the dashboard. Open the credential email and read its reason.
3. Send the same phishing email to a billing clerk and to general staff, and show the different scores.
4. Alter a blocked phishing email with an unseen type of change. Show v1 missing it and v2 catching it, then show the results table so the example is not cherry-picked.
5. As an analyst, release a wrongly held email and show the audit log entry. Then show an analyst being refused on an admin page.

## 11. Build Order, Folder Structure and Open Decisions

**Build order**

| Stage | Work | Done when |
| --- | --- | --- |
| 1 (week 1) | Repository; download, clean, de-duplicate and split the data; rules-only filter; SpamAssassin set up | Clean splits exist and both baselines run |
| 2 (week 2) | TF-IDF model, combiner and threshold; comparison with baselines; first simple risk score with the role table; start recruiting reviewers | Objective 1 results table is complete |
| 3 (week 3) | Alteration attacks, v1 measurements, v2 retraining, v3 text-cleaning baseline, unseen-type test | Objective 2 results table is complete |
| 4 (week 4) | Repeat runs with 3 seeds, fix problems, collect reviewer ratings | Buffer used, results repeatable |
| After the first month | Tune the risk score, create the database schema, build the API and dashboard, run the security tests, rehearse the demo | Demo script runs end to end |

**Frontend first (decided 2026-12-28).** The five required datasets are already downloaded and verified. After the setup in stage 1, the dashboard is built first against a mock API (phases F0 to F3 in FRONTEND.md), time-boxed to about 3 to 5 working days (an estimate), so the supervisor can click through the product early. The mock shows made-up data under a DEMO DATA banner and “to be measured” for every result. It cannot test cookies, CSRF, session revocation, real permission refusals or the audit chain, so those are tested when the dashboard is switched to the real API after the first month.

**If time runs short, cut in this order:** the optional DistilBERT comparison, then dashboard polish (the admin pages go first, the analyst screens stay), then optional datasets. Never cut the Objective 1 to 3 tests, the audit log or the permission checks.

**Folder structure**

- **data/**: raw, cleaned and split emails
- **src/ingest/**: mail source and parser
- **src/detect/**: rules, features, model, combiner
- **src/redteam/**: alteration attacks, retraining, evaluation
- **src/risk/**: role table, scoring, explainer
- **src/api/**: FastAPI app, login, permissions, audit log
- **src/dashboard/**: Next.js (TypeScript) front end
- **contract/**: openapi.yaml, the API contract that the dashboard mocks and the backend both follow
- **models/**: saved v1, v2 and v3 files
- **tests/**: unit tests and security tests
- **reports/**: results tables and rating sheets

**Decisions still open**

| Decision | Recommendation |
| --- | --- |
| Which alteration types to hold back | Types C and D, confirmed in week 1 before any results are seen |
| Dashboard tool | Next.js (TypeScript), with all permission checks in the API |
| If scoring fails | Hold the email for review, not deliver it |
| Who supplies the role table values | A hospital IT officer or the supervisor, then checked against reviewers |
| Who rates the emails | 3 to 5 security-trained people, recruited by week 2 |
| Optional DistilBERT comparison | Only after the core results are complete |
| Project deadline | Not yet confirmed. The schedule after the first month is fixed once it is known |
