import { describe, expect, it } from "vitest";
import { bandOf, severity } from "@/mocks/severity";

describe("severity (mock copy of the design formula)", () => {
  it("reproduces the five worked examples at likelihood 0.9", () => {
    expect(severity(0.9, 0.2)).toBe(1.8); // credential-harvesting, general staff
    expect(severity(0.9, 0.7)).toBe(6.3); // credential-harvesting, billing
    expect(severity(0.9, 0.9)).toBe(8.1); // credential-harvesting, doctor
    expect(severity(0.9, 0.6)).toBe(5.4); // impersonation, billing
    expect(severity(0.9, 1.0)).toBe(9.0); // malicious attachment, IT admin
  });

  it("rounds half up on exact decimals", () => {
    expect(severity(0.85, 0.7)).toBe(6.0); // 5.95 -> 6.0 (a float round could give 5.9)
    expect(severity(0.05, 0.1)).toBe(0.1); // 0.05 -> 0.1
  });

  it("uses the band thresholds 4 and 7", () => {
    expect(bandOf(3.9)).toBe("low");
    expect(bandOf(4.0)).toBe("medium");
    expect(bandOf(6.9)).toBe("medium");
    expect(bandOf(7.0)).toBe("high");
  });
});
