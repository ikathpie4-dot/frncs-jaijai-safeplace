const crypto = require("crypto");
const { STATE_COOKIE, signPayload, serializeCookie } = require("../_auth");

module.exports = function handler(req, res) {
  const clientId = process.env.DISCORD_CLIENT_ID;
  const redirectUri = process.env.DISCORD_REDIRECT_URI;
  if (!clientId || !redirectUri || !process.env.SESSION_SECRET) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Discord OAuth environment variables are not configured." }));
    return;
  }

  const state = crypto.randomBytes(24).toString("hex");
  const stateToken = signPayload({ state, exp: Date.now() + 10 * 60 * 1000 });
  res.setHeader("Set-Cookie", serializeCookie(STATE_COOKIE, stateToken, 600, req));

  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: redirectUri,
    scope: "identify",
    state,
    prompt: "consent"
  });

  res.statusCode = 302;
  res.setHeader("Location", `https://discord.com/oauth2/authorize?${params.toString()}`);
  res.end();
};

