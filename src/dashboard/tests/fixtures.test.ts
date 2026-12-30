import { describe, expect, it } from "vitest";
import { buildAlerts, buildAudit, MODEL_RESULTS, SEED_ROLES } from "@/mocks/fixtures";

const alerts = buildAlerts(SEED_ROLES);

describe("mock fixtures", () => {
  it("start with the worked examples from the design", () => {
    expect(alerts.slice(0, 5).map((a) => a.severity)).toEqual([1.8, 6.3, 8.1, 5.4, 9.0]);
  });

  it("send the same email to three roles with three different scores", () => {
    const [a, b, c] = alerts;
    expect(a.subject).toBe(b.subject);
    expect(b.subject).toBe(c.subject);
    expect(new Set([a.severity, b.severity, c.severity]).size).toBe(3);
  });

  it("agree with their own band", () => {
    for (const a of alerts) {
      const expected = a.severity < 4 ? "low" : a.severity < 7 ? "medium" : "high";
      expect(a.band).toBe(expected);
    }
  });

  it("use only .example domains in any address or link", () => {
    for (const a of alerts) {
      const texts = [a.sender, a.reply_to ?? "", ...a.links];
      for (const t of texts) {
        for (const m of t.matchAll(/(?:@|\/\/)([a-z0-9.-]+)/gi)) {
          expect(m[1].endsWith(".example")).toBe(true);
        }
      }
    }
  });

  it("have audit rows and no invented model results", () => {
    expect(buildAudit().length).toBeGreaterThan(5);
    for (const m of MODEL_RESULTS) {
      expect(m.f1_clean).toBeNull();
      expect(m.false_positive_rate).toBeNull();
      expect(m.accuracy_seen_types).toBeNull();
      expect(m.accuracy_unseen_types).toBeNull();
    }
  });
});
