import React from "react";
import { render, screen } from "@testing-library/react";
import A1TutorMarkedOverviewGuidance, { A1_TUTOR_MARKED_OVERVIEW_GUIDANCE } from "./A1TutorMarkedOverviewGuidance";

describe("A1 overview learning guide", () => {
  it("keeps the original heading and single paragraph while explaining Music and Game", () => {
    const { container } = render(<A1TutorMarkedOverviewGuidance />);
    const guide = container.querySelector('[data-a1-tutor-marked-grammar-guidance="true"]');
    expect(screen.getByText("How to complete this assignment")).toBeInTheDocument();
    expect(guide.querySelectorAll("p")).toHaveLength(1);
    expect(guide.querySelector("p")).toHaveTextContent(A1_TUTOR_MARKED_OVERVIEW_GUIDANCE);
    expect(guide).toHaveTextContent("Music and Game are optional and do not affect your assignment marks");
    expect(guide).toHaveTextContent("Grammar");
    expect(guide).toHaveTextContent("Workbook");
    expect(guide).toHaveTextContent("Review & Submit");
    expect(guide).toHaveTextContent("Your answers are saved as drafts");
  });
});
