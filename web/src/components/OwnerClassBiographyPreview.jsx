import { useTranslation } from "react-i18next";
import React, { useState } from "react";
import { styles } from "../styles";
import { isCourseTestingOwner } from "../utils/ownerCourseTesting";
import ClassMemberCard from "./ClassMemberCard";

const SAMPLE_BIOGRAPHY = "Hallo! Ich heiße Ama. Ich komme aus Ghana und wohne in Accra.\nIch lerne Deutsch und höre gern Musik.";

function BiographyPreview({ user, studentProfile }) {
  const { t } = useTranslation();
  const [draft, setDraft] = useState(null);
  const isOpen = draft !== null;
  const savedBio = String(studentProfile?.biography || "").trim();
  const isAssignedA1 = String(studentProfile?.level || "").trim().toUpperCase() === "A1" && studentProfile?.className;
  const member = {
    name: savedBio ? (studentProfile?.name || user.email) : "Ama (example)",
    email: savedBio ? (studentProfile?.email || user.email) : "ama@example.com",
    level: "A1",
    className: (savedBio && isAssignedA1) ? studentProfile.className : "A1 Preview Class",
    biography: draft?.trim(),
  };
  return <div>
    <button type="button" aria-expanded={isOpen} onClick={() => setDraft(isOpen ? null : savedBio || SAMPLE_BIOGRAPHY)}>
      {isOpen ? t("courseBookUi.testing.bioClose", { defaultValue: "Close biography preview" }) : t("courseBookUi.testing.bioOpen", { defaultValue: "Preview A1 biography" })}
    </button>
    {isOpen && <section aria-label="A1 biography in Class Members" style={{ display: "grid", gap: 8, marginTop: 8 }}>
      <p style={{ ...styles.helperText, margin: 0 }}>
        {savedBio ? "Starting with your saved biography. " : "Starting with a fictional A1 example. "}
        This is how classmates see the card in Class Members. Nothing you type here is saved or shared.
      </p>
      <label style={{ display: "grid", gap: 4 }}>
        Biography preview text
        <textarea style={styles.textArea} rows={4} value={draft} onChange={event => setDraft(event.target.value)} />
      </label>
      <ClassMemberCard member={member} />
    </section>}
  </div>;
}

export default function OwnerClassBiographyPreview({ user, studentProfile }) {
  return isCourseTestingOwner(user) && studentProfile ? <BiographyPreview user={user} studentProfile={studentProfile} /> : null;
}
