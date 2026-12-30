import type {
  AlertDetail,
  AuditEntry,
  ModelResult,
  Property,
  StaffRole,
  Status,
  ThreatType,
  UserAccount,
} from "@/lib/api/generated";
import { THREAT_LABEL } from "@/lib/format";
import { bandOf, severity } from "./severity";

/**
 * Everything here is made up. No real email text, names or addresses (all domains end in
 * .example). Never copy emails from Enron, Nazario, CEAS, SpamAssassin or Hugging Face here.
 */

export const MOCK_PASSWORD = "demo-password-123";

export const MOCK_ACCOUNTS: Array<{ username: string; dashboard_role: UserAccount["dashboard_role"] }> = [
  { username: "analyst1", dashboard_role: "analyst" },
  { username: "admin1", dashboard_role: "admin" },
  { username: "auditor1", dashboard_role: "auditor" },
];

// Placeholder weights from section 7 of the system design.
export const SEED_ROLES: StaffRole[] = [
  { id: 1, name: "General staff", confidentiality_weight: 0.2, integrity_weight: 0.1, availability_weight: 0.1 },
  { id: 2, name: "Billing", confidentiality_weight: 0.7, integrity_weight: 0.6, availability_weight: 0.2 },
  { id: 3, name: "Nurse", confidentiality_weight: 0.8, integrity_weight: 0.5, availability_weight: 0.2 },
  { id: 4, name: "Doctor", confidentiality_weight: 0.9, integrity_weight: 0.9, availability_weight: 0.3 },
  { id: 5, name: "IT administrator", confidentiality_weight: 1.0, integrity_weight: 1.0, availability_weight: 1.0 },
];

type ReceiverKey = "general" | "billing" | "nurse" | "doctor" | "it";

const RECEIVERS: Record<ReceiverKey, { name: string; roleId: number; description: string }> = {
  general: { name: "Farai Dube", roleId: 1, description: "general staff with little access to patient records" },
  billing: { name: "Rudo Sibanda", roleId: 2, description: "a billing clerk who handles payments and some patient records" },
  nurse: { name: "Chipo Mlambo", roleId: 3, description: "a nurse with access to patient records" },
  doctor: { name: "Dr T. Banda", roleId: 4, description: "a doctor with full access to patient records" },
  it: { name: "Kuda Phiri", roleId: 5, description: "an IT administrator whose systems the hospital depends on" },
};

type Template = {
  subject: string;
  sender: string;
  reply_to: string | null;
  body: string;
  links: string[];
  attachments: string[];
  rules: string[];
  words: string[];
};

const TEMPLATES: Record<ThreatType, Template[]> = {
  credential_harvesting: [
    {
      subject: "Action required: verify your staff mailbox",
      sender: "IT Helpdesk <helpdesk@hospital-support.example>",
      reply_to: null,
      body: "Dear colleague,\n\nYour mailbox storage is almost full and your password expires today. To keep your account active, verify your login within 24 hours.\n\nVerify now: http://staff-login.hospital-support.example/verify\n\nIT Service Desk",
      links: ["http://staff-login.hospital-support.example/verify"],
      attachments: [],
      rules: ["Asks for a password or login and contains a link", "Urgent or threatening wording"],
      words: ["verify", "password", "account", "login", "expires"],
    },
    {
      subject: "Your email account will be suspended",
      sender: "Mail Admin <no-reply@mailbox-notice.example>",
      reply_to: null,
      body: "Hello,\n\nWe detected unusual sign-in activity. Confirm your username and password at the link below or your account will be suspended.\n\nhttp://mailbox-notice.example/confirm\n\nAccount Security",
      links: ["http://mailbox-notice.example/confirm"],
      attachments: [],
      rules: ["Asks for a password or login and contains a link", "Link is shortened, or the domain imitates a known name"],
      words: ["suspended", "confirm", "password", "unusual", "account"],
    },
  ],
  impersonation: [
    {
      subject: "Urgent: change supplier bank details",
      sender: "Dr T. Banda <t.banda@hospital-mail.example>",
      reply_to: "t.banda.office@freemail.example",
      body: "Hello,\n\nPlease update the bank details for our pharmacy supplier before today's payment run. The new account details are attached. Do not call me, I am in theatre.\n\nDr T. Banda",
      links: [],
      attachments: ["new_bank_details.pdf"],
      rules: ["Sender address and reply-to address differ", "Sender's display name matches a known staff member but the address does not"],
      words: ["urgent", "payment", "bank", "details", "update"],
    },
    {
      subject: "Quick favour, are you at your desk?",
      sender: "Matron <matron.office@hospital-staff.example>",
      reply_to: "matron.private@freemail.example",
      body: "Hi,\n\nAre you at your desk? I need you to buy gift cards for a patient event and I will repay you today. Reply here, I cannot take calls.\n\nMatron",
      links: [],
      attachments: [],
      rules: ["Sender address and reply-to address differ"],
      words: ["gift", "cards", "desk", "repay", "favour"],
    },
  ],
  malicious_attachment: [
    {
      subject: "Scanned document from the copier",
      sender: "Scanner <scanner@office-docs.example>",
      reply_to: null,
      body: "Your scanned document is attached. Open the file to view it.",
      links: [],
      attachments: ["scan_0042.zip"],
      rules: ["Attachment type is risky, such as .exe, .zip or a macro document"],
      words: ["scanned", "attached", "open", "document", "file"],
    },
    {
      subject: "Invoice 88213 overdue",
      sender: "Accounts <accounts@supplier-billing.example>",
      reply_to: null,
      body: "Please find the overdue invoice attached. Enable macros to see the full statement.",
      links: [],
      attachments: ["Invoice_88213.xlsm"],
      rules: ["Attachment type is risky, such as .exe, .zip or a macro document"],
      words: ["invoice", "overdue", "macros", "statement", "attached"],
    },
  ],
  other_phishing: [
    {
      subject: "Your parcel could not be delivered",
      sender: "Courier <track@parcel-notice.example>",
      reply_to: null,
      body: "We could not deliver your parcel. Confirm your address and pay a small fee: http://parcel-notice.example/pay",
      links: ["http://parcel-notice.example/pay"],
      attachments: [],
      rules: [],
      words: ["parcel", "deliver", "fee", "confirm", "address"],
    },
  ],
  spam: [
    {
      subject: "Cheap watches, limited offer",
      sender: "Deals <deals@bargain-mail.example>",
      reply_to: null,
      body: "Buy now and save 80 percent. Click http://bargain-mail.example/offer",
      links: ["http://bargain-mail.example/offer"],
      attachments: [],
      rules: ["Urgent or threatening wording, or a blacklisted sender"],
      words: ["buy", "save", "offer", "limited", "click"],
    },
  ],
};

const PROPERTY_BY_THREAT: Record<ThreatType, Property> = {
  credential_harvesting: "confidentiality",
  impersonation: "integrity",
  malicious_attachment: "availability",
  other_phishing: "confidentiality",
  spam: "none",
};

function weightFor(role: StaffRole, property: Property): number {
  switch (property) {
    case "confidentiality":
      return role.confidentiality_weight;
    case "integrity":
      return role.integrity_weight;
    case "availability":
      return role.availability_weight;
    default:
      return 0.1; // spam: fixed low impact
  }
}

type Seed = {
  threat: ThreatType;
  receiver: ReceiverKey;
  likelihood: number;
  variant?: number;
  status?: Status;
};

// Rows 1 to 5 reproduce the worked examples of the design (1.8, 6.3, 8.1, 5.4, 9.0).
// Rows 1 to 3 are the same email sent to three different receivers.
const SEEDS: Seed[] = [
  { threat: "credential_harvesting", receiver: "general", likelihood: 0.9 },
  { threat: "credential_harvesting", receiver: "billing", likelihood: 0.9 },
  { threat: "credential_harvesting", receiver: "doctor", likelihood: 0.9 },
  { threat: "impersonation", receiver: "billing", likelihood: 0.9 },
  { threat: "malicious_attachment", receiver: "it", likelihood: 0.9 },
  { threat: "spam", receiver: "nurse", likelihood: 0.9 },
  { threat: "other_phishing", receiver: "nurse", likelihood: 0.75 },
  { threat: "impersonation", receiver: "doctor", likelihood: 0.8 },
  { threat: "credential_harvesting", receiver: "nurse", likelihood: 0.6 },
  { threat: "malicious_attachment", receiver: "billing", likelihood: 0.7 },
  { threat: "credential_harvesting", receiver: "doctor", likelihood: 0.85, variant: 1 },
  { threat: "impersonation", receiver: "general", likelihood: 0.65, variant: 1 },
  { threat: "malicious_attachment", receiver: "doctor", likelihood: 0.72, variant: 1 },
  { threat: "other_phishing", receiver: "it", likelihood: 0.55 },
  { threat: "spam", receiver: "general", likelihood: 0.95 },
  { threat: "credential_harvesting", receiver: "it", likelihood: 0.92, variant: 1 },
  { threat: "impersonation", receiver: "nurse", likelihood: 0.7 },
  { threat: "malicious_attachment", receiver: "general", likelihood: 0.8, variant: 1 },
  { threat: "other_phishing", receiver: "doctor", likelihood: 0.68 },
  { threat: "spam", receiver: "billing", likelihood: 0.85 },
  // Already decided, so the Released and Confirmed filters have something to show.
  { threat: "credential_harvesting", receiver: "billing", likelihood: 0.88, variant: 1, status: "confirmed" },
  { threat: "impersonation", receiver: "doctor", likelihood: 0.77, variant: 1, status: "confirmed" },
  { threat: "other_phishing", receiver: "general", likelihood: 0.52, status: "released" },
  { threat: "spam", receiver: "doctor", likelihood: 0.58, status: "released" },
  { threat: "malicious_attachment", receiver: "nurse", likelihood: 0.66, status: "confirmed" },
  { threat: "credential_harvesting", receiver: "general", likelihood: 0.5, variant: 1, status: "released" },
  { threat: "impersonation", receiver: "it", likelihood: 0.74, status: "held" },
  { threat: "other_phishing", receiver: "billing", likelihood: 0.81, status: "held" },
  { threat: "malicious_attachment", receiver: "it", likelihood: 0.63, variant: 1, status: "held" },
  { threat: "credential_harvesting", receiver: "nurse", likelihood: 0.71, variant: 1, status: "held" },
];

function explanation(
  sev: number,
  band: string,
  rules: string[],
  words: string[],
  threat: ThreatType,
  property: Property,
  receiverDescription: string,
): string {
  const ruleText = rules.length
    ? `Rules fired: ${rules.map((r) => r.charAt(0).toLowerCase() + r.slice(1)).join("; ")}.`
    : "No rule fired; only the model flagged it, so the type defaults to Other phishing, which uses the confidentiality weight.";
  const wordText = `Words such as ${words.slice(0, 3).join(", ")} raised the model's score.`;
  const riskText =
    threat === "spam"
      ? "Spam is given a fixed low impact."
      : `The main risk is to ${property}, because the receiver is ${receiverDescription}.`;
  return `Severity ${sev.toFixed(1)}, ${band}. ${ruleText} ${wordText} ${riskText}`;
}

const BASE_TIME = Date.UTC(2026, 11, 28, 8, 0, 0);

export function buildAlerts(roles: StaffRole[]): AlertDetail[] {
  return SEEDS.map((seed, index) => {
    const templates = TEMPLATES[seed.threat];
    const template = templates[(seed.variant ?? 0) % templates.length];
    const receiver = RECEIVERS[seed.receiver];
    const role = roles.find((r) => r.id === receiver.roleId) ?? roles[0];
    const property = PROPERTY_BY_THREAT[seed.threat];
    const impact = weightFor(role, property);
    const sev = severity(seed.likelihood, impact);
    const band = bandOf(sev);
    const status = seed.status ?? "held";
    const receivedAt = new Date(BASE_TIME - index * 47 * 60_000).toISOString();
    const weights = [0.42, 0.31, 0.22, 0.14, 0.09];
    return {
      id: index + 1,
      received_at: receivedAt,
      receiver_name: receiver.name,
      receiver_role: role.name,
      sender: template.sender,
      subject: template.subject,
      threat_type: seed.threat,
      likelihood: seed.likelihood,
      severity: sev,
      band,
      status,
      reply_to: template.reply_to,
      body_text: template.body,
      links: template.links,
      attachment_names: template.attachments,
      property_at_risk: property,
      impact,
      rules_fired: template.rules,
      top_words: template.words.map((word, i) => ({ word, weight: weights[i] ?? 0.05 })),
      explanation_text: explanation(sev, band, template.rules, template.words, seed.threat, property, receiver.description),
      model_version: "v1",
      decision:
        status === "held"
          ? null
          : {
              decided_by: "analyst1",
              decided_at: new Date(new Date(receivedAt).getTime() + 25 * 60_000).toISOString(),
              note:
                status === "confirmed"
                  ? `Checked the sender domain and the link. Confirmed as ${THREAT_LABEL[seed.threat].toLowerCase()}.`
                  : "Checked with the receiver. This is expected mail, so it was released.",
            },
    } satisfies AlertDetail;
  });
}

export function buildUsers(): UserAccount[] {
  return [
    { id: 1, username: "analyst1", dashboard_role: "analyst", failed_attempts: 0, locked: false },
    { id: 2, username: "admin1", dashboard_role: "admin", failed_attempts: 0, locked: false },
    { id: 3, username: "auditor1", dashboard_role: "auditor", failed_attempts: 0, locked: false },
    { id: 4, username: "analyst2", dashboard_role: "analyst", failed_attempts: 3, locked: false },
    { id: 5, username: "locked.user", dashboard_role: "analyst", failed_attempts: 5, locked: true },
  ];
}

export function buildAudit(): AuditEntry[] {
  const rows: Array<[string, string, string, string, string]> = [
    ["admin1", "login", "session", "-", "Signed in"],
    ["analyst1", "login", "session", "-", "Signed in"],
    ["analyst1", "view_alert", "alert", "21", "Opened alert"],
    ["analyst1", "confirm", "alert", "21", "Confirmed as credential-harvesting"],
    ["analyst1", "view_alert", "alert", "23", "Opened alert"],
    ["analyst1", "release", "alert", "23", "Released after checking with the receiver"],
    ["analyst2", "login_failed", "session", "-", "Wrong password (attempt 3)"],
    ["locked.user", "account_locked", "user", "5", "Locked after 5 failed attempts"],
    ["admin1", "update_roles", "roles", "-", "Role-access table viewed"],
    ["auditor1", "login", "session", "-", "Signed in"],
    ["auditor1", "audit_verify", "audit_log", "-", "Chain intact"],
    ["admin1", "create_user", "user", "4", "Created analyst2"],
  ];
  return rows.map(([username, action, target_type, target_id, details], i) => ({
    id: i + 1,
    timestamp: new Date(BASE_TIME - (rows.length - i) * 31 * 60_000).toISOString(),
    username,
    action,
    target_type,
    target_id,
    details,
  }));
}

/** No measured results exist yet. Every value is null and the screen says "to be measured". */
export const MODEL_RESULTS: ModelResult[] = [
  { version: "v1", trained_at: null, f1_clean: null, false_positive_rate: null, accuracy_seen_types: null, accuracy_unseen_types: null },
  { version: "v2", trained_at: null, f1_clean: null, false_positive_rate: null, accuracy_seen_types: null, accuracy_unseen_types: null },
  { version: "v3", trained_at: null, f1_clean: null, false_positive_rate: null, accuracy_seen_types: null, accuracy_unseen_types: null },
];
