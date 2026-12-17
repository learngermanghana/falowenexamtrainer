import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ClaudeConnectPage from "./ClaudeConnectPage";

const good = {
  response_type: "code",
  client_id: "https://claude.ai/oauth/mcp-oauth-client-metadata",
  redirect_uri: "https://claude.ai/api/mcp/auth_callback",
  code_challenge: "x".repeat(43), code_challenge_method: "S256",
  scope: "falowen:read", resource: "https://www.falowen.app/api/claude/mcp",
  state: "demo-test",
};
const propsFor = (changed = {}) => ({
  user: { email: "demo@example.com", getIdToken: jest.fn().mockResolvedValue("synthetic-firebase-token") },
  search: "?" + new URLSearchParams({ ...good, ...changed }).toString(),
});

test.each([
  { redirect_uri: "https://chatgpt.com/connector_platform_oauth_redirect" },
  { scope: "falowen:read falowen:practice:write" },
  { resource: "https://www.falowen.app/api/chatgpt/mcp" },
])("refuses a mismatched Claude approval request: %j", (changed) => {
  render(<ClaudeConnectPage {...propsFor(changed)} />);
  expect(screen.getByRole("alert")).toHaveTextContent("incomplete");
  expect(screen.queryByRole("button", { name: "Allow read-only access" })).not.toBeInTheDocument();
});

test("consent posts only to the Claude endpoint and refuses an unexpected callback", async () => {
  const original = global.fetch;
  global.fetch = jest.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ redirectUrl: "https://example.com/redirect?state=demo-test" }),
  });
  try {
    render(<ClaudeConnectPage {...propsFor()} />);
    fireEvent.click(screen.getByRole("button", { name: "Allow read-only access" }));
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("expected Claude callback"));
    expect(global.fetch).toHaveBeenCalledWith("/api/claude/approve", expect.objectContaining({
      method: "POST",
      body: JSON.stringify({ ...good, idToken: "synthetic-firebase-token" }),
    }));
  } finally { global.fetch = original; }
});

test("write permissions start off and only checked permissions are sent", async () => {
  const original = global.fetch;
  global.fetch = jest.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "Test response" }) });
  try {
    render(<ClaudeConnectPage {...propsFor({
      optional_permissions: "falowen:student:read falowen:practice:write falowen:drafts:write",
    })} />);
    const read = screen.getByRole("checkbox", { name: /other Falowen study tools/ });
    const practice = screen.getByRole("checkbox", { name: /practice notes/ });
    const draft = screen.getByRole("checkbox", { name: /writing drafts/ });
    expect(read).not.toBeChecked();
    expect(practice).toBeDisabled();
    fireEvent.click(read);
    fireEvent.click(practice);
    expect(draft).not.toBeChecked();
    fireEvent.click(screen.getByRole("button", { name: "Allow selected permissions" }));
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(JSON.parse(global.fetch.mock.calls[0][1].body).approvedPermissions).toEqual([
      "falowen:student:read", "falowen:practice:write",
    ]);
    await screen.findByText("Test response");
  } finally { global.fetch = original; }
});
