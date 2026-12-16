import React from "react";

export const getCourseCompletionStatus = ({ loading, error, percent }) => {
  if (loading) return { label: "Loading…", value: undefined };
  if (error) return { label: "Unavailable", value: undefined };
  return { label: `${percent}%`, value: percent };
};

export default function CourseBookCompletionBar({ value, loading, details, shellStyle, fillStyle }) {
  return (
    <div style={{ display: "grid", gap: 8 }} aria-busy={loading || undefined}>
      <div
        role={loading || value !== undefined ? "progressbar" : undefined}
        aria-label={loading || value !== undefined ? "Course completion" : undefined}
        aria-valuenow={value}
        style={shellStyle}
      >
        {value !== undefined ? <div style={{ ...fillStyle, width: `${value}%` }} /> : null}
      </div>
      <p role="status" style={{ margin: 0, color: "#dbeafe", fontSize: 13 }}>{details}</p>
    </div>
  );
}
