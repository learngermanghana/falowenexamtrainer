import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useAuth } from "../context/AuthContext";
import { getAdditionalProgrammeOffer } from "../utils/courseEnrollment";
import AdditionalProgrammeRequest from "./AdditionalProgrammeRequest";

jest.mock("../context/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key, values) => key === "enrollmentRequest.action" ? "Request " + values.course : key.split(".").pop() }),
}));

test.each([
  ["legacy German profile", { studentProfile: { level: "A1" }, courseOptions: [] }, "swahili"],
  ["German alias", { studentProfile: { program: "Deutsch" }, courseOptions: [] }, "swahili"],
  ["German ledger", { studentProfile: { program: "old-import", levelBillingEnrollments: [{ program: "german" }] }, courseOptions: [] }, "swahili"],
  ["Kiswahili learner", { studentProfile: { program: "Kiswahili" }, courseOptions: [] }, "german"],
  ["both enrolments", { accountProfile: { program: "german", secondaryProgram: "swahili" }, studentProfile: { program: "swahili" }, courseOptions: ["german", "swahili"] }, null],
  ["inactive second placement", { studentProfile: { program: "german", secondaryProgram: "swahili" }, courseOptions: ["german"] }, null],
  ["unknown class import", { studentProfile: { program: "unknown", secondaryProgram: "swahili" }, courseOptions: [] }, null],
  ["profile missing", { courseOptions: [] }, null],
])("%s offers only a genuinely different programme", (_label, input, expected) => {
  expect(getAdditionalProgrammeOffer(input)).toBe(expected);
});

test("a legacy German student's button files only a Kiswahili interest request", async () => {
  const saveStudentProfile = jest.fn().mockResolvedValue({});
  useAuth.mockReturnValue({ studentProfile: { level: "A1" }, courseOptions: [], saveStudentProfile });
  render(<AdditionalProgrammeRequest />);
  expect(screen.queryByRole("button", { name: /Request german/i })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Request swahili" }));
  await waitFor(() => expect(screen.getByText("pending")).toBeTruthy());
  expect(saveStudentProfile).toHaveBeenCalledWith({ additionalProgrammeInterest: "swahili" });
});
