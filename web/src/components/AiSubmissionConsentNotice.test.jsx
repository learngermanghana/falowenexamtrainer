import React from "react";
import { render, screen } from "@testing-library/react";
import AiSubmissionConsentNotice from "./AiSubmissionConsentNotice";

test("offers the real Account agreement in a new tab without navigating away or submitting", () => {
  const submit = jest.fn((event) => event.preventDefault());
  render(
    <form onSubmit={submit}>
      <textarea aria-label="Assignment answer" defaultValue="Meine Antwort bleibt hier." />
      <AiSubmissionConsentNotice />
      <button type="submit">Submit assignment</button>
    </form>
  );
  const link = screen.getByRole("link", { name: "Accept the AI agreement" });
  expect(link.getAttribute("href")).toBe("/campus/account?tab=ai");
  expect(link.getAttribute("target")).toBe("_blank");
  expect(link.getAttribute("rel")).toContain("noopener");
  const alert = screen.getByRole("alert");
  expect(alert.textContent).toBe("Your work wasn’t submitted. The AI agreement is required.");
  expect(alert.nextElementSibling).toBe(link);
  expect(link.nextElementSibling.textContent).toContain("then return here to submit");
  link.click();
  expect(submit).not.toHaveBeenCalled();
  expect(screen.getByRole("textbox", { name: "Assignment answer" }).value).toBe("Meine Antwort bleibt hier.");
});
