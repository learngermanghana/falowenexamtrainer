import React, { useState } from "react";
import { GoogleAuthProvider, linkWithPopup } from "firebase/auth";
import { useTranslation } from "react-i18next";
import { auth } from "../firebase";
import { styles } from "../styles";

const hasGoogleProvider = user =>
  (user?.providerData || []).some(provider => provider.providerId === GoogleAuthProvider.PROVIDER_ID);

export default function GoogleAccountPanel({ user }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [linkedUid, setLinkedUid] = useState(null);
  const [notice, setNotice] = useState("");
  if (!user?.uid) return null;
  const linked = linkedUid === user.uid || hasGoogleProvider(user);

  async function connectGoogle() {
    if (busy || linked) return;
    const currentUser = auth?.currentUser;
    if (!currentUser || currentUser.uid !== user.uid) {
      setNotice(t("accountSettings.connections.sessionChanged", "Sign in again before connecting Google."));
      return;
    }
    setBusy(true);
    setNotice("");
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      // Link to the signed-in UID. Never sign in as a different account or
      // transfer a Google credential that belongs to another Firebase user.
      const result = await linkWithPopup(currentUser, provider);
      if (result.user.uid === user.uid) setLinkedUid(user.uid);
    } catch (error) {
      if (error.code === "auth/provider-already-linked" && auth?.currentUser?.uid === user.uid && hasGoogleProvider(auth.currentUser)) {
        setLinkedUid(user.uid);
      } else if (["auth/credential-already-in-use", "auth/email-already-in-use", "auth/account-exists-with-different-credential"].includes(error.code)) {
        setNotice(t("accountSettings.connections.inUse", "This Google account is already associated with another sign-in. Choose a different Google account or contact Falowen support."));
      } else if (error.code === "auth/popup-blocked") {
        setNotice(t("accountSettings.connections.popupBlocked", "Allow pop-ups for Falowen, then try again."));
      } else if (!["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(error.code)) {
        setNotice(t("accountSettings.connections.failed", "Could not connect Google. Please try again or contact Falowen support."));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Google sign-in" className="fw-account-connection">
      <div>
        <strong>Google</strong>
        <p style={styles.helperText}>{linked
          ? t("accountSettings.connections.connected", "Connected")
          : t("accountSettings.connections.googleDescription", "Connect to sign in with Google.")}</p>
      </div>
      {!linked && (
        <button type="button" style={styles.secondaryButton} disabled={busy} onClick={connectGoogle}>
          {busy ? t("accountSettings.connections.connecting", "Connecting…") : t("accountSettings.connections.connectGoogle", "Connect Google")}
        </button>
      )}
      {notice && <p className="fw-account-connection-notice" role="status">{notice}</p>}
    </section>
  );
}
