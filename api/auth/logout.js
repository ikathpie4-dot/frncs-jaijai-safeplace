const { SESSION_COOKIE, serializeCookie } = require("../_auth");

module.exports = function handler(req, res) {
  res.setHeader("Set-Cookie", serializeCookie(SESSION_COOKIE, "", 0, req));
  res.setHeader("Content-Type", "application/json");
  res.statusCode = 200;
  res.end(JSON.stringify({ ok: true }));
};

