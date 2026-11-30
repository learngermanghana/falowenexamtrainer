import React, { useMemo, useState } from "react";

const AUTH_FIELDS = [
  "response_type", "client_id", "redirect_uri", "code_challenge",
  "code_challenge_method", "scope", "resource", "state",
];

const styles = {
  page: { minHeight: "100vh", background: "#f5f7fb", padding: "42px 18px", fontFamily: "inherit", color: "#15253b" },
  card: { maxWidth: 560, margin: "0 auto", background: "#fff", borderRadius: 18, padding: "32px 28px", boxShadow: "0 12px 42px rgba(17, 40, 75, .08)" },
  title: { margin: "0 0 12px", fontSize: 28, lineHeight: 1.2 },
  subtle: { lineHeight: 1.65, color: "#526277" },
  button: { display: "block", width: "100%", border: 0, borderRadius: 10, background: "#1765bc", color: "#fff", fontWeight: 700, padding: "15px 18px", cursor: "pointer", fontSize: 16 },
  link: { color: "#1765bc" },
};

export default function ChatGPTConnectPage({ user, studentProfile }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const params = useMemo(() => {
    const query = new URLSearchParams(window.location.search);
    return Object.fromEntries(AUTH_FIELDS.map((field) => [field, query.get(field) || ""]));
  }, []);
  const name = String(studentProfile?.name || studentProfile?.fullName || user?.displayName || user?.email || "Student");
  const hasRequest = AUTH_FIELDS.every((field) => Boolean(params[field]));
  const wantsPracticeWrite = params.scope.split(/\s+/).includes("falowen:practice:write");
  const wantsDraftWrite = params.scope.split(/\s+/).includes("falowen:drafts:write");
  const wantsAssignmentWrite = params.scope.split(/\s+/).includes("falowen:assignments:write");

  const requestedWrites = [
    wantsDraftWrite && "draft editing",
    wantsPracticeWrite && "practice saving",
    wantsAssignmentWrite && "confirmed A1 assignment submission",
  ].filter(Boolean);
  const consentLabel = requestedWrites.length
    ? "Allow reading and " + requestedWrites.join(", ")
    : "Allow read-only access";

  const authorize = async () => {
    setLoading(true);
    setError("");
    try {
      if (!user) throw new Error("Please sign in to Falowen first.");
      const idToken = await user.getIdToken(true);
      const response = await fetch("/api/chatgpt/approve", {
        method: "POST", headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ ...params, idToken }),
      });
      const result = await response.json();
      if (!response.ok || !result.redirectUrl) throw new Error(result.error || "Could not connect this account.");
      const redirect = new URL(result.redirectUrl);
      if (redirect.origin !== "https://chatgpt.com" || redirect.pathname !== "/connector_platform_oauth_redirect") {
        throw new Error("The connection returned an unexpected destination.");
      }
      window.location.assign(redirect.toString());
    } catch (e) {
      setError(e.message || "Please try again.");
      setLoading(false);
    }
  };

  return (
    <main style={styles.page}>
      <section style={styles.card} aria-labelledby="chatgpt-connect-title">
        <p style={{ margin: "0 0 10px", fontWeight: 700, color: "#1765bc", letterSpacing: ".06em" }}>FALOWEN</p>
        <h1 id="chatgpt-connect-title" style={styles.title}>Connect Falowen to ChatGPT</h1>
        <p style={styles.subtle}>
          Signed in as <strong>{name}</strong>. Connect your Falowen student account to get personalised
          help with your German lessons in ChatGPT.
        </p>
        <div style={{ padding: "12px 18px", background: "#f4f8fc", borderRadius: 12 }}>
          <strong>ChatGPT can read:</strong>
          <ul style={{ lineHeight: 1.85, marginBottom: 0 }}>
            <li>Your course level, actual lesson topics, and available learner-facing Course Book passages and exercises</li>
            <li>Your saved untimed B2, C1 or C2 Schreiben drafts for supported Course Book activities, when available</li>
            <li>Your assignment list and links to Campus</li>
            <li>Your recorded marks and teacher feedback</li>
            <li>Your assigned class timetable, session topics and saved Zoom join link (when available)</li>
          </ul>
        </div>
        <p style={styles.subtle}>
          ChatGPT can guide you through reading, listening, speaking, writing and grammar practice one question
          at a time using available course material. English explanations are optional. Practice answers
          and feedback in ChatGPT are not saved as official Falowen marks or completion records.
          Without a separate assignment-write permission, ChatGPT cannot submit assignments. It cannot
          change grades, access payment records, or start timed exams. Official Exams Room attempts and
          all A2/B1 tutor submissions stay in Falowen Campus.
        </p>
        {wantsPracticeWrite && (
          <div style={{ padding: "12px 18px", background: "#fff5e8", border: "1px solid #f3d7a8", borderRadius: 12, marginTop: 16 }}>
            <strong>Additional permission requested: Save personal practice notes and vocabulary review</strong>
            <p style={{ marginBottom: 0, lineHeight: 1.6 }}>
              With your permission, ChatGPT may save a short learning note to your own Falowen account
              when you explicitly ask it to do so. With separate confirmation in the conversation, it may also save your vocabulary review outcomes and next review dates (up to 100 words per course level). These are stored separately from official grades; entries older than 180 days are excluded from active review. Notes are stored separately from official exams,
              grades and submissions, and have a 90-day expiry marker. You can request deletion through Falowen Help. You can decline by
              cancelling and reconnecting with read-only access. This permission does not allow
              ChatGPT to submit or mark exams, change tutor scores or access other students.
            </p>
          </div>
        )}
        {wantsDraftWrite && (
          <div style={{ padding: "12px 18px", background: "#fff5e8", border: "1px solid #c98930", borderRadius: 12, marginTop: 16 }}>
            <strong>Additional permission requested to edit my saved Schreiben drafts</strong>
            <p style={{ marginBottom: 0, lineHeight: 1.6 }}>
              With <code>falowen:drafts:write</code>, ChatGPT can save a change to your own eligible untimed
              Course Book draft after showing you the edit and getting your explicit confirmation. This
              permission covers draft text only. Cancel and reconnect with read-only access to decline.
            </p>
          </div>
        )}
        {wantsAssignmentWrite && (
          <div style={{ padding: "12px 18px", background: "#fff5e8", border: "1px solid #c98930", borderRadius: 12, marginTop: 16 }}>
            <strong>Additional permission requested: Submit my A1 tutor assignments</strong>
            <p style={{ marginBottom: 0, lineHeight: 1.6 }}>
              If you grant the separate <code>falowen:assignments:write</code> permission, ChatGPT may
              submit a full A1 assignment under your own account only after showing you the final answer
              and obtaining your explicit confirmation. Your first confirmed submission is locked, just
              as it is in Falowen Campus. The tutor-marking process remains authoritative; ChatGPT does
              not assign grades. Timed mocks, official Exams Room attempts and resubmissions are excluded.
              This pilot requires separate Falowen activation, and you can decline by reconnecting with
              read-only access.
            </p>
          </div>
        )}
        <p style={styles.subtle}>
          Connecting sends relevant learning information to ChatGPT when you ask for it. Review the{" "}
          <a href="/chatgpt-privacy.html" target="_blank" rel="noreferrer" style={styles.link}>Falowen ChatGPT privacy notice</a>{" "}
          and{" "}
          <a href="/chatgpt-terms.html" target="_blank" rel="noreferrer" style={styles.link}>terms of use</a>{" "}
          before granting permission. You can disconnect in ChatGPT plugin settings.
        </p>
        {error && <p role="alert" style={{ color: "#b21d2d" }}>{error}</p>}
        {!hasRequest ? (
          <p role="alert" style={{ color: "#b21d2d" }}>The ChatGPT connection request is incomplete. Start again from ChatGPT.</p>
        ) : (
          <button style={{ ...styles.button, opacity: loading ? .65 : 1 }} type="button" onClick={authorize} disabled={loading || !user}>
            {loading ? "Connecting…" : consentLabel}
          </button>
        )}
        <p style={{ textAlign: "center", marginTop: 20 }}>
          <a href="/campus" style={styles.link}>Cancel and return to Falowen Campus</a>
        </p>
      </section>
    </main>
  );
}
