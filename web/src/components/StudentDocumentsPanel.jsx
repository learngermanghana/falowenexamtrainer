import React, { useEffect, useState } from "react";
import { getBackendUrl } from "../services/backendUrl";
import { getActionCodeSettings, reload, sendEmailVerification } from "../firebase";
import { linkedinCertificationUrl, linkedinShareUrl } from "../lib/linkedinCredentials";

const LEVELS = ["A1", "A2", "B1"];
const secondaryButton = { border: "1px solid #cbd5e1", borderRadius: 9, background: "#fff", color: "#334155", padding: "10px 14px", fontWeight: 650, cursor: "pointer" };
const linkedInButton = { ...secondaryButton, borderColor: "#0a66c2", color: "#0a66c2", textDecoration: "none", textAlign: "center", display: "block" };

const REGISTRATION_DOCUMENTS = {
  enrollment: "Enrollment letter",
  agreement: "Payment agreement",
  receipt: "Latest issued payment receipt",
  residence: "Issued residence-permit support letter",
};

function documentTrialRestriction(profile = {}) {
  const status = String(profile.trialStatus || "").trim().toLowerCase();
  const accountStatus = String(profile.status || "").trim().toLowerCase();
  const trial = ["active", "expired", "used", "ended"].includes(status)
    || ["trial", "trial_active", "trial_expired"].includes(accountStatus)
    || Boolean(profile.trialStartedAt || profile.trialUsedAt || profile.trialEndsAt);
  const paid = Number(profile.paid ?? profile.paidAmount ?? 0) > 0
    || ["paid", "partial", "partially paid", "partially_paid", "part paid", "part-paid"].includes(String(profile.paymentStatus || "").trim().toLowerCase());
  if (!trial || paid) return "";
  const rawEnd = profile.trialEndsAt;
  const end = rawEnd?.toMillis?.() ?? new Date(rawEnd || "").getTime();
  const expired = ["expired", "used", "ended"].includes(status) || accountStatus === "trial_expired"
    || (Number.isFinite(end) && end <= Date.now());
  return expired
    ? "Your free trial has ended. Official school documents are unavailable until you enroll and your tuition payment is confirmed."
    : "You are on a free trial. Official school documents cannot be downloaded until you enroll and your tuition payment is confirmed.";
}

export default function StudentDocumentsPanel({ user, studentProfile }) {
  const initialLevel = LEVELS.includes(String(studentProfile?.level || "").toUpperCase())
    ? String(studentProfile.level).toUpperCase() : "A1";
  const trialReason = documentTrialRestriction(studentProfile || {});
  const [level, setLevel] = useState(initialLevel);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState(Boolean(user?.emailVerified));
  const [verificationBusy, setVerificationBusy] = useState("");
  const [verificationNotice, setVerificationNotice] = useState("");
  const [credentialState, setCredentialState] = useState(null);
  const [consent, setConsent] = useState(false);
  const [showConsent, setShowConsent] = useState(false);
  const [eligibleKey, setEligibleKey] = useState("");
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [lookup, setLookup] = useState(null);
  const [retryLookup, setRetryLookup] = useState(0);
  const courseId = "german-" + level.toLowerCase();
  const identityKey = user?.uid ? user.uid + ":" + courseId : "";
  const canDownload = Boolean(user && verifiedEmail && !trialReason);
  const lookupStatus = lookup?.key === identityKey ? lookup.status : "loading";
  const certificateRecord = credentialState?.uid === user?.uid && credentialState?.courseId === courseId ? credentialState.record : null;
  const publicCredentialUrl = certificateRecord?.verified === true ? certificateRecord.publicUrl : "";
  const credentialUrl = publicCredentialUrl ? linkedinCertificationUrl({ level, courseTitle: certificateRecord.courseTitle, credentialUrl: publicCredentialUrl, credentialId: certificateRecord.id }) : "";
  const shareUrl = publicCredentialUrl ? linkedinShareUrl(publicCredentialUrl) : "";

  // One automatic lookup per selected course; no polling and no technical check button.
  useEffect(() => {
    let cancelled = false;
    if (!user?.uid || typeof user.getIdToken !== "function") return undefined;
    const controller = new AbortController();
    setLookup({ key: identityKey, status: "loading" });
    (async () => {
      try {
        const token = await user.getIdToken();
        const response = await fetch(getBackendUrl() + "/students/me/credentials/" + encodeURIComponent(courseId), {
          headers: { Authorization: "Bearer " + token }, signal: controller.signal,
        });
        if (!response.ok) throw new Error("Could not load sharing status.");
        const data = await response.json();
        if (!cancelled) {
          setCredentialState({ uid: user.uid, courseId, record: data.credential || null });
          setLookup({ key: identityKey, status: "ready" });
        }
      } catch {
        if (!cancelled) setLookup({ key: identityKey, status: "error" });
      }
    })();
    return () => { cancelled = true; controller.abort(); };
  }, [user, courseId, identityKey, retryLookup]);

  async function manageCredential(action) {
    if (busy || !user || verificationBusy || (action === "publish" && (!consent || !showConsent || !canDownload || eligibleKey !== identityKey)) || (action === "revoke" && !certificateRecord?.id)) return;
    setBusy(action); setError(""); setNotice("");
    try {
      const token = await user.getIdToken(true);
      const path = action === "publish" ? "/students/me/documents/certificate" :
        "/students/me/credentials/" + encodeURIComponent(certificateRecord.id) + "/revoke";
      const response = await fetch(getBackendUrl() + path, {
        method: "POST",
        headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
        ...(action === "publish" ? { body: JSON.stringify({ level, publishCredential: true }) } : {}),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Credential request failed.");
      setCredentialState({ uid: user.uid, courseId, record: action === "revoke" ? null : data.credential });
      setLookup({ key: identityKey, status: "ready" });
      setConsent(false); setShowConsent(false);
      if (action === "revoke") setEligibleKey("");
      setNotice(action === "revoke" ? "Public sharing withdrawn." : "Your certificate is ready to add to LinkedIn.");
    } catch (err) { setError(err.message || "Credential request failed."); }
    finally { setBusy(""); }
  }

  useEffect(() => {
    setVerifiedEmail(Boolean(user?.emailVerified));
    setVerificationNotice("");
  }, [user?.uid, user?.emailVerified]);

  useEffect(() => { setEligibleKey(""); setShowConsent(false); setConsent(false); }, [user?.uid]);

  async function resendVerificationEmail() {
    if (!user?.email || verificationBusy || verifiedEmail) return;
    setVerificationBusy("send");
    setError("");
    setVerificationNotice("");
    try {
      await sendEmailVerification(user, getActionCodeSettings());
      setVerificationNotice(`Verification email sent to ${user.email}. Check your inbox or spam folder, then return here.`);
    } catch (err) {
      setError(err?.code === "auth/too-many-requests"
        ? "Too many verification emails have been requested. Please try again later."
        : "We could not send a verification email. Please try again or contact Falowen.");
    } finally {
      setVerificationBusy("");
    }
  }

  async function refreshEmailVerification() {
    if (!user || verificationBusy) return;
    setVerificationBusy("refresh");
    setError("");
    setVerificationNotice("");
    try {
      // Firebase updates emailVerified on reload; a forced ID token refresh
      // makes the server's email_verified claim reflect the new verification.
      await reload(user);
      await user.getIdToken(true);
      const isVerified = user.emailVerified === true;
      setVerifiedEmail(isVerified);
      setVerificationNotice(isVerified
        ? "Email verified. You can now request your school documents."
        : "Your email is not verified yet. Open the verification link, then check again.");
    } catch (_err) {
      setError("Could not refresh verification. Check your connection and try again.");
    } finally {
      setVerificationBusy("");
    }
  }

  async function download(kind) {
    if (busy || !user || verificationBusy) return;
    if (trialReason) { setError(trialReason); return; }
    if (!verifiedEmail) {
      setError("Verify your account email first using the controls above.");
      return;
    }
    setBusy(kind);
    setError("");
    setNotice("");
    try {
      const registrationLabel = REGISTRATION_DOCUMENTS[kind];
      const token = await user.getIdToken(true);
      const response = await fetch(`${getBackendUrl()}/students/me/documents/${kind}`, {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(registrationLabel ? {} : { level }), // Never send a student code or email.
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "Falowen could not prepare the document.");
      }
      const pdf = await response.blob();
      if (!pdf.size || !pdf.type.includes("pdf")) {
        throw new Error("Falowen returned an invalid document.");
      }
      const disposition = response.headers.get("Content-Disposition") || "";
      const fallbackName = registrationLabel ? `Falowen_${kind}.pdf` : `Falowen_${kind}_${level}.pdf`;
      const suggestedName = disposition.match(/filename="([^"]+)"/i)?.[1] || fallbackName;
      const filename = suggestedName.replace(/[^a-z0-9._-]/gi, "_");
      const url = URL.createObjectURL(pdf);
      try {
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = filename;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        if (kind === "certificate") setEligibleKey(identityKey);
        setNotice(registrationLabel ? `${registrationLabel} is ready to download.` : `Your ${level} ${kind === "certificate" ? "certificate" : "score transcript"} has been prepared for download.`);
      } finally {
        window.setTimeout(() => URL.revokeObjectURL(url), 2000);
      }
    } catch (err) {
      setError(err instanceof TypeError ? "Could not connect to the document service. Check your internet connection and try again." : (err.message || "Document download failed. Please try again."));
    } finally {
      setBusy("");
    }
  }

  return (
    <section aria-labelledby="student-documents-heading" style={{
      background: "#fff", border: "1px solid #e2e8f0",
      borderRadius: 14, padding: 20, display: "grid", gap: 16,
    }}>
      <div>
        <h2 id="student-documents-heading" style={{ margin: "0 0 6px", fontSize: 20 }}>My school documents</h2>
        <p style={{ margin: 0, color: "#475569", fontSize: 14, lineHeight: 1.5 }}>
          Request your own official Falowen document and download it immediately.

        </p>
      </div>

      {trialReason && <div role="alert" style={{ border: "1px solid #fbd38d", background: "#fffbeb", padding: 14, borderRadius: 10 }}><strong>Document downloads locked</strong><p>{trialReason}</p><a href="/campus/account?tab=billing">Open Billing / Pay tuition</a></div>}
      {!trialReason && !verifiedEmail && user ? (
        <div style={{ border: "1px solid #fbd38d", background: "#fffbeb", borderRadius: 12, padding: 16, display: "grid", gap: 10 }}>
          <strong>Verify your account email</strong>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>
            To protect your academic records, verify {user.email || "your email address"} before downloading documents.
            We send a verification link by email; no SMS is required.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            <button type="button" onClick={resendVerificationEmail} disabled={Boolean(verificationBusy) || Boolean(busy)} style={secondaryButton}>
              {verificationBusy === "send" ? "Sending…" : "Send verification email"}
            </button>
            <button type="button" onClick={refreshEmailVerification} disabled={Boolean(verificationBusy) || Boolean(busy)} style={secondaryButton}>
              {verificationBusy === "refresh" ? "Checking…" : "I've verified my email — check again"}
            </button>
          </div>
        </div>
      ) : null}
      {verifiedEmail && !trialReason ? <p style={{ margin: 0, color: "#166534", fontSize: 13 }}>Email verified — school documents are available subject to eligibility.</p> : null}
      {verificationNotice ? <p role="status" style={{ margin: 0, color: "#334155", fontSize: 13 }}>{verificationNotice}</p> : null}

      {error && <p role="alert" style={{ color: "#991b1b", margin: 0 }}>{error}</p>}
      <label style={{ display: "grid", gap: 6, maxWidth: 280, fontSize: 14, fontWeight: 650 }}>
        German course level
        <select aria-label="German course level" value={level} disabled={Boolean(busy)}
          onChange={(event) => { setLevel(event.target.value); setConsent(false); setShowConsent(false); setError(""); setNotice(""); }}
          style={{ border: "1px solid #cbd5e1", background: "#fff", borderRadius: 9, padding: 10, fontSize: 14 }}>
          {LEVELS.map((item) => <option key={item} value={item}>{item} German</option>)}
        </select>
      </label>

      <article style={{ border: "1px solid #dbe4ef", borderRadius: 12, padding: 16, display: "grid", gap: 10 }}>
        <strong>Certificate of completion</strong>
        <p style={{ margin: 0, color: "#64748b", fontSize: 13, lineHeight: 1.5 }}>
          Available after all required marked tasks and the official final assessment have passed verification.
        </p>
        <button type="button" disabled={Boolean(busy) || Boolean(verificationBusy) || !canDownload} onClick={() => download("certificate")}
          style={{ ...secondaryButton, borderColor: "#3158e7", background: "#3158e7", color: "#fff" }}>
          {busy === "certificate" ? "Checking eligibility…" : "Download certificate"}
        </button>
        {credentialUrl && lookupStatus === "ready" ? (
          <>
            {canDownload && <a href={credentialUrl} target="_blank" rel="noopener noreferrer" style={linkedInButton}>Add to LinkedIn</a>}
            <details style={{ fontSize: 13, color: "#475569" }}>
              <summary style={{ cursor: "pointer", fontWeight: 600 }}>Sharing settings</summary>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 10, paddingTop: 12 }}>
                <a href={publicCredentialUrl} target="_blank" rel="noopener noreferrer">View verification page</a>
                {shareUrl && canDownload && <a href={shareUrl} target="_blank" rel="noopener noreferrer">Share on LinkedIn</a>}
                <button type="button" style={secondaryButton} disabled={Boolean(busy)} onClick={() => manageCredential("revoke")}>Withdraw public sharing</button>
              </div>
            </details>
          </>
        ) : canDownload && eligibleKey === identityKey && lookupStatus !== "loading" ? (
          showConsent ? (
            <div style={{ background: "#f8fafc", borderRadius: 9, padding: 12, display: "grid", gap: 10 }}>
              <label style={{ fontSize: 13, lineHeight: 1.5 }}>
                <input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} /> I agree to make my course title, credential ID, verification date and certificate holder name (if supplied by the issuer) public to anyone with the link. I can withdraw sharing later.
              </label>
              <button type="button" style={linkedInButton} disabled={Boolean(busy) || !consent} onClick={() => manageCredential("publish")}>{busy === "publish" ? "Verifying…" : "Verify & publish certificate link"}</button>
              <button type="button" style={secondaryButton} disabled={Boolean(busy)} onClick={() => { setShowConsent(false); setConsent(false); }}>Cancel</button>
            </div>
          ) : <button type="button" style={linkedInButton} disabled={Boolean(busy)} onClick={() => setShowConsent(true)}>Add to LinkedIn</button>
        ) : canDownload ? (
          <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>Download your certificate to add it to LinkedIn.</p>
        ) : null}
        {lookupStatus === "error" && <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>Sharing status unavailable. <button type="button" style={{ ...secondaryButton, padding: "4px 8px" }} disabled={Boolean(busy)} onClick={() => setRetryLookup(n => n + 1)}>Retry</button></p>}
      </article>

      <article style={{ border: "1px solid #dbe4ef", borderRadius: 12, padding: 16, display: "grid", gap: 10 }}>
        <strong>Score transcript</strong>
        <button type="button" disabled={Boolean(busy) || Boolean(verificationBusy) || !canDownload} onClick={() => download("transcript")} style={secondaryButton}>
          {busy === "transcript" ? "Preparing transcript…" : "Download transcript PDF"}
        </button>
      </article>

      <section aria-label="Enrollment and payment documents" style={{ border: "1px solid #dbe4ef", borderRadius: 12, padding: 16, display: "grid", gap: 10 }}>
        <button type="button" aria-expanded={registrationOpen} aria-controls="registration-document-actions" onClick={() => setRegistrationOpen(open => !open)} style={{ ...secondaryButton, border: 0, padding: 0, textAlign: "left", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          Enrollment and payment documents <span aria-hidden="true">{registrationOpen ? "⌃" : "⌄"}</span>
        </button>
        {registrationOpen && <div id="registration-document-actions" style={{ display: "grid", gap: 8 }}>
          <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>For online payment receipts, open <a href="/campus/account?tab=billing">Billing history</a>.</p>
          {Object.entries(REGISTRATION_DOCUMENTS).map(([kind, label]) => (
            <button type="button" key={kind} disabled={Boolean(busy) || Boolean(verificationBusy) || !canDownload} onClick={() => download(kind)} style={secondaryButton}>
              {busy === kind ? "Preparing PDF…" : `Download ${label.toLowerCase()} PDF`}
            </button>
          ))}
        </div>}
      </section>
      <p style={{ margin: 0, color: "#64748b", fontSize: 12, lineHeight: 1.5 }}>Academic downloads currently cover German A1–B1. Contact your tutor for missing scores or other course documents.</p>
      {notice ? <p role="status" style={{ color: "#166534", margin: 0 }}>{notice}</p> : null}
    </section>
  );
}
