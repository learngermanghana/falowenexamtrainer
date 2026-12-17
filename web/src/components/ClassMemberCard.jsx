import React from "react";
import { styles } from "../styles";

export default function ClassMemberCard({ member, isCurrentMember = false }) {
  return (
    <div style={{ ...styles.card, margin: 0 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
        <div style={{ display: "grid", gap: 4 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <div style={{ fontWeight: 700, fontSize: 16 }}>{member.name}</div>
            {isCurrentMember ? (
              <span style={styles.badge} data-testid="current-class-member-badge">
                You
              </span>
            ) : null}
          </div>
          <div style={{ fontSize: 13, color: "#4b5563" }}>{member.email}</div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <span style={styles.badge}>Level: {member.level || "–"}</span>
          <span style={styles.badge}>Class: {member.className || "–"}</span>
        </div>
      </div>
      <p style={{ ...styles.helperText, margin: "10px 0 0", whiteSpace: "pre-wrap" }}>
        {member.biography || "No biography yet."}
      </p>
    </div>
  );
}
