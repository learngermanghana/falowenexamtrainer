import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import GeminiConnectPage from "./GeminiConnectPage";

const request = {
  response_type: "code", client_id: "falowen-gemini-test-client", state: "preview-test",
  redirect_uri: "https://oauth-redirect-test.googleusercontent.com/r/test-app",
  code_challenge: "x".repeat(43), code_challenge_method: "S256", scope: "falowen:read",
  resource: "https://www.falowen.app/api/gemini/mcp",
};
const props = (overrides = {}) => ({
  user: { email: "synthetic@example.org", getIdToken: jest.fn().mockResolvedValue("fake-firebase-token") },
  search: "?" + new URLSearchParams({ ...request, ...overrides }).toString(),
});

test.each([
  { redirect_uri: "https://oauth-redirect-test.googleusercontent.com.example.org/r/fake" },
  { scope: "falowen:read falowen:practice:write" },
  { code_challenge_method: "plain" },
])("rejects bad Gemini consent parameters: %j", (overrides) => {
  render(<GeminiConnectPage {...props(overrides)} />);
  expect(screen.getByRole("alert")).toHaveTextContent("incomplete");
  expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

test("requires a click to approve and rejects a different Google callback", async () => {
  const original = global.fetch;
  global.fetch = jest.fn().mockResolvedValue({
    ok: true, json: async () => ({ redirectUrl: request.redirect_uri + "-other?state=preview-test" }),
  });
  try {
    render(<GeminiConnectPage {...props()} />);
    expect(global.fetch).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Allow read-only access" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("expected Google callback"));
    const [endpoint, options] = global.fetch.mock.calls[0];
    expect(endpoint).toBe("/api/gemini/approve");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({ ...request, idToken: "fake-firebase-token" });
  } finally {
    global.fetch = original;
  }
});
