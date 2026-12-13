import React from "react";
import { styles } from "../styles";

// The Goethe mock library is the design reference; content and actions belong
// to the provider. These primitives deliberately do not own exam state.
export const examLibraryListStyle = { display: "grid", gap: 12 };
export const examLibraryActionsStyle = { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" };

export const ExamLibraryHeader = React.forwardRef(function ExamLibraryHeader({ title, description, eyebrow, children, ...props }, ref) {
  return <section {...props} ref={ref} style={styles.card}>
    {eyebrow && <p style={{ ...styles.helperText, margin: 0 }}>{eyebrow}</p>}
    <h2 style={{ ...styles.sectionTitle, margin: "6px 0" }}>{title}</h2>
    {description && <p style={{ ...styles.helperText, margin: 0 }}>{description}</p>}
    {children}
  </section>;
});

export function ExamLibraryCard({ title, badge, description, detail, actions, children, ...props }) {
  return <article {...props} style={{ ...styles.card, margin: 0 }}>
    <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
      <div style={{ maxWidth: 720, minWidth: 0 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <h3 style={{ margin: 0 }}>{title}</h3>
          {badge && <span style={styles.badge}>{badge}</span>}
        </div>
        {description && <p style={{ ...styles.helperText, margin: "8px 0 0", fontSize: 12 }}>{description}</p>}
        {detail && <p style={{ ...styles.helperText, margin: "8px 0 0" }}>{detail}</p>}
      </div>
      {actions && <div style={examLibraryActionsStyle}>{actions}</div>}
    </div>
    {children}
  </article>;
}
