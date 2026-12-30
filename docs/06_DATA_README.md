# DATA_README.md: datasets for mailguard-health

Put a copy of this file at `data/README.md` in the project. Raw data is never committed to Git (`data/` is in `.gitignore`).
All five required datasets were downloaded and verified on 2026-12-27.
Handling rules: text only, never open in an email client, browser, Excel or Numbers; never run anything inside an archive; no real patient data; Enron is real people's email: research use only, no redistribution, no personal details in the report.

## Corrections to 04_BUILD_PLAN.md (the plan is out of date on these points; this file wins)
- Enron: the real download is 423 MB (.tar.gz), 2.5 GB on disk when extracted. The plan's "423 MB / 1.4 GB" and the CMU page's "1.7 GB" are both not what we measured.
- Nazario: the curated CSV has 1,565 rows, all labelled phishing. The plan's 11,527 is wrong for this file.
- SpamAssassin: real email counts are below, including hard_ham at 250. Each folder also holds one `cmds` file that is not an email.
- CEAS 2008: source is the Zenodo record, not Kaggle `doryanay/ceas-08`.
- The Hugging Face file probably overlaps Enron and other sources (see entry). Supplementary only.

## SpamAssassin public corpus
Source: https://spamassassin.apache.org/old/publiccorpus/
Location: data/raw/spamassassin/ (five .tar.bz2 archives, extracted)
Email counts: easy_ham 2,500; easy_ham_2 1,400; hard_ham 250; spam 500; spam_2 1,397. Total 6,047. (Each folder also has a `cmds` file; not an email.)
Format: raw messages with full headers. The only source for header-based checks.
Licence: TO FILL IN from the corpus readme page.
Use: spam and genuine, header features, SpamAssassin baseline.

## Enron (CMU, May 7 2015 version)
Source: https://www.cs.cmu.edu/~enron/
File: enron_mail_20150507.tar.gz (423 MB). gzip test passed; 520,901 archive entries; no absolute or ".." paths.
Extracted: maildir/ with 150 user folders and 517,401 email files (2.5 GB on disk).
Use: genuine-email class only. Real people's emails, research use only, no redistribution, no attachments in this version.

## Hugging Face phishing-email-dataset (zefang-liu)
Source: https://huggingface.co/datasets/zefang-liu/phishing-email-dataset
File: Phishing_Email.csv (about 52 MB). 18,650 rows (18,651 lines parsed with the header). Licence: LGPL-3.0.
Columns: Email Text, Email Type (Safe Email / Phishing Email).
Caveats: text is pre-processed (lowercased, no headers). First row is a Linguist-list message, so it looks like a merge of other public corpora (Enron / Ling-Spam style rows) and overlaps our other sources. A 2025 paper lists an "Email4S" dataset with 18,650 samples, probably the same data (inference). "Phishing Email" includes plain spam. At least one extremely long row.
Use: supplementary training only, after near-duplicate removal against Enron and SpamAssassin. Never the test set.

## CEAS 2008 (curated CSV)
Source: https://zenodo.org/records/8339691 (Champa, Rabbi, Zibran, "Phishing Email Curated Datasets"). Licence of the record: CC BY 4.0.
File: CEAS_08.csv (67.9 MB). md5 verified: 1f0d59191eec892a709995d48cd8decb
Rows: 39,154. label 1 = spam (21,842), label 0 = genuine (17,312). (1 = spam inferred from the first row; check.)
Columns: sender, receiver, date, subject, body, label, urls. No raw headers. `urls` looks like a 0/1 flag (unconfirmed).
Use: extra spam and genuine mail for training; a second test set. Dedupe first. Real spam text with live links: handle as text only.

## Nazario phishing corpus (curated CSV)
Source: https://zenodo.org/records/8339691 (same record). Licence of the record: CC BY 4.0.
File: Nazario.csv (7.8 MB). md5 verified: 4022d055bb7cf8602f30f768f652e91e
Rows: 1,565, all label 1 (phishing). Columns: sender, receiver, date, subject, body, urls, label (note: urls BEFORE label; always read columns by name).
Caveats: contains non-email rows (for example a MAILER-DAEMON "FOLDER INTERNAL DATA" placeholder labelled phishing); drop them in cleaning. Old (to 2017). Live links: text only.
Use: the only real phishing class. Small, so class weights are required, and the hospital-style set matters more.

## Not downloaded
Nigerian_Fraud.csv (Zenodo, 9.2 MB, optional). Ling-Spam skipped. Kaggle all-in-one sets skipped. Nazario_5, Nigerian_5, TREC and the other Zenodo files skipped (duplicates of sources we already have).

## Still to create
Hospital-style set (about 200 made-up emails). Written BEFORE the rules; kept out of rule tuning and training; used only for the demo and the final check.

## Known risk: learning the source instead of phishing
Nazario (old phishing, one source) vs Enron (2001 corporate mail) as the genuine class would let a model score well by telling eras apart. The Stage 1 shortcut check must test this. Genuine mail must come from several sources.

## Where things stand (2026-12-28)
Done: five required downloads, verified.
Next: README and .gitignore in the project, hospital-style generator, Stage 1 cleaning, de-duplication, frozen split, shortcut check.
Decisions pending: add GET /me, CSRF delivery, paging and error codes to the system design (see 05_FRONTEND.md section 3); project deadline; Zimbabwe Act comment in the proposal; SpamAssassin licence line.
