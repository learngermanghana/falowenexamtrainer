import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { isReferenceEntry } from "../lib/referenceBank";
import { saveReferenceEntry } from "../services/referenceBank";
import { styles } from "../styles";

function referenceSaveMessage(error) {
  return error?.code === "permission-denied"
    ? "Active German C1 course access is required to save this entry."
    : error?.code === "unavailable"
      ? "Reconnect to save this entry."
      : error?.message || "Could not save this entry. Try again.";
}

function SaveReferenceBankAction({ entry, user, pendingSave, explicitSync, revisionPath }) {
  const [state, setState] = useState({ busy: false, saved: false, message: "" });

  const save = useCallback(async () => {
    setState({ busy: true, saved: false, message: "" });
    try {
      const result = await (explicitSync
        ? saveReferenceEntry(user, entry, { replaceUnsourcedLegacy: true })
        : saveReferenceEntry(user, entry));
      const message = explicitSync && result === "already up to date"
        ? "Revision already uses a newer marked attempt."
        : `Reference Bank entry ${result}.`;
      setState({ busy: false, saved: true, message });
    } catch (error) {
      const message = referenceSaveMessage(error);
      setState({ busy: false, saved: false, message });
    }
  }, [entry, explicitSync, user]);

  useEffect(() => {
    if (explicitSync) return;
    if (!pendingSave) { save(); return; }
    let active = true;
    setState({ busy: true, saved: false, message: "" });
    pendingSave.then(result => {
      if (active) setState({ busy: false, saved: true, message: `Reference Bank entry ${result}.` });
    }, error => {
      if (active) setState({ busy: false, saved: false, message: referenceSaveMessage(error) });
    });
    return () => { active = false; };
  }, [explicitSync, pendingSave, save]);
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 12 }}>
      {state.saved
        ? <Link to={revisionPath || "/campus/course?referenceBank=1"}>{explicitSync ? "Open lesson Revision" : "Open Reference Bank"}</Link>
        : <button type="button" style={styles.secondaryButton} onClick={save} disabled={state.busy}>
            {state.busy ? "Saving…" : explicitSync ? "Sync this attempt to Revision" : "Save to Reference Bank"}
          </button>}
      <span role="status">{state.message}</span>
    </div>
  );
}

export default function SaveReferenceBankButton({ result, day, explicitSync = false, revisionPath }) {
  const { user } = useAuth();
  if (!user?.uid || user.uid !== result?.uid || result.entry?.day !== day || !isReferenceEntry(result.entry)) return null;
  return <SaveReferenceBankAction key={result.key} entry={result.entry} user={user} pendingSave={result.pendingSave} explicitSync={explicitSync} revisionPath={revisionPath} />;
}
