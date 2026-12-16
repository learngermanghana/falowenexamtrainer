import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { GoogleAuthProvider, linkWithPopup } from "firebase/auth";
import { auth } from "../firebase";
import GoogleAccountPanel from "./GoogleAccountPanel";

jest.mock("firebase/auth", () => {
  const GoogleAuthProvider = jest.fn(() => ({ setCustomParameters: jest.fn() }));
  GoogleAuthProvider.PROVIDER_ID = "google.com";
  return { GoogleAuthProvider, linkWithPopup: jest.fn() };
});
jest.mock("../firebase", () => ({ auth: { currentUser: null } }));
jest.mock("react-i18next", () => ({ useTranslation: () => ({ t: (_key, fallback) => fallback }) }));

const user = { uid: "test-falowen-uid", providerData: [{ providerId: "password" }] };
beforeEach(() => {
  jest.clearAllMocks();
  auth.currentUser = user;
});

test("links Google to the existing signed-in UID and shows the new connection", async () => {
  linkWithPopup.mockResolvedValueOnce({ user });
  render(<GoogleAccountPanel user={user} />);
  fireEvent.click(screen.getByRole("button", { name: "Connect Google" }));
  expect(linkWithPopup).toHaveBeenCalledWith(user, GoogleAuthProvider.mock.results[0].value);
  expect(await screen.findByText("Connected")).toBeTruthy();
  expect(screen.queryByRole("button", { name: "Connect Google" })).toBeNull();
});

test("shows an existing Google provider without opening OAuth", () => {
  render(<GoogleAccountPanel user={{ ...user, providerData: [{ providerId: "google.com" }] }} />);
  expect(screen.getByText("Connected")).toBeTruthy();
  expect(linkWithPopup).not.toHaveBeenCalled();
});

test("does not link when the active auth session belongs to another UID", () => {
  auth.currentUser = { uid: "different-uid" };
  render(<GoogleAccountPanel user={user} />);
  fireEvent.click(screen.getByRole("button", { name: "Connect Google" }));
  expect(screen.getByRole("status").textContent).toMatch(/Sign in again/);
  expect(linkWithPopup).not.toHaveBeenCalled();
});

test("an already-owned Google credential is rejected without a transfer or sign-in", async () => {
  linkWithPopup.mockRejectedValueOnce({ code: "auth/credential-already-in-use" });
  render(<GoogleAccountPanel user={user} />);
  fireEvent.click(screen.getByRole("button", { name: "Connect Google" }));
  expect((await screen.findByRole("status")).textContent).toMatch(/already associated/);
  expect(linkWithPopup).toHaveBeenCalledTimes(1);
  expect(screen.queryByText("Connected")).toBeNull();
  expect(screen.getByRole("button", { name: "Connect Google" }).disabled).toBe(false);
});

test("closing Google OAuth leaves the existing account unchanged", async () => {
  linkWithPopup.mockRejectedValueOnce({ code: "auth/popup-closed-by-user" });
  render(<GoogleAccountPanel user={user} />);
  fireEvent.click(screen.getByRole("button", { name: "Connect Google" }));
  await waitFor(() => expect(screen.getByRole("button", { name: "Connect Google" }).disabled).toBe(false));
  expect(screen.queryByRole("status")).toBeNull();
});
