import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import A1CurriculumPractice from "./A1CurriculumPractice";
import { A1_ASSIGNMENT_REGISTRY } from "../data/a1AssignmentRegistry";

test("Day 4 offers five independent form fields without changing assessed sections", () => {
  render(<A1CurriculumPractice assignmentKey="A1-2" />);
  fireEvent.click(screen.getByText(/Zusatzübung/));
  expect(screen.getAllByRole("textbox")).toHaveLength(5);
  fireEvent.change(screen.getByLabelText("Wohnort"), { target: { value: "Bonn" } });
  expect(screen.getByLabelText("Wohnort").value).toBe("Bonn");
  expect(A1_ASSIGNMENT_REGISTRY["A1-2"].sections).toHaveLength(3);
});

test("Day 12 listening is supplemental and leaves the two reading sections intact", () => {
  render(<A1CurriculumPractice assignmentKey="A1-8" />);
  fireEvent.click(screen.getByText(/Zusatzübung/));
  fireEvent.click(screen.getByRole("button", { name: /Computerstimme/ }));
  expect(screen.getByRole("status")).toBeTruthy();
  expect(A1_ASSIGNMENT_REGISTRY["A1-8"].sections).toHaveLength(2);
});

test("unrelated assignments do not receive supplemental practice", () => {
  const { container } = render(<A1CurriculumPractice assignmentKey="A1-0.2_1.1" />);
  expect(container.firstChild).toBeNull();
});
