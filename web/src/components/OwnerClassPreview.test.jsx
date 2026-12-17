import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { collection, getDocs } from "../firebase";
import OwnerClassPreview from "./OwnerClassPreview";

jest.mock("../firebase", () => ({
  db: {},
  collection: jest.fn(),
  getDocs: jest.fn(),
}));
jest.mock("./FullClassCalendarPage", () => ({ previewClass }) => (
  <p>Schedule for {previewClass.id}</p>
));

const owner = { uid: "owner", email: "moxflex@gmail.com", emailVerified: true };
const record = (id, name, extra = {}) => ({ id, data: () => ({ name, ...extra }) });

beforeEach(() => {
  jest.clearAllMocks();
  getDocs.mockResolvedValue({ docs: [
    record("a2-dortmund", "A2 Dortmund Klasse", { id: "wrong-id", language: "German" }),
    record("a2-koeln", "A2 Köln Klasse"),
    record("a2-archived", "A2 Berlin Klasse", { archived: true }),
    record("a2-swahili", "A2 Nairobi", { language: "Kiswahili" }),
    record("a1-stuttgart", "A1 Stuttgart Klasse"),
  ] });
});

test.each([
  { ...owner, emailVerified: false },
  { ...owner, email: "student@example.com" },
  { ...owner, uid: "" },
])("never requests class data for a non-owner or unverified session", user => {
  render(<OwnerClassPreview user={user} program="german" level="A2" />);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
  expect(getDocs).not.toHaveBeenCalled();
});

test("the verified owner can choose and switch real classes without changing the testing level", async () => {
  render(<OwnerClassPreview user={owner} program="german" level="A2" />);
  expect(getDocs).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Preview a class timetable" }));
  const select = await screen.findByRole("combobox", { name: "Testing class" });
  expect(collection).toHaveBeenCalledWith(expect.anything(), "classes");
  expect(screen.getAllByRole("option").map(option => option.value)).toEqual(["", "a2-dortmund", "a2-koeln"]);
  fireEvent.change(select, { target: { value: "a2-dortmund" } });
  expect(screen.getByText("Schedule for a2-dortmund")).toBeInTheDocument();
  fireEvent.change(select, { target: { value: "a2-koeln" } });
  expect(screen.queryByText("Schedule for a2-dortmund")).not.toBeInTheDocument();
  expect(screen.getByText("Schedule for a2-koeln")).toBeInTheDocument();
  expect(getDocs).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole("button", { name: "Close class preview" }));
  expect(screen.queryByText("Schedule for a2-koeln")).not.toBeInTheDocument();
});
