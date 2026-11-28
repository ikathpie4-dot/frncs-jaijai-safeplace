const {
  SESSION_COOKIE,
  STATE_COOKIE,
  SESSION_TTL_SEC,
  parseCookies,
  verifyToken,
  signPayload,
  serializeCookie,
  isAuthorizedUserId
} = require("../_auth");

module.exports = async function handler(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || "127.0.0.1"}`);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");

  if (oauthError) {
    res.statusCode = 302;
    res.setHeader("Location", "/?auth_error=cancelled");
    res.end();
    return;
  }

  const cookies = parseCookies(req);
  const savedState = verifyToken(cookies[STATE_COOKIE]);
  if (!code || !state || !savedState || savedState.state !== state) {
    res.statusCode = 403;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Invalid or expired OAuth state." }));
    return;
  }

  const clientId = process.env.DISCORD_CLIENT_ID;
  const clientSecret = process.env.DISCORD_CLIENT_SECRET;
  const redirectUri = process.env.DISCORD_REDIRECT_URI;

  try {
    const tokenRes = await fetch("https://discord.com/api/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: "authorization_code",
        code,
        redirect_uri: redirectUri
      })
    });

    if (!tokenRes.ok) {
      res.statusCode = 401;
      res.setHeader("Location", "/?auth_error=token_exchange_failed");
      res.end();
      return;
    }

    const tokenData = await tokenRes.json();
    const userRes = await fetch("https://discord.com/api/users/@me", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });

    if (!userRes.ok) {
      res.statusCode = 401;
      res.setHeader("Location", "/?auth_error=user_fetch_failed");
      res.end();
      return;
    }

    const user = await userRes.json();

    // Enforce two-person server-side allowlist
    if (!isAuthorizedUserId(user.id)) {
      res.setHeader("Set-Cookie", [
        serializeCookie(STATE_COOKIE, "", 0, req),
        serializeCookie(SESSION_COOKIE, "", 0, req)
      ]);
      res.statusCode = 302;
      res.setHeader("Location", "/?denied=1");
      res.end();
      return;
    }

    const avatarUrl = user.avatar
      ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${user.avatar.startsWith("a_") ? "gif" : "png"}?size=256`
      : `https://cdn.discordapp.com/embed/avatars/${Number(user.discriminator || 0) % 5}.png`;

    const sessionToken = signPayload({
      id: user.id,
      username: user.username,
      global_name: user.global_name || user.username,
      avatar: avatarUrl,
      exp: Date.now() + SESSION_TTL_SEC * 1000
    });

    res.setHeader("Set-Cookie", [
      serializeCookie(STATE_COOKIE, "", 0, req),
      serializeCookie(SESSION_COOKIE, sessionToken, SESSION_TTL_SEC, req)
    ]);
    res.statusCode = 302;
    res.setHeader("Location", "/journal/?welcome=1");
    res.end();
  } catch (err) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Authentication failed." }));
  }
};

