const crypto = require("node:crypto");

const GOOGLE_REDIRECT = /^https:\/\/oauth-redirect(?:-sandbox|-test)?\.googleusercontent\.com\/[ra]\/[A-Za-z0-9_-]+$/;

function geminiCompanionConfig(env = process.env) {
  const clientId = String(env.GEMINI_MCP_CLIENT_ID || "").trim();
  const clientSecret = String(env.GEMINI_MCP_CLIENT_SECRET || "").trim();
  const redirectUris = String(env.GEMINI_MCP_REDIRECT_URIS || "").split(",").map(item => item.trim()).filter(Boolean);
  const testerUids = new Set(String(env.GEMINI_MCP_TEST_UIDS || "").split(",").map(item => item.trim()).filter(Boolean));
  // Pre-registered confidential client. Never accept an unregistered URI, even on a Google host.
  const enabled = env.GEMINI_MCP_ENABLED === "true" &&
    /^falowen-gemini-[A-Za-z0-9_-]{8,80}$/.test(clientId) &&
    /^[A-Za-z0-9_-]{32,128}$/.test(clientSecret) &&
    redirectUris.length > 0 && redirectUris.every(uri => GOOGLE_REDIRECT.test(uri)) && testerUids.size > 0;
  const equal = (a, b) => crypto.timingSafeEqual(
    crypto.createHash("sha256").update(a).digest(), crypto.createHash("sha256").update(b).digest());
  return {
    enabled, clientId,
    acceptsRedirect: uri => enabled && redirectUris.includes(uri),
    acceptsUser: uid => enabled && testerUids.has(uid),
    authenticatesClient(req) {
      if (!enabled) return false;
      const auth = req.headers.authorization;
      let id = req.body?.client_id;
      let secret = req.body?.client_secret;
      if (auth !== undefined) {
        const encoded = /^Basic ([A-Za-z0-9+/]+={0,2})$/i.exec(auth)?.[1];
        if (!encoded || encoded.length > 512 || secret !== undefined) return false;
        const decoded = Buffer.from(encoded, "base64").toString("utf8");
        const boundary = decoded.indexOf(":");
        if (boundary < 1) return false;
        const basicId = decoded.slice(0, boundary);
        if (id !== undefined && id !== basicId) return false;
        id = basicId;
        secret = decoded.slice(boundary + 1);
      }
      return id === clientId && typeof secret === "string" && secret.length <= 128 && equal(secret, clientSecret);
    },
  };
}
module.exports = { geminiCompanionConfig };
