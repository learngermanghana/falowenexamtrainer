import React, { useId, useState } from "react";
import { styles } from "../styles";

export default function LowerWritingSupportTabs({ children, cheatSheet, ideas, enabled = true }) {
  const key = useId();
  const [activeTab, setActiveTab] = useState("task");
  if (!enabled) return children;
  const tabs = [
    ["task", "Schreiben Task", children],
    ["cheat", "Cheat Sheet", cheatSheet],
    ["ideas", "Ideas", ideas],
  ].filter(([id, , panel]) => id !== "ideas" || panel);
  const active = tabs.some(([id]) => id === activeTab) ? activeTab : "task";
  const handleKeys = (event) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    const buttons = Array.from(event.currentTarget.querySelectorAll('[role="tab"]'));
    const i = buttons.indexOf(event.target);
    if (i < 0) return;
    const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 :
      (i + buttons.length + (event.key === "ArrowRight" ? 1 : -1)) % buttons.length;
    event.preventDefault();
    buttons[next].focus();
    buttons[next].click();
  };

  return <>
    <div role="tablist" aria-label="Writing support" onKeyDown={handleKeys} style={{
      display: "flex", flexWrap: "wrap", gap: 6, padding: 6,
      background: "#eff6ff", border: "1px solid #dbeafe", borderRadius: 14,
    }}>
      {tabs.map(([id, label]) => <button
        key={id} type="button" role="tab"
        id={`${key}-tab-${id}`} aria-controls={`${key}-panel-${id}`}
        aria-selected={active === id} tabIndex={active === id ? 0 : -1}
        onClick={() => setActiveTab(id)}
        style={{ ...(active === id ? styles.primaryButton : styles.secondaryButton), minHeight: 44, paddingInline: 12 }}
      >{label}</button>)}
    </div>
    {tabs.map(([id, , panel]) => (
      <div key={id} id={`${key}-panel-${id}`} role="tabpanel"
        aria-labelledby={`${key}-tab-${id}`} hidden={active !== id}
        style={{ display: active === id ? "grid" : "none", gap: 12, minWidth: 0 }}>
        {id === "task" || active === id ? panel : null}
      </div>
    ))}
  </>;
}

export function LowerWritingIdeas({ headings, groups }) {
  if (!groups?.length || headings.length !== groups.length) return null;
  return (
    <section lang="de" aria-label="Ideen zu den Aufgabenpunkten"
      style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,290px),1fr))" }}>
      <p style={{ gridColumn: "1 / -1", margin: "0 0 2px" }}>Wähle zu jedem Punkt eine Idee und schreibe in eigenen Worten.</p>
      {groups.map((options, i) => (
        <section key={`${i}-${headings[i]}`} style={{ border: "1px solid #dbeafe", borderRadius: 12, padding: 12 }}>
          <h3 style={{ fontSize: ".95rem", margin: "0 0 5px" }}>{i + 1}. {headings[i]}</h3>
          <ul style={{ margin: 0, paddingInlineStart: 20, lineHeight: 1.45 }}>
            {options.map(option => <li key={option}>{option}</li>)}
          </ul>
        </section>
      ))}
    </section>
  );
}
