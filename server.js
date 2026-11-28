const http = require("http");
const fs = require("fs");
const path = require("path");
const { getAuthenticatedSession } = require("./api/_auth");

const ROOT = __dirname;
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || "127.0.0.1";

(function loadDotEnv() {
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) return;
  fs.readFileSync(envPath, "utf8").split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) return;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) return;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    if (!(key in process.env)) process.env[key] = val;
  });
})();

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml"
};

const apiRoutes = {
  "/api/auth/login": require("./api/auth/login"),
  "/api/auth/callback": require("./api/auth/callback"),
  "/api/auth/me": require("./api/auth/me"),
  "/api/auth/logout": require("./api/auth/logout"),
  "/api/journal/data": require("./api/journal/data"),
  "/api/gate": require("./api/gate")
};

function sendFile(res, filePath, cacheControl = "private, no-store") {
  if (!fs.existsSync(filePath)) {
    res.statusCode = 404;
    res.end("Not found");
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.statusCode = 200;
  res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
  res.setHeader("Cache-Control", cacheControl);
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host || HOST}`);
  const pathname = decodeURIComponent(urlObj.pathname);

  if (apiRoutes[pathname]) {
    try {
      await apiRoutes[pathname](req, res);
    } catch {
      res.statusCode = 500;
      res.setHeader("Content-Type", "application/json");
      res.end(JSON.stringify({ error: "Internal server error" }));
    }
    return;
  }

  // Protect everything under /journal
  if (pathname === "/journal" || pathname.startsWith("/journal/")) {
    const session = getAuthenticatedSession(req);
    if (!session) {
      if (pathname === "/journal" || pathname === "/journal/" || pathname === "/journal/index.html") {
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
    const rel = pathname === "/journal" || pathname === "/journal/" ? "private_journal/index.html" : "private_journal/" + pathname.replace(/^\/journal\//, "");
    const resolved = path.resolve(ROOT, rel);
    if (!resolved.startsWith(path.join(ROOT, "private_journal"))) {
      res.statusCode = 403;
      res.end("Forbidden");
      return;
    }
    sendFile(res, resolved);
    return;
  }

  // Public entrance: frncs-wooty root files
  const targetRel = pathname === "/" ? "index.html" : pathname.replace(/^\/+/, "");
  const resolved = path.resolve(ROOT, targetRel);
  if (!resolved.startsWith(ROOT) || targetRel.startsWith("api/") || targetRel.startsWith(".env") || targetRel === "server.js") {
    res.statusCode = 403;
    res.end("Forbidden");
    return;
  }

  sendFile(res, resolved);
});

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    console.log(`Safe Space (frncs-wooty + journal) listening on http://${HOST}:${PORT}`);
  });
}

module.exports = server;

