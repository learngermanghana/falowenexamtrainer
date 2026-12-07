import React, { useEffect, useState } from "react";
import { authorizeLinkedIn, disconnectLinkedIn, linkedInStatus, linkedinEnabled } from "../services/linkedinAuth";

const buttonStyle = { border: "1px solid #0a66c2", borderRadius: 9, background: "#fff", color: "#0a66c2", padding: "10px 14px", fontWeight: 650, cursor: "pointer" };

export default function LinkedInAccountPanel({ user }) {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!linkedinEnabled || !user || typeof user.getIdToken !== "function") return undefined;
    setState(null); setMessage("");
    linkedInStatus(user).then(result => {
      if (!cancelled) setState({ uid: user.uid, ...result });
    }).catch(() => {
      if (!cancelled) setState({ uid: user.uid, error: true });
    });
    return () => { cancelled = true; };
  }, [user, retry]);

  if (!linkedinEnabled || !user) return null;
  const current = state?.uid === user.uid ? state : null;
  if (current?.enabled === false) return null;

  async function act(action) {
    if (busy || !current?.enabled) return;
    setBusy(true); setMessage("");
    try {
      const result = action === "connect" ? await authorizeLinkedIn("link", user) : await disconnectLinkedIn(user);
      setState({ uid: user.uid, enabled: true, linked: result.linked });
      setMessage(result.linked ? "LinkedIn connected." : "LinkedIn disconnected.");
    } catch (err) { setMessage(err.message || "LinkedIn request failed."); }
    finally { setBusy(false); }
  }

  return <section aria-label="Connected accounts" style={{ borderTop: "1px solid #e2e8f0", paddingTop: 16, marginTop: 16, display: "grid", gap: 8 }}>
    <h3 style={{ margin: 0, fontSize: 16 }}>Connected accounts</h3>
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
      <div>
        <strong>LinkedIn</strong>
        <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>{!current ? "Loading connection…" : current.error ? "Connection status unavailable." : current.linked ? "Connected" : "Connect to sign in with LinkedIn."}</p>
      </div>
      {current?.error ? <button type="button" style={buttonStyle} onClick={() => setRetry(n => n + 1)}>Retry</button> : current?.enabled ? <button type="button" style={buttonStyle} disabled={busy} onClick={() => act(current.linked ? "disconnect" : "connect")}>{busy ? "Please wait…" : current.linked ? "Disconnect" : "Connect LinkedIn"}</button> : null}
    </div>
    {message && <p role="status" style={{ margin: 0, fontSize: 13 }}>{message}</p>}
  </section>;
}
