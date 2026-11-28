const fs = require("fs");
const path = require("path");
const { getAuthenticatedSession } = require("./_auth");

const JOURNAL_ROOT = path.join(__dirname, "..", "private_journal");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".json": "application/json; charset=utf-8"
};

module.exports = function handler(req, res) {
  const url = new URL(req.url, `https://${req.headers.host || "localhost"}`);
  const asset = url.searchParams.get("asset") || "index.html";
  const session = getAuthenticatedSession(req);

  if (!session) {
    if (asset === "index.html" || asset === "") {
      res.statusCode = 302;
      res.setHeader("Location", "/?denied=1");
      res.end();
      return;
    }
    res.statusCode = 401;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "Unauthorized" }));
    return;
  }

  const safeName = asset.replace(/^\/+/, "");
  const target = path.resolve(JOURNAL_ROOT, safeName);
  if (!target.startsWith(JOURNAL_ROOT) || !fs.existsSync(target)) {
    res.statusCode = 404;
    res.end("Not found");
    return;
  }

  const ext = path.extname(target).toLowerCase();
  res.statusCode = 200;
  res.setHeader("Content-Type", MIME[ext] || "application/octet-stream");
  res.setHeader("Cache-Control", "private, no-store");
  fs.createReadStream(target).pipe(res);
};

