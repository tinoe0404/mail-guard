# Chapter 1 proposal: Hybrid email threat detection for healthcare

Felly · 12 December 2026

## 1.1 Introduction and Background

Hospitals keep large amounts of private patient information in electronic form, which makes them a target for attackers. Spam and phishing emails are a common way in. In Africa, healthcare organisations faced an average of 3,575 cyberattacks a week in 2025, up 38% on the year before (Check Point, 2025). Across all industries, Verizon's 2025 breach report found that stolen passwords started 22% of breaches and phishing 16% (Verizon, 2025). In healthcare it logged 1,710 incidents, 1,542 of them with confirmed data disclosure. A phishing email pretends to come from a trusted sender so that the reader gives away a password or clicks a harmful link. One successful phishing email can give an attacker a doctor's or nurse's login and access to the electronic health record (EHR) system. The US HIPAA Security Rule requires healthcare organisations to keep patient data private and to keep records of who accessed it (45 CFR §164.312(b)), and Zimbabwe's Cyber and Data Protection Act (2021) sets similar duties for organisations that hold personal data (Government of Zimbabwe, 2022).

Traditional filters work by matching known keywords, sender addresses and blacklists, so attacks that reword their text or use a brand-new web address get through. Filters that use machine learning (software that learns from examples) cope better with new attacks, but studies show that small changes to the wording can make their accuracy drop sharply. In one 2026 study, a detector built on TF-IDF and logistic regression fell from above 98% accuracy to 64% on reworded phishing emails (Ahmed and Pourmoafi, 2026). This project proposes a system for hospitals that combines fixed rules with machine learning, tests itself against such changes, and ranks each threat by how much harm it could do to patient data.

Earlier work shows that training a detector on deliberately altered emails makes it harder to fool (Sajad, 2026), and recent research combines several detectors and explains their decisions (Xue et al., 2026). In the sources we reviewed, we found no system that scores each incoming email by how much patient data the receiving person can reach. This project aims to fill that gap.

## 1.2 Problem Statement

Hospital email filters that match known keywords or senders miss phishing and spam that look new, and machine-learning filters can be fooled by small changes to the wording. Flagged emails are usually shown as one unranked list, so hospital IT staff cannot tell which ones put patient data at the greatest risk. Many tools also give no reason why an email was flagged and keep poor records of what staff did. A system is needed that catches both known and new threats, resists attempts to fool it, ranks each threat by the harm it could do to patient data, and explains and records its decisions.

## 1.3 Research Topic and Questions

**Research topic.** An email threat detection system for hospitals that combines rules with machine learning and ranks each threat by how much harm it could do to patient data, based on who received it.

**Main research question.** Does a severity score that uses the receiver’s role rank hospital email threats closer to the judgment of security reviewers than a score based only on how likely an email is to be malicious, while the filter still wrongly flags fewer than 1% of genuine emails?

**Sub-questions.**

1. Does the system catch more threats than SpamAssassin (a widely used free spam filter) and a rules-only filter, while wrongly flagging fewer than 1% of genuine emails?
2. Does retraining on deliberately altered phishing emails help the system catch altered emails of a kind it has not seen before, and does it do better than a simple text-cleaning defence, such as replacing look-alike characters? One 2026 study found accuracy falling from above 98% to 64% on altered emails (Ahmed and Pourmoafi, 2026).
3. Does a severity score based on the receiver's role match the ratings of security reviewers better than three simpler scores: the detector’s likelihood alone, likelihood combined with a yes/no flag for access to patient data, and the receiver's role alone? The reviewers rate each email without seeing any system score.

## 1.4 Aim

To build a system that detects phishing and spam emails in a hospital and ranks each threat by its risk to patient data, protecting confidentiality, integrity and availability.

## 1.5 Objectives

1. Build a detector that flags spam and phishing emails and wrongly flags fewer than 1% of genuine emails. *(Confidentiality, availability)*
2. Build a red-team test that alters phishing emails to fool the detector, then retrain it and show it catches more of them. *(Integrity)*
3. Give each flagged email a risk score from 0 to 10 based on the receiver’s role, with a reason in plain English. *(Confidentiality, integrity, availability)*
4. Build a secure dashboard with login, role-based access, a tamper-evident audit log and quarantine, that ranks threats by score. *(Confidentiality, integrity, availability)*

**How the objectives cover the CIA triad.**

| Objective | Confidentiality | Integrity | Availability |
| --- | --- | --- | --- |
| 1. Detect | Catches password-stealing emails |  | Wrongly flags fewer than 1% of genuine emails |
| 2. Harden |  | Keeps the detector’s decisions reliable against altered emails |  |
| 3. Risk score | Weighs how much patient data the receiver can read | Weighs how much the receiver can change | Weighs how much hospital systems depend on the receiver |
| 4. Dashboard | Login and role-based permissions | Tamper-evident audit log (any change is detected) | Quarantine instead of deletion, with fast release |

## 1.6 Innovation

Most email filters answer one question: is this email spam or phishing? This project adds a second question: how much harm could this email do to patient data, given who received it?

**Main innovation: recipient-aware severity scoring.** Each flagged email gets a score from 0 to 10 based on the type of threat, how risky its links and sender are, and the receiver's role and access to patient records. The same phishing email scores higher when it reaches a billing clerk who can open patient records than when it reaches a staff member with no such access. Alerts are then ranked so that IT staff deal with the most dangerous ones first. This is a risk assessment: it combines how likely the email is to be malicious (likelihood) with how much harm it could do to the confidentiality, integrity or availability of patient information, given the receiver’s role (impact). This is the standard way security risk is judged.

**Why it matters.** Hospital IT teams receive many alerts and have little time. An unranked list treats every flagged email as equally important. But a stolen password from a staff member who can open patient records can expose patient data, while one from a staff member without access usually cannot. Ranking by patient-data risk puts effort where the harm would be greatest, and it supports what HIPAA and Zimbabwe's data protection law aim to protect.

**Supporting features.** A red-team module attacks the detector with altered phishing emails and retrains it. This matters because in one 2026 study, detectors fell from above 98% to about 64% accuracy on altered emails (Ahmed and Pourmoafi, 2026). The module's strength is then measured on kinds of alteration it was not trained on, and compared with a simple text-cleaning defence. Every alert comes with a reason in plain English, flagged emails are kept in quarantine and never deleted automatically, and every staff action is recorded.

**What is not new.** Combining rules with machine learning, training a detector on altered emails, and explaining detections have all been published before. The contribution here is to apply them together in healthcare, with a score based on how much patient data the receiver can reach. In the sources we reviewed, we found no existing system that scores incoming email this way.

## 1.7 System Overview

The flowchart below shows how an email moves through the system from arrival to analyst review.

*Diagram: Every email is scored, explained and quarantined before an analyst decides (end-to-end system flow · 1 decision, 1 offline hardening path)*

Email arrives · hospital mailbox\
Parse email · headers and links\
Rule layer\
ML classifier\
Hybrid combiner · rules + ML decide\
Threat?\
Deliver to inbox · legitimate email\
Classify threat · assign threat type\
Severity score · uses recipient role\
Explain alert · SHAP + rules fired\
Quarantine · never auto-deleted\
Admin dashboard · ranked by severity\
Analyst review · release or confirm\
Audit log · actions recorded\
Red-team module · perturbs phishing\
Retrain detector · on evading variants\
no\
yes\
offline, before each release\
hardened model, next release\
= main innovation

Genuine email goes straight to the inbox. A flagged email is given a threat type, scored, explained and quarantined for an analyst to review, and every action is written to the audit log. Separately, before each release, the red-team module attacks the detector offline and produces a hardened version.

## 1.8 Threat Model and Security Controls

**What we protect.** Patient information in the hospital’s record system, and the staff logins that give access to it. The goals follow the CIA triad. Confidentiality: only the right people can see patient information. Integrity: information and decisions cannot be changed without permission and a record. Availability: genuine emails and systems keep working, so patient care is not delayed.

**Who we defend against.** An outside attacker who can send emails to hospital staff and can try small changes to the wording to get past the filter. We assume this attacker cannot see the rules, the model or its training data. Attacks by staff inside the hospital, and attacks on the email server itself, are outside this project.

**How the system reduces the risk.**

| Threat | Control in this system |
| --- | --- |
| A phishing email tricks a staff member into giving away a password | Detection with rules and machine learning, and quarantine of flagged emails |
| The attacker rewords emails to get past the filter | Red-team module that retrains the detector on altered emails |
| The riskiest alert is missed among many alerts | Risk score that ranks alerts by harm to patient data |
| A genuine email, such as a lab result, is wrongly blocked | Quarantine only, never delete; an analyst can release it; target of under 1% wrongly flagged |
| Someone misuses the dashboard or changes decisions without a trace | Login, role-based permissions, a tamper-evident audit log of every action (each record is linked to the one before it, so any change shows), and a security test of the dashboard |

**Requirements these controls support.** They help an organisation meet these requirements, but they do not make a hospital compliant on their own.

| Control | Requirement it supports |
| --- | --- |
| Audit log of every action | HIPAA Security Rule, audit controls (§164.312(b)) and integrity (§164.312(c)(1)) |
| Role-based permissions | HIPAA Security Rule, access control (§164.312(a)(1)) |
| User login | HIPAA Security Rule, person or entity authentication (§164.312(d)) |
| Quarantine and analyst review | Incident handling: detection, analysis and containment (NIST SP 800-61 Rev. 3) |
| Score that combines likelihood and impact | Risk assessment (NIST SP 800-30 Rev. 1, ISO/IEC 27005) |

## 1.9 Scope

| Included | Excluded |
| --- | --- |
| Detection of spam and phishing emails, including emails that try to steal passwords | Threats that do not come by email, such as network attacks or malware on computers |
| Detection using rules and machine learning, with a red-team module that retrains the model | Automatic blocking or deleting of emails (the system only quarantines and alerts) |
| Severity score (0 to 10) based on the receiver's access to patient data, with plain-English explanations | Very large AI models that need special, costly hardware to train |
| Admin dashboard, quarantine, user accounts with different permissions, an audit log (a record of every action), and a security test of the dashboard | Use by many organisations on the cloud (this project serves one organisation on its own network) |
| Training and testing on public and made-up (synthetic) emails, with no real patient data | Defence against attacks written specifically to break this system, attacks by staff inside the hospital, and attacks on the email server itself |

## 1.10 Methodology and Tools

The project follows an iterative (Agile) approach, meaning it is built and improved in small repeated steps. There are five stages: (1) read earlier research and gather requirements; (2) prepare data by collecting public email collections, removing duplicates, and writing made-up hospital-style emails before the rules are written, so the rules cannot be tuned to them; (3) build the rule-based filter and train the machine-learning model, then combine them and calibrate the likelihood so that a value of 0.9 means about nine in ten; (4) define the threat model, then build the red-team module, the risk score and the dashboard; (5) test using training, validation and test sets (80/20, with the validation set taken from the 80%), comparing the results with SpamAssassin and the rules-only filter; testing with altered emails of kinds not used in training and comparing retraining with a simple text-cleaning defence; comparing the severity score with ratings from security reviewers who cannot see the system’s scores, against three simpler scores (likelihood alone, likelihood with a yes/no patient-data flag, and role alone), with 95% confidence intervals; and testing the dashboard for common web security weaknesses (the OWASP Top 10).

**Tools:** Python, pandas, scikit-learn, SHAP (a tool that shows why the model made a decision), FastAPI, a web front end (Next.js with TypeScript), SQLite, OWASP ZAP (a free tool for testing web security) and Git. All are free and open source.

## 1.11 Significance and Key Variables

**Significance.** Hospital IT staff get alerts ranked by risk to patient data instead of an unranked list, with a reason for each. Clinical and administrative staff receive fewer harmful emails, which lowers the chance of stolen passwords. Compliance officers get a record of every action, and patients benefit indirectly because their records are better protected.

**Key variables.**

- Independent (inputs): email text, headers, links, sender details and the receiver's level of access to patient data.
- Dependent (outputs): the email label (genuine, spam or phishing) and the severity score (0 to 10).
- Performance measures: precision, recall, F1 score, false-positive rate (genuine emails wrongly flagged), accuracy on altered emails, and agreement between the severity score and reviewers’ ratings (Spearman correlation).

## 1.12 References

- Ahmed, T. and Pourmoafi, S. (2026) Adversarial robustness of phishing email detection: a comparative study of TF-IDF + logistic regression and fine-tuned DistilBERT. arXiv:2607.18429. [arxiv.org/abs/2607.18429](https://arxiv.org/abs/2607.18429)
- Check Point Research (2025) Healthcare cyberattack statistics for 2025, as reported by EA Business Times. [eabusinesstimes.com](https://www.eabusinesstimes.com/cyberattacks-on-healthcare-surge-17-to-2465-weekly-in-2025-check-point-reports/)
- Government of Zimbabwe (2022) Cyber and Data Protection Act \[Chapter 12:07\], No. 5 of 2021, gazetted 11 March 2022. [zimlii.org](https://zimlii.org/akn/zw/act/2021/5/eng@2022-03-11)
- ISO/IEC 27005 (2022) Information security, cybersecurity and privacy protection: guidance on managing information security risks.
- Nelson, A., Rekhi, S., Souppaya, M. and Scarfone, K. (2025) Incident response recommendations and considerations for cybersecurity risk management: a CSF 2.0 community profile. NIST SP 800-61 Rev. 3. [doi:10.6028/NIST.SP.800-61r3](https://doi.org/10.6028/NIST.SP.800-61r3)
- NIST (2012) Guide for conducting risk assessments. NIST SP 800-30 Rev. 1. [doi:10.6028/NIST.SP.800-30r1](https://doi.org/10.6028/NIST.SP.800-30r1)
- Sajad U P (2026) A robust and explainable transformer-based framework for phishing email detection. arXiv:2511.12085. [arxiv.org/abs/2511.12085](https://arxiv.org/abs/2511.12085)
- U.S. Department of Health and Human Services. 45 CFR §164.312 Technical safeguards (HIPAA Security Rule). [ecfr.gov](https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-C/part-164/subpart-C/section-164.312)
- Verizon (2025) 2025 Data Breach Investigations Report, including the healthcare snapshot. [verizon.com](https://www.verizon.com/business/resources/infographics/2025-dbir-healthcare-snapshot.pdf)
- Xue, Y., Spero, E., Woo, M.W., Gao, W. and Russello, G. (2026) MultiPhishGuard: an explainable and adaptive multi-agent LLM system for phishing email detection. arXiv:2505.23803. [arxiv.org/abs/2505.23803](https://arxiv.org/abs/2505.23803)
