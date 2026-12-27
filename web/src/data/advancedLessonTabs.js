export const lessonTabs = [
  { key: "learn", label: "Learn" },
  { key: "speak", label: "Speak" },
  { key: "write", label: "Write" },
  { key: "revision", label: "My Notes" },
  { key: "references", label: "Resources" },
];

export function lessonView(view, level) {
  if (view === "finish") return level === "C1" ? "write" : "learn";
  if (view === "review") return level === "B2" ? "learn" : "revision";
  if (view === "feedback") return "revision";
  return view;
}
