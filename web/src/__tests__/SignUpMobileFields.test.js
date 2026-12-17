import "@testing-library/jest-dom";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import SignUpPage from "../components/SignUpPage";

jest.mock("../components/SignUpPageLegacy", () => () => (
  <form>
    <input aria-label="First name" autoComplete="given-name" />
    <input aria-label="Middle name" autoComplete="additional-name" />
    <input aria-label="Surname" autoComplete="family-name" />
    <input aria-label="Email" autoComplete="email" />
    <input aria-label="Password" type="password" autoComplete="new-password" />
    <input aria-label="Confirm password" type="password" autoComplete="new-password" />
    <input aria-label="Phone" autoComplete="tel" placeholder="0176 12345678" />
    <textarea aria-label="Address" autoComplete="street-address" />
    <input aria-label="Location" autoComplete="address-level2" />
    <select aria-label="Learning mode">
      <option value="">Choose</option>
      <option value="Hybrid">Hybrid</option>
    </select>
    <input
      aria-label="Emergency phone"
      autoComplete="tel-national"
      placeholder="0176 98765432"
    />
    <select id="class-selection" aria-label="Class">
      <option value="">Choose</option>
    </select>
    <select id="initial-payment-amount" aria-label="Payment">
      <option value="full">Full</option>
    </select>
  </form>
));

jest.mock("../data/classCatalog", () => ({ classCatalog: {} }));

jest.mock("../lib/publicFunnelTracking", () => ({
  followUpIso: jest.fn(() => "2026-06-30T00:00:00.000Z"),
  getPublicFunnelContext: jest.fn(() => ({})),
  rememberPublicFunnelContext: jest.fn(),
  submitPublicLead: jest.fn(() => Promise.resolve()),
  trackPublicFunnelEvent: jest.fn(),
}));

describe("mobile signup field behaviour", () => {
  afterEach(() => {
    cleanup();
    window.localStorage.clear();
  });

  it("sets mobile keyboards, autofill names and Ghana-friendly phone examples", async () => {
    render(<SignUpPage />);

    await waitFor(() =>
      expect(screen.getByLabelText("Email")).toHaveAttribute("inputmode", "email")
    );

    for (const [label, name] of [["First name", "firstName"], ["Middle name", "middleName"], ["Surname", "lastName"]]) {
      expect(screen.getByLabelText(label)).toHaveAttribute("autocapitalize", "words");
      expect(screen.getByLabelText(label)).toHaveAttribute("name", name);
    }
    expect(screen.getByLabelText("Email")).toHaveAttribute("autocapitalize", "none");
    expect(screen.getByLabelText("Phone")).toHaveAttribute("inputmode", "tel");
    expect(screen.getByLabelText("Phone")).toHaveAttribute(
      "placeholder",
      "024 123 4567 or +233 24 123 4567"
    );
    expect(screen.getByLabelText("Emergency phone")).toHaveAttribute("inputmode", "tel");
    expect(screen.getByLabelText("Location")).toHaveAttribute("autocapitalize", "words");
  });

  it("leaves password visibility ownership to the inline signup controls", async () => {
    render(<SignUpPage />);

    await waitFor(() =>
      expect(screen.getByLabelText("Password")).toHaveAttribute("name", "password")
    );

    expect(screen.getByLabelText("Password")).toHaveAttribute("type", "password");
    expect(screen.getByLabelText("Confirm password")).toHaveAttribute("type", "password");
    expect(screen.queryByRole("button", { name: "Show passwords" })).not.toBeInTheDocument();
  });
});


test("draft resume panel does not open WhatsApp without the real registration support component",async()=>{window.localStorage.setItem("falowen:public-application-draft",JSON.stringify({name:"Earlier name",level:"A1"}));render(<SignUpPage/>);await waitFor(()=>expect(screen.getByLabelText("Email")).toHaveAttribute("name","email"));expect(screen.queryByRole("link",{name:/Admissions Support/})).not.toBeInTheDocument();});
