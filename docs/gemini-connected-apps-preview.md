# Falowen for Gemini: private preview

Falowen uses Google's **remote MCP server** path, not Android AppFunctions. This change does not require a new Android app bundle, a Gemini API key, or a new Google Cloud service. The private preview application and the live integration's review and publication are separate.

## Connection details

- MCP URL: `https://www.falowen.app/api/gemini/mcp`
- OAuth issuer: `https://www.falowen.app/api/gemini`
- Resource discovery: `https://www.falowen.app/.well-known/oauth-protected-resource/api/gemini/mcp`
- Authorization: `https://www.falowen.app/api/gemini/authorize`
- Token exchange: `https://www.falowen.app/api/gemini/token`
- Revocation: `https://www.falowen.app/api/gemini/revoke`
- Authorization: user-delegated, authorization code with S256 PKCE, `falowen:read`.
- Client registration: select **Pre-registered** in Google Connected Console. Use the manual client ID and secret fields in Gemini developer settings if available. This server intentionally does not advertise Dynamic Client Registration; do not assume automatic registration will work.

## Enable a reviewer environment only

By default the connector returns 404. Use these server-side configuration values, not frontend variables or files:

- `GEMINI_MCP_ENABLED=true`
- `GEMINI_MCP_CLIENT_ID`: `falowen-gemini-` followed by a unique 8–80 character suffix.
- `GEMINI_MCP_CLIENT_SECRET`: a unique random 32–128 character base64url secret. Enter it in Google Connected Console and the server's secret settings only.
- `GEMINI_MCP_REDIRECT_URIS`: comma-separated exact app-specific Google redirect URLs from the Console. No wildcard redirects.
- `GEMINI_MCP_TEST_UIDS`: comma-separated Firebase UIDs for synthetic reviewer students with verified emails and eligible German enrollment.

No Google client ID, secret, or redirect URL in this repository is a production credential. Support for separate staging origins is not included; the metadata and token audience intentionally use the exact Falowen host above. Keep this flag off, or restrict the existing public host to synthetic users for approved preview testing. Use Google's exact domain verification file only once issued. Do not copy real student profiles or use an administrator as a reviewer.

## Test and review

1. Confirm the Console accepts the pre-registered client and fetches the protected resource metadata. An unauthenticated MCP POST returns 401 with the exact discovery link. GET and DELETE return 405 for the stateless endpoint.
2. In Gemini Developer Mode or a Google Connected Console test environment, connect a synthetic reviewer account, grant read-only access and confirm the browser returns to its exact Google callback.
3. Ask Gemini to read the test user's German level and work through an enrolled lesson. Verify the result is tied to the right level and that another level, unknown tool, and a write request are refused. Check that token refresh and disconnect behave correctly.
4. Review the app card, domain verification, privacy information and any Google feedback before requesting publication. Do not call it approved until Google confirms.

The three tools expose only the German level, permitted learner-facing lessons and practice guidance. No grades, payment information, draft text, hidden assessment keys, writes, or ChatGPT/Claude credentials are exposed.

- [Google MCP developer guide](https://developers.google.com/connected-apps/mcp)
- [Google OAuth guide](https://developers.google.com/connected-apps/mcp/oauth)
- [Connected Console onboarding](https://developers.google.com/connected-apps/gpc/perform-the-steps)
