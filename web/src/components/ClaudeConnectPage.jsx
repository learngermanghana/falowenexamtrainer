import React, { useState } from "react";

const CLIENT = "https://claude.ai/oauth/mcp-oauth-client-metadata";
const CALLBACK = "https://claude.ai/api/mcp/auth_callback";
const RESOURCE = "https://www.falowen.app/api/claude/mcp";
const SCOPE = "falowen:read";
const STUDENT_SCOPE = "falowen:student:read";
const permissions = {
  [STUDENT_SCOPE]: "Read my other Falowen study tools, including permitted saved drafts, results, tutor feedback and class information.",
  "falowen:practice:write": "Save my practice notes and vocabulary review when I confirm.",
  "falowen:drafts:write": "Edit my untimed Course Book writing drafts when I confirm.",
  "falowen:assignments:write": "Send eligible final assignments for tutor review only after I confirm. Submitting can lock the assignment.",
};
const fields = ["response_type", "client_id", "redirect_uri", "code_challenge", "code_challenge_method", "scope", "resource", "state"];

export default function ClaudeConnectPage({ user, search = "" }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState([]);
  const toggle = (scope, checked) => setSelected(previous => checked
    ? [...previous, scope]
    : scope === STUDENT_SCOPE ? [] : previous.filter(value => value !== scope));
  const query = new URLSearchParams(search);
  const request = Object.fromEntries(fields.map((field) => [field, query.get(field) || ""]));
  const offered = [...new Set((query.get("optional_permissions") || "").split(/\s+/))]
    .filter(scope => Object.hasOwn(permissions, scope));
  const initialScopes = request.scope.split(/\s+/);
  const valid = fields.every((field) => request[field]) &&
    request.client_id === CLIENT && request.redirect_uri === CALLBACK &&
    initialScopes.includes(SCOPE) && initialScopes.every(scope => scope === SCOPE || offered.includes(scope)) &&
    request.resource === RESOURCE;

  const approve = async () => {
    setPending(true);
    setError("");
    try {
      const idToken = await user.getIdToken(true);
      const response = await fetch("/api/claude/approve", {
        method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store",
        body: JSON.stringify({ ...request, idToken, ...(offered.length ? {
          approvedPermissions: offered.filter(scope => selected.includes(scope)),
        } : {}) }),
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
        <p><strong>FALOWEN · ACCOUNT CONNECTION</strong></p>
        <h1 id="claude-connect-title">Connect Falowen to Claude</h1>
        <p>Signed in as <strong>{user.email || "Falowen student"}</strong>. Use your own Falowen account with access to a German course.</p>
        <p>Basic access lets Claude read your German level and eligible lesson materials. It cannot save work. Payment details are not shared.</p>
        {valid && offered.includes(STUDENT_SCOPE) && (
          <fieldset disabled={pending}>
            <legend>Optional Falowen permissions</legend>
            {offered.map(scope => (
              <label key={scope} style={{ display: "block", margin: "8px 0" }}>
                <input type="checkbox" checked={selected.includes(scope)}
                  disabled={scope !== STUDENT_SCOPE && !selected.includes(STUDENT_SCOPE)}
                  onChange={event => toggle(scope, event.target.checked)} /> {permissions[scope]}
              </label>
            ))}
          </fieldset>
        )}
        <p>Anthropic handles your prompts and replies. Ordinary practice in the chat does not count as an official result. See <a href="https://privacy.anthropic.com/" target="_blank" rel="noreferrer">Anthropic’s privacy information</a>. You can disconnect from Claude’s connector settings.</p>
        <p>After you approve, Falowen will return you to <strong>claude.ai</strong>.</p>
        {error && <p role="alert">{error}</p>}
        {valid
          ? <button type="button" disabled={pending} onClick={approve}>{pending ? "Connecting…" : selected.length ? "Allow selected permissions" : "Allow read-only access"}</button>
          : <p role="alert">This connection request is incomplete. Start again from Claude.</p>}
        <p><a href="/campus">Cancel and return to Falowen Campus</a></p>
      </section>
    </main>
  );
}
