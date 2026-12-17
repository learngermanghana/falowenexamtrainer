import React, { useState } from "react";

const ISSUER = "https://www.falowen.app/api/gemini";
const RESOURCE = ISSUER + "/mcp";
const GOOGLE_REDIRECT = /^https:\/\/oauth-redirect(?:-sandbox|-test)?\.googleusercontent\.com\/[ra]\/[A-Za-z0-9_-]+$/;
const FIELDS = ["response_type", "client_id", "redirect_uri", "code_challenge", "code_challenge_method", "scope", "resource", "state"];

export default function GeminiConnectPage({ user, search = "" }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const query = new URLSearchParams(search);
  const request = Object.fromEntries(FIELDS.map(field => [field, query.get(field) || ""]));
  const valid = request.response_type === "code" && /^falowen-gemini-[A-Za-z0-9_-]{8,80}$/.test(request.client_id) &&
    GOOGLE_REDIRECT.test(request.redirect_uri) && request.scope === "falowen:read" &&
    request.resource === RESOURCE && request.code_challenge_method === "S256" &&
    /^[A-Za-z0-9_-]{43,128}$/.test(request.code_challenge) && Boolean(request.state) && request.state.length <= 1024;

  const approve = async () => {
    if (!valid || pending) return;
    setPending(true);
    setError("");
    try {
      const idToken = await user.getIdToken(true);
      const response = await fetch("/api/gemini/approve", {
        method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
        body: JSON.stringify({ ...request, idToken }),
      });
      const result = await response.json();
      if (!response.ok || typeof result.redirectUrl !== "string") throw new Error(result.error || "Could not connect to Gemini.");
      const callback = new URL(result.redirectUrl);
      if (callback.origin + callback.pathname !== request.redirect_uri || callback.username || callback.password || callback.hash ||
          callback.searchParams.get("state") !== request.state || callback.searchParams.get("iss") !== ISSUER ||
          !/^[A-Za-z0-9_-]{43}$/.test(callback.searchParams.get("code") || "")) {
        throw new Error("Falowen did not return the expected Google callback.");
      }
      window.location.assign(callback.href);
    } catch (err) {
      setError(err.message || "Could not connect to Gemini.");
      setPending(false);
    }
  };

  return (
    <main style={{ minHeight: "100vh", background: "#f5f7fb", padding: "42px 18px", color: "#15253b" }}>
      <section aria-labelledby="gemini-connect-title" style={{ maxWidth: 560, margin: "0 auto", background: "white", borderRadius: 18, padding: 28, lineHeight: 1.6 }}>
        <p><strong>FALOWEN · READ-ONLY PREVIEW</strong></p>
        <h1 id="gemini-connect-title">Connect Falowen to Gemini</h1>
        <p>Signed in as <strong>{user.email || "Falowen student"}</strong>. Connect only your own account.</p>
        <p>Gemini can see your German level and the learner-facing lesson material you can access. It cannot see your grades, drafts or payment details, or save or submit work.</p>
        <p>Google handles what you share in Gemini. You can disconnect in Gemini’s Connected Apps settings.</p>
        {error && <p role="alert">{error}</p>}
        {valid
          ? <button type="button" onClick={approve} disabled={pending}>{pending ? "Connecting…" : "Allow read-only access"}</button>
          : <p role="alert">This connection request is incomplete. Start again from Gemini.</p>}
        <p><a href="/campus">Cancel and return to Falowen Campus</a></p>
      </section>
    </main>
  );
}
