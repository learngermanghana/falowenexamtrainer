import React from "react";
import { InfoBox } from "./ui";
import { styles } from "../styles";

export const AI_SUBMISSION_CONSENT_NOTICE =
  "Your work wasn’t submitted. The AI agreement is required.";

export default function AiSubmissionConsentNotice() {
  return (
    <InfoBox tone="error">
      <p role="alert" style={{ margin: 0 }}>{AI_SUBMISSION_CONSENT_NOTICE}</p>
      <a
        href="/campus/account?tab=ai"
        target="_blank"
        rel="noopener noreferrer"
        style={{ ...styles.secondaryButton, justifySelf: "start", display: "inline-flex", alignItems: "center", minHeight: 44 }}
      >
        Accept the AI agreement
      </a>
      <p style={{ margin: 0 }}>
        The link opens in a new tab. Read and accept the agreement, then return here to submit.
        Your answers stay in this tab.
      </p>
    </InfoBox>
  );
}
