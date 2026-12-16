import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AccountSettings from "./AccountSettings";

jest.mock("../context/AuthContext", () => ({
  useAuth: () => ({
    user: { uid: "test-learner" },
    studentProfile: { name: "Test Learner", program: "german", level: "A1" },
    courseOptions: ["german"],
  }),
}));
jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    i18n: { language: "en" },
    t: (key, fallback) => typeof fallback === "string" ? fallback : key,
  }),
}));
jest.mock("../lib/falowenFxRate", () => ({ useFalowenUsdGhsRate: () => null }));
jest.mock("../hooks/useCourseCompletionProgress", () => () => ({}));
jest.mock("./LearnerAiChoice", () => () => null);
jest.mock("./AccountDeletion", () => ({ AccountDeletionCard: () => null }));
jest.mock("./GoogleAccountPanel", () => () => <p>Google sign-in test panel</p>);
jest.mock("./LinkedInAccountPanel", () => () => <p>LinkedIn sign-in test panel</p>);
jest.mock("./MyCoursesPanel", () => () => <p>My courses test panel</p>);
jest.mock("./StudentDocumentsPanel", () => () => null);
jest.mock("./ClassParticipationCard", () => () => null);
jest.mock("./LevelBillingPanel", () => () => null);
jest.mock("./TuitionStatusCard", () => () => null);
jest.mock("./CourseTypeSettings", () => ({ getCourseType: () => "full_course" }));

const openAccount = (query) => render(
  <MemoryRouter initialEntries={["/campus/account?" + query]} future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
    <AccountSettings />
  </MemoryRouter>
);

test("the existing student data link opens profile, with preferences and sign-in connections separate", () => {
  openAccount("tab=studentData");
  expect(screen.getByRole("button", { name: "Profile" }).getAttribute("aria-current")).toBe("page");
  expect(screen.queryByText("Class time zone preference")).toBeNull();
  expect(screen.queryByText("Google sign-in test panel")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Learning preferences" }));
  expect(screen.getByText("Class time zone preference")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Learning preferences" }).getAttribute("aria-current")).toBe("page");
  fireEvent.click(screen.getByRole("button", { name: "Connected accounts" }));
  expect(screen.getByText("Google sign-in test panel")).toBeTruthy();
  expect(screen.getByText("LinkedIn sign-in test panel")).toBeTruthy();
  expect(screen.queryByText("Class time zone preference")).toBeNull();
  expect(screen.queryByRole("link", { name: "Manage course type" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "My courses" }));
  expect(screen.getByRole("link", { name: "Manage course type" }).getAttribute("href")).toBe("/mock/account");
});

test("the new connections link opens without visiting student data", () => {
  openAccount("tab=connectedAccounts");
  expect(screen.getByRole("heading", { name: "Connected accounts" })).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Learning preferences" })).toBeNull();
});
