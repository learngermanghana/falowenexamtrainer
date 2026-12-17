import React, { useState } from "react";

const CLIENT = "https://claude.ai/oauth/mcp-oauth-client-metadata";
const CALLBACK = "https://claude.ai/api/mcp/auth_callback";
const RESOURCE = "https://www.falowen.app/api/claude/mcp";
const SCOPE = "falowen:read";
const fields = ["response_type", "client_id", "redirect_uri", "code_challenge", "code_challenge_method", "scope", "resource", "state"];

export default function ClaudeConnectPage({ user, search = "" }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const query = new URLSearchParams(search);
  const request = Object.fromEntries(fields.map((field) => [field, query.get(field) || ""]));
  const valid = fields.every((field) => request[field]) &&
    request.client_id === CLIENT && request.redirect_uri === CALLBACK &&
    request.scope === SCOPE && request.resource === RESOURCE;

  const approve = async () => {
    setPending(true);
    setError("");
    try {
      const idToken = await user.getIdToken(true);
      const response = await fetch("/api/claude/approve", {
        method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
        body: JSON.stringify({ ...request, idToken }),
      });
      const result = await response.json();
      if (!response.ok || !result.redirectUrl) throw new Error(result.error || "Could not connect to Claude.");
      const callback = new URL(result.redirectUrl);
      if (callback.origin + callback.pathname !== CALLBACK || callback.username || callback.password ||
          callback.searchParams.get("state") !== request.state) {
        throw new Error("Falowen did not return the expected Claude callback.");
      }
      window.location.assign(callback.href);
    } catch (err) {
      setError(err.message || "Please try the connection again.");
      setPending(false);
    }
  };

  return (
    <main style={{ minHeight: "100vh", background: "#f5f7fb", padding: "42px 18px", color: "#15253b" }}>
      <section aria-labelledby="claude-connect-title" style={{ maxWidth: 560, margin: "0 auto", background: "white", borderRadius: 18, padding: 28, lineHeight: 1.6 }}>
        <p><strong>FALOWEN · READ-ONLY CONNECTION</strong></p>
        <h1 id="claude-connect-title">Connect Falowen to Claude</h1>
        <p>Signed in as <strong>{user.email || "Falowen student"}</strong>. Use your own Falowen account with access to a German course.</p>
        <p>Claude can read your German course level and the learner-facing lessons and exercises that your Falowen account can access. It cannot read your grades, saved work or payment details, and cannot submit assignments.</p>
        <p>Your prompts and practice replies in Claude are handled by Anthropic and aren’t saved as Falowen results. See <a href="https://privacy.anthropic.com/" target="_blank" rel="noreferrer">Anthropic’s privacy information</a>. You can disconnect from Claude’s connector settings.</p>
        <p>After you approve, Falowen will return you to <strong>claude.ai</strong>.</p>
        {error && <p role="alert">{error}</p>}
        {valid
          ? <button type="button" disabled={pending} onClick={approve}>{pending ? "Connecting…" : "Allow read-only access"}</button>
          : <p role="alert">This connection request is incomplete. Start again from Claude.</p>}
        <p><a href="/campus">Cancel and return to Falowen Campus</a></p>
      </section>
    </main>
  );
}
