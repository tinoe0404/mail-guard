# Build plan: from setup to final demo

Dec 26, 2026 · @Tinotenda

## 1. Where we build

Everything is built and run on your own laptop. Nothing runs in a hosted or cloud sandbox, and no cloud account is needed.

- **What runs locally:** the Python code, the SQLite database, the FastAPI server and the Next.js dashboard. Git keeps the history.
- **Datasets:** you download them yourself. The chat workspace I use cannot reach most websites, so I cannot fetch them for you.
- **Handling malicious samples.** This is the only sandbox idea in the project. Public phishing collections can hold live links and infected files. Keep them in `data/raw`, read them only as text through code, and never open them in an email client or browser. The system itself never opens or stores attachments.
- **Red-team module:** it alters existing emails on your machine only and never sends anything.

## 2. Datasets to download

Use genuine email from Enron and SpamAssassin, and phishing and spam from Nazario, CEAS 2008 and the Hugging Face set. Add a small synthetic hospital set that you generate. All five required sets were downloaded and checked on 2026-12-27 (gzip test or md5 checksum, plus row counts), so the sizes below are the verified ones.

| Dataset | Use here | Size reported | Labels | How to get it | Catch |
| --- | --- | --- | --- | --- | --- |
| [SpamAssassin public corpus](https://spamassassin.apache.org/old/publiccorpus/readme.html) | Genuine and spam baseline | spam 500, spam\_2 1,397, easy\_ham 2,500, easy\_ham\_2 1,400, hard\_ham 250; 6,047 in total (verified). Each folder also holds one cmds file that is not an email | Yes, by folder | Apache page, files of 1 to 2 MB each. Also on [Hugging Face](https://huggingface.co/datasets/talby/spamassassin), licence listed as unknown | Mail from 2002 to 2005, much of it from mailing lists |
| [Enron email dataset (CMU)](https://www.cs.cmu.edu/~enron/) | Main source of genuine business email | 517,401 messages from 150 users, May 7, 2015 version; 423 MB download, 2.5 GB on disk unpacked (verified) | No labels, so treat as genuine | CMU page, `enron_mail_20150507.tar.gz` | Not guaranteed spam-free. Sample a few thousand, do not use all |
| [Nazario phishing corpus (Zenodo curated CSV)](https://zenodo.org/records/8339691) | Main source of phishing | 1,565 emails in the curated CSV, all labelled phishing (verified) | All phishing | Zenodo curated CSV (Nazario.csv, 7.8 MB, md5 4022d055bb7cf8602f30f768f652e91e, CC BY 4.0). Columns: sender, receiver, date, subject, body, urls, label | Holds non-email rows (for example a MAILER-DAEMON folder-data placeholder labelled phishing) that cleaning must drop. Live links: handle as text only. Old (to 2017) and mostly one person’s inbox, so the class is small and narrow |
| [Phishing Email Dataset on Hugging Face](https://huggingface.co/datasets/zefang-liu/phishing-email-dataset) | Quick ready-made CSV | Phishing\_Email.csv, 52 MB, 18,650 rows (verified) | Safe Email or Phishing Email | Download the CSV, or load with the `datasets` library. Licence LGPL-3.0 | A copy of a Kaggle set that merges other collections (its first row looks like Ling-Spam, others like Enron), so it overlaps with the rest. Text is pre-processed with no headers, and its Phishing label includes plain spam. Deduplicate across all sources, use for training only, never as the test set |
| [CEAS 2008 (Zenodo curated CSV)](https://zenodo.org/records/8339691) | Extra spam and genuine email, cross-collection test | 39,154 emails: 17,312 genuine, 21,842 spam | Yes | Zenodo record “Phishing Email Curated Datasets”, file CEAS\_08.csv (67.9 MB, md5 1f0d59191eec892a709995d48cd8decb, CC BY 4.0). Columns: sender, receiver, date, subject, body, label, urls. 1 = spam, 0 = genuine | Spam rather than phishing |
| [Kaggle all-in-one set](https://www.kaggle.com/datasets/naserabdullahalam/phishing-email-dataset) | Shortcut only | Merges Enron, Ling, CEAS, Nazario, Nigerian and SpamAssassin | Yes | Kaggle, probably needs a free account | Hides which collection each email came from. That breaks the cross-collection test, so prefer the separate sources |
| [Nigerian fraud letters (CLAIR)](<https://aclweb.org/aclwiki/CLAIR_collection_of_fraud_email_(Repository)>) | Optional extra fraud examples | More than 2,500 letters from 1998 on | All fraud | ACL data repository | Old and formulaic. Skip unless time allows |
| Hospital-style set | Demo, role scoring, reviewer ratings | About 200 emails, you generate | You label | Written by you from templates with placeholder domains | Synthetic. Say so in the report |

Ling-Spam (2,412 genuine messages from a linguistics mailing list, 481 spam) is not worth using here. Its topic is too narrow, and I could not confirm a working download link.

**Status (2026-12-27).** All five required datasets are downloaded and verified. Still to do: write each source, link, download date and licence into `data/README.md` (a ready-made DATA\_README.md exists). The SpamAssassin licence line is blank, and Enron states no licence (research use only, no redistribution). Do not put the data in Git.

## 3. Setup checklist

Finish these before writing detection code. Items marked later can wait until their stage.

**Computer and tools**

- [ ] Create the project folder with the structure in `PROJECT_BRIEF.md`, start a private Git repository, and add `data/`, `models/` and `.env` to `.gitignore`.
- [ ] Install Python 3.11 or newer and make a virtual environment. Install the libraries listed in section 5.
- [ ] Put `PROJECT_BRIEF.md` in the repository root, together with FRONTEND.md, and save DATA\_README.md as data/README.md.
- [ ] Fix three random seeds (for example 0, 1, 2) and use only those in every experiment.
- [ ] Set up SpamAssassin for the baseline. Budget half a day. If it fights you, run it in Docker or on Linux. I have not checked the install steps for your machine.
- [ ] Install Node.js (LTS) now and create the Next.js app for the mock-first dashboard phase (F0 in FRONTEND.md).
- [ ] Later: install OWASP ZAP before Stage 7.
- [ ] Optional, only after the core works: a free GPU notebook for the DistilBERT comparison.

**Data**

- [ ] Download each dataset in section 2 into its own folder under `data/raw/`.
- [ ] Write the source, link, download date and licence of each into `data/README.md`.
- [ ] Check that the antivirus is on and that nothing in `data/raw/` opens automatically.
- [ ] Write the generator for the 200 hospital-style emails (genuine and phishing, placeholder domains only). Do this before writing the rules, and keep these emails out of rule tuning and training.

**People**

- [ ] Agree with your supervisor that alteration types C and D are held back for testing, before you see any results.
- [ ] Ask your supervisor or a hospital IT officer for the role weights. Until then the placeholder table in the design stands.
- [ ] Recruit 3 to 5 security-trained reviewers by week 2 and write one page of rating instructions for them.

## 4. Build sequence with a test gate after each objective

Build in this order. Do not start a stage until the gate of the one before it passes. Stages 3, 4, 5 and 7 are the four objective gates.

**Frontend first (decided 2026-12-28).** After Stage 0 and before Stage 1, build the dashboard against a mock API (phases F0 to F3 in FRONTEND.md), so the supervisor can click through the product early. It is time-boxed to about 3 to 5 working days (an estimate) and does not replace any gate. Stage 7 then means: finish the admin pages (F4), switch from mocks to the real API (F5), and run the security tests through the screens.

| Stage | Work | Test gate | When |
| --- | --- | --- | --- |
| 0. Setup | Finish the checklist in section 3 | `pytest` runs. Every dataset folder exists and has an entry in `data/README.md` | Days 1 to 2 |
| 1. Data prep | Parse every source into one table (id, source, label, subject, body, links, attachment names). Read CSV columns by name, because CEAS and Nazario order label and urls differently. Drop non-email rows (for example the MAILER-DAEMON placeholder in Nazario) and cap or drop extremely long rows. Remove exact and near-duplicate emails across all sources. Strip clues that show the source, such as dates and headers. Split 80/20 with the same share of threats in each part, and take a validation set out of the 80%. Lock the test set and record its file hash | An automated test shows no email appears in two splits. Class shares are logged. **Shortcut check:** among genuine emails only, a model that guesses Enron or SpamAssassin should not be near-perfect. If it is, clues remain, so clean more | Week 1 |
| 2. Baselines | Build the rules-only filter. Run SpamAssassin on the same test emails (default settings, and again with its Bayes filter trained on the training split), using the original raw files with full headers, which it relies on. Keep the raw file for every test email. Text-only sets such as the Hugging Face CSV cannot be scored by it | Both give precision, recall, F1 and false-positive rate on the same test set | Week 1 |
| 3. Detector (Objective 1) | TF-IDF and link features, logistic regression with class weights, the combiner, and the cut-off chosen on the validation set only. Then calibrate the likelihood (Platt scaling on a separate part of the validation data) and set the default threat type for emails flagged only by the model. Add a train-on-some-collections, test-on-others run. Repeat with 3 seeds | **Gate 1:** false-positive rate under 1% on the test set, with a 95% confidence interval, and results on a second test set with a realistic threat mix. F1 above rules-only and above SpamAssassin (both versions). Results saved to `reports/` | Week 2 |
| 4. Red-team (Objective 2) | Generate alteration types A to D with nlpaug, plus one small script for filler sentences. Alter emails after the split, never before it. Measure v1. Build v2 from the training data plus altered training emails (A, B) plus altered genuine emails. Build v3: the v1 model with a text-cleaning step in front (look-alike characters turned back into letters, inserted spaces removed). Test v1, v2 and v3 on A, B, C, D and on clean emails | **Gate 2:** an automated test proves no test email, or altered copy of one, is in retraining. The v1, v2 and v3 results table is complete. The allowed loss on clean emails was written down before the run | Week 3 |
| 5. Risk engine (Objective 3) | Role table, threat-to-property map, the formula, the explainer. Have reviewers rate about 100 emails without showing them any system score | **Gate 3:** unit tests reproduce the five worked examples (1.8, 6.3, 8.1, 5.4, 9.0). Every flagged email has a plain-English reason. Spearman correlation reported on both held-out halves with 95% confidence intervals, next to three simpler scores: likelihood alone, likelihood times a yes/no patient-data flag, and role alone | First version in weeks 2 to 4, finish after |
| 6. Database and API | Schema, append-only audit triggers with a hash chain, hashed passwords, lockout, expiring tokens in an HttpOnly cookie with a revocable session id, anti-CSRF token, deny-by-default permissions, audit writes | API-level security tests pass before any screen is built: admin endpoint refused for analyst, changed ID refused, injection text harmless, lockout works, expired or logged-out token refused, audit edit blocked, a row changed directly in the database caught by the chain check | After month 1 |
| 7. Dashboard (Objective 4) | Finish the Next.js dashboard that was built first on mocks: admin pages (F4), then switch to the real API (F5). Screens: login, alert queue, email detail, audit log, admin pages, model results | **Gate 4:** the section 9 security tests pass through the screens too. OWASP ZAP finds no high-risk issue left unfixed. Email text with script tags shows as plain text | After month 1 |
| 8. Demo rehearsal | Run the demo script on a clean database | Two full runs in a row succeed. Screenshots saved | After month 1 |
| 9. Write-up | Results tables, security test log, limitations | Every number traces to a saved run. Anything unmeasured says “to be measured” or is removed | End |

**If a gate fails.** Stop and fix the cause, then rerun the stage. Never tune on the test set to pass a gate. If a target such as the 1% false-positive rate is still missed, report the measured number and say so.

## 5. Libraries to use

Use only the libraries below. Each is either documented for exactly this use or standard. Do not add another without checking that it is maintained and documented.

| Job | Use | Notes |
| --- | --- | --- |
| Read and clean emails | pandas, and the Python standard library (`email`, `mailbox`, `html`, `urllib.parse`, `difflib`) | Reads .eml and mbox files, strips HTML, splits links, and compares look-alike domains without extra installs |
| Load the Hugging Face CSV | Hugging Face `datasets`, or plain pandas | The dataset page lists both |
| Near-duplicates (Stage 1) | [datasketch](https://github.com/ekzhu/datasketch) | MinHash with LSH, for finding near-identical emails across sources |
| Model, splits, metrics | scikit-learn: `Pipeline`, `TfidfVectorizer`, `LogisticRegression(class_weight=...)`, `train_test_split(stratify=...)`, `metrics` | Everything in Stage 3 without custom model code. Platt scaling is a one-feature LogisticRegression, or CalibratedClassifierCV |
| Statistics | numpy, scipy (`scipy.stats.spearmanr`) | Spearman correlation for Objective 3, and bootstrap confidence intervals for every reported result (numpy). Reviewer agreement can be the average pairwise Spearman between reviewers |
| Alterations (Stage 4) | [nlpaug](https://nlpaug.readthedocs.io/en/latest/augmenter/char/char.html) | A: `OcrAug`. B: `SynonymAug`. C: `KeyboardAug`, `RandomCharAug`, `SplitAug`. D: `RandomWordAug` plus your own filler script |
| Explanations | [SHAP](https://shap.readthedocs.io/en/stable/example_notebooks/tabular_examples/linear_models/Sentiment%20Analysis%20with%20Logistic%20Regression.html) | Its own example explains TF-IDF with logistic regression. Words that raised the score come from there |
| Hospital-style emails | Faker and Jinja2 | Fake names and addresses poured into your email templates |
| Database | `sqlite3` (standard library) | Schema and append-only audit triggers are plain SQL. The audit hash chain uses hashlib (standard library). Always pass values as parameters |
| API | FastAPI with Pydantic | Pydantic checks every input |
| Passwords and tokens | `pwdlib[argon2]` and `PyJWT`, as in the [FastAPI security tutorial](https://fastapi.tiangolo.com/tutorial/security/oauth2-jwt/) | Do not copy older examples that use passlib or python-jose. `OAuth2PasswordBearer` does not check tokens by itself, so verify them in your own code ([OWASP FastAPI cheat sheet](https://cheatsheetseries.owasp.org/cheatsheets/FastAPI_Security_Cheat_Sheet.html)) |
| Tests | pytest, and [Schemathesis](https://schemathesis.readthedocs.io/) | Schemathesis generates test cases from the API’s OpenAPI schema |
| Dashboard | Next.js with TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, MSW (mock API), Vitest, Playwright, and `@hey-api/openapi-ts` | [FastAPI’s docs](https://fastapi.tiangolo.com/advanced/generate-clients/) show it generating a typed client from `http://localhost:8000/openapi.json`, so you do not write each API call by hand |
| Web security scan | OWASP ZAP in Docker | The [baseline scan](https://zaproxy.org/docs/docker/baseline-scan/) is passive only. For Gate 4 also run the full scan, which adds active probes, against your local test copy |

**Not used for the main attacks: TextAttack.** Its black-box attacks send text to the model and read the predictions. Your defined attacker cannot see scores, so those attacks would be stronger than the attacker you are testing against. Use it only as an optional extra test, after the core results are done.

## 6. Risks and what is not yet verified

Ranked from most to least likely to hurt.

1. **Inflated accuracy from dataset shortcuts.** Genuine email comes from Enron and phishing from Nazario, so a model can score high by spotting the source instead of the threat. The shortcut check in Stage 1 and the cross-collection run in Stage 3 exist to catch this.
2. **Missing the 1% target.** It is a target, not a result. Report the measured rate.
3. **Reviewers.** Finding 3 to 5 security-trained people who finish the ratings is the most likely cause of delay. Start in week 2.
4. **Old data.** The public collections are mostly from 2002 to 2015, so results may not carry over to current phishing. Say so in the limitations.
5. **Invented role weights.** They are placeholders until a hospital IT officer or your supervisor supplies values.
6. **SpamAssassin setup.** It may take longer than half a day on a laptop.
7. **Unconfirmed dataset facts.** Sizes and counts for the five downloaded sets are now verified from the files. Licences for Enron and SpamAssassin are still not confirmed (the Zenodo CSVs are CC BY 4.0, but the emails inside may carry their own terms). Confirm before you share any data, and do not redistribute it.

**Small, old phishing class.** The curated Nazario file has only 1,565 emails, all old, and the Hugging Face file labels spam as phishing. Class weights are required, and the hospital-style set matters more because it is the only modern, healthcare-style test.

**Role-aware advantage.** Reviewers see the receiver’s role, so a role-aware score starts ahead of likelihood alone. The role-only and patient-data-flag baselines in Gate 3 show whether the three-weight design adds anything beyond role information. Report that result even if it is weak.

**Deadline.** The project deadline is not known, so stages after month 1 are in order, not dated. If time runs short, cut in this order: the optional DistilBERT comparison, dashboard polish (admin pages first, analyst screens stay), then optional datasets. Never cut Gates 1 to 3, the audit log or the permission checks.

Nothing in this plan has been run yet, so the timings are estimates.
