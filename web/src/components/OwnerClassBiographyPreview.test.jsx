import React from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import OwnerClassBiographyPreview from "./OwnerClassBiographyPreview";

const owner = { uid: "test-owner", emailVerified: true, email: "moxflex@gmail.com" };

test("uses the same classroom card with an editable private sample", () => {
  render(<OwnerClassBiographyPreview user={owner} studentProfile={{ level: "C1", className: "C1 Actual class" }} />);
  fireEvent.click(screen.getByRole("button", { name: "Preview A1 biography" }));
  const preview = screen.getByRole("region", { name: "A1 biography in Class Members" });
  expect(within(preview).getByText("Level: A1")).toBeInTheDocument();
  expect(within(preview).getByText("Class: A1 Preview Class")).toBeInTheDocument();
  expect(within(preview).getByText("Ama (example)")).toBeInTheDocument();
  expect(within(preview).queryByText(/C1 Actual class/)).not.toBeInTheDocument();
  expect(within(preview).queryByText("You")).not.toBeInTheDocument();
  fireEvent.change(within(preview).getByRole("textbox", { name: "Biography preview text" }), { target: { value: "Hallo! Ich heiße Kofi." } });
  expect(within(preview).getByText("Hallo! Ich heiße Kofi.", { selector: "p" })).toBeInTheDocument();
  expect(within(preview).queryByRole("button", { name: /save|publish|submit/i })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Close biography preview" }));
  fireEvent.click(screen.getByRole("button", { name: "Preview A1 biography" }));
  expect(screen.queryByText("Hallo! Ich heiße Kofi.")).not.toBeInTheDocument();
});

test("previews only the verified owner's own stored introduction when present", () => {
  render(<OwnerClassBiographyPreview user={owner} studentProfile={{ name: "Test learner", biography: "Ich lerne Deutsch.", level: "A1", className: "A1 Stuttgart Klasse" }} />);
  fireEvent.click(screen.getByRole("button", { name: "Preview A1 biography" }));
  expect(screen.getByText("Ich lerne Deutsch.", { selector: "p" })).toBeInTheDocument();
  expect(screen.getByText("Class: A1 Stuttgart Klasse")).toBeInTheDocument();
});

test("unverified users do not get this owner preview", () => {
  render(<OwnerClassBiographyPreview user={{ ...owner, emailVerified: false }} studentProfile={{ biography: "Hidden" }} />);
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});
