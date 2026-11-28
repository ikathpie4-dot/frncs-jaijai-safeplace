const fs = require("fs");
const path = require("path");
const { getAuthenticatedSession } = require("../_auth");

const DATA_FILE = path.join(process.cwd(), ".journal-store.json");

module.exports = async function handler(req, res) {
  const session = getAuthenticatedSession(req);
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");

  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: "Unauthorized. Sign in with an authorized Discord account." }));
    return;
  }

  if (req.method === "GET") {
    try {
      const raw = fs.existsSync(DATA_FILE) ? fs.readFileSync(DATA_FILE, "utf8") : "{}";
      res.statusCode = 200;
      res.end(raw);
    } catch {
      res.statusCode = 200;
      res.end("{}");
    }
    return;
  }

  if (req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", () => {
      try {
        const parsed = JSON.parse(body || "{}");
        fs.writeFileSync(DATA_FILE, JSON.stringify({ ...parsed, updatedBy: session.id, updatedAt: new Date().toISOString() }, null, 2));
        res.statusCode = 200;
        res.end(JSON.stringify({ ok: true }));
      } catch {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: "Invalid JSON payload." }));
      }
    });
    return;
  }

  res.statusCode = 405;
  res.end(JSON.stringify({ error: "Method not allowed." }));
};

