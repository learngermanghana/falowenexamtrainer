import { linkedinCertificationUrl, linkedinShareUrl } from "../linkedinCredentials";

describe("LinkedIn credential links", () => {
  test("prepares a verified certificate profile URL", () => {
    const link = linkedinCertificationUrl({ level: "B1", credentialId: "CERT-123", issuedAt: "2026-12-07", credentialUrl: "https://falowen.app/verify/CERT-123" });
    const url = new URL(link);
    expect(url.origin).toBe("https://www.linkedin.com");
    expect(url.searchParams.get("name")).toBe("German Language – B1");
    expect(url.searchParams.get("certId")).toBe("CERT-123");
    expect(url.searchParams.get("issueYear")).toBe("2026");
    expect(url.searchParams.get("certUrl")).toBe("https://falowen.app/verify/CERT-123");
  });
  test("rejects unsupported levels and unsafe share URLs", () => {
    expect(linkedinCertificationUrl({ level: "unknown" })).toBe("");
    expect(new URL(linkedinCertificationUrl({ level: "C1" })).searchParams.get("name")).toBe("German Language – C1");
    expect(new URL(linkedinCertificationUrl({ courseTitle: "Kiswahili B2" })).searchParams.get("name")).toBe("Kiswahili B2");
    expect(new URL(linkedinCertificationUrl({ courseTitle: "Deutsch für IT-Berufe" })).searchParams.get("name")).toBe("Deutsch für IT-Berufe");
    expect(linkedinShareUrl("https://example.org/credential")).toBe("");
    expect(linkedinShareUrl("javascript:alert(1)")).toBe("");
    expect(linkedinShareUrl("https://falowen.app.evil.org/verify/1")).toBe("");
  });
});
