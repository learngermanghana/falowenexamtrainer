import React from "react";
import { render, screen, within } from "@testing-library/react";
import A1TutorMarkedOverviewGuidance from "./A1TutorMarkedOverviewGuidance";

describe("A1 overview learning guide", () => {
  it("explains the current navigation and keeps Music and Game ungraded", () => {
    render(<A1TutorMarkedOverviewGuidance />);
    const guide = within(screen.getByRole("region", { name: "How to use this lesson" }));
    ["Music", "Grammar", "Workbook", "Game", "Review & Submit"].forEach(label =>
      expect(guide.getByText(label, { exact: true })).toBeInTheDocument()
    );
    expect(guide.getByText(/Music and Game are optional learning activities/)).toHaveTextContent("do not affect your assignment marks");
    expect(guide.getByText(/Your answers are saved as drafts/)).toHaveTextContent("press Submit Assignment");
  });

  it("preserves the first lesson's combined reading and questions instruction", () => {
    render(<A1TutorMarkedOverviewGuidance firstWorkbook />);
    expect(screen.getByText(/Open Workbook, then Reading \+ Questions/)).toBeInTheDocument();
    expect(screen.getByText(/on the same page/)).toBeInTheDocument();
  });

  it("does not advertise unavailable Grammar or an incorrect Submit tab name", () => {
    render(<A1TutorMarkedOverviewGuidance hasGrammar={false} submitLabel="Submit" />);
    expect(screen.queryByText("Grammar", { exact: true })).not.toBeInTheDocument();
    expect(screen.getByText("Submit", { exact: true })).toBeInTheDocument();
  });

  it("preserves timed assignment submission guidance", () => {
    render(<A1TutorMarkedOverviewGuidance groupedAssignment />);
    expect(screen.getByText(/Follow any timed instructions/)).toBeInTheDocument();
    expect(screen.getByText(/follow its submission deadline/)).toBeInTheDocument();
  });
});
