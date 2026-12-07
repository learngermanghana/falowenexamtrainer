// LinkedIn profile links are user-initiated. Do not publish a certificate or
// send student information to LinkedIn without the student's action.
export const LINKEDIN_ISSUER = "Learn Language Education Academy";

export function linkedinCertificationUrl({ level, credentialUrl, credentialId, issuedAt } = {}) {
  const normalizedLevel = String(level || "").trim().toUpperCase();
  if (!["A1", "A2", "B1"].includes(normalizedLevel)) return "";
  const params = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: `German Language – ${normalizedLevel}`,
    organizationName: LINKEDIN_ISSUER,
  });
  if (credentialId) params.set("certId", String(credentialId));
  if (credentialUrl) {
    try {
      const verified = new URL(credentialUrl);
      if (verified.protocol === "https:" && /(^|\\.)falowen\\.app$/.test(verified.hostname)) {
        params.set("certUrl", verified.toString());
      }
    } catch { /* no public credential URL yet */ }
  }
  if (issuedAt) {
    const date = new Date(issuedAt);
    if (!Number.isNaN(date.getTime())) {
      params.set("issueYear", String(date.getUTCFullYear()));
      params.set("issueMonth", String(date.getUTCMonth() + 1));
    }
  }
  return `https://www.linkedin.com/profile/add?${params}`;
}

export function linkedinShareUrl(publicCredentialUrl) {
  try {
    const url = new URL(publicCredentialUrl);
    if (url.protocol !== "https:" || !/(^|\\.)falowen\\.app$/.test(url.hostname)) return "";
    return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url.toString())}`;
  } catch {
    return "";
  }
}
