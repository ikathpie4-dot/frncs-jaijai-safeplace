const { getAuthenticatedSession } = require("../_auth");

module.exports = function handler(req, res) {
  const session = getAuthenticatedSession(req);
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ authenticated: false, error: "Unauthorized" }));
    return;
  }
  res.statusCode = 200;
  res.end(JSON.stringify({
    authenticated: true,
    user: {
      id: session.id,
      username: session.username,
      global_name: session.global_name,
      avatar: session.avatar
    }
  }));
};

