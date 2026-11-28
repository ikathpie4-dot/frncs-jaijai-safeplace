const fs = require("fs");
const path = require("path");
const { getAuthenticatedSession } = require("../_auth");

const DATA_FILE = path.join(process.cwd(), ".journal-store.json");

function getSupabaseServerConfig() {
  const url = (process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return { url, key, enabled: Boolean(url && key) };
}

async function readAllFromSupabase(cfg) {
  const res = await fetch(`${cfg.url}/rest/v1/shared_journal_kv?select=key,value`, {
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`
    }
  });
  if (!res.ok) throw new Error(`Supabase read failed: ${res.status}`);
  const rows = await res.json();
  const out = {};
  (rows || []).forEach((r) => { out[r.key] = r.value; });
  return out;
}

async function upsertToSupabase(cfg, key, value, userId) {
  const res = await fetch(`${cfg.url}/rest/v1/shared_journal_kv`, {
    method: "POST",
    headers: {
      apikey: cfg.key,
      Authorization: `Bearer ${cfg.key}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates"
    },
    body: JSON.stringify({
      key,
      value,
      updated_by: userId,
      updated_at: new Date().toISOString()
    })
  });
  if (!res.ok) throw new Error(`Supabase write failed: ${res.status}`);
}

module.exports = async function handler(req, res) {
  const session = getAuthenticatedSession(req);
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");

  if (!session) {
    res.statusCode = 401;
    res.end(JSON.stringify({ error: "Unauthorized. Sign in with an authorized Discord account." }));
    return;
  }

  const sb = getSupabaseServerConfig();

  if (req.method === "GET") {
    try {
      if (sb.enabled) {
        const data = await readAllFromSupabase(sb);
        res.statusCode = 200;
        res.end(JSON.stringify(data));
        return;
      }
      const raw = fs.existsSync(DATA_FILE) ? fs.readFileSync(DATA_FILE, "utf8") : "{}";
      res.statusCode = 200;
      res.end(raw);
    } catch (err) {
      res.statusCode = 500;
      res.end(JSON.stringify({ error: "Failed to load journal data." }));
    }
    return;
  }

  if (req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", async () => {
      try {
        const parsed = JSON.parse(body || "{}");
        if (sb.enabled) {
          if (parsed.key && "value" in parsed) {
            await upsertToSupabase(sb, String(parsed.key), parsed.value, session.id);
          } else {
            for (const [k, v] of Object.entries(parsed)) {
              await upsertToSupabase(sb, k, v, session.id);
            }
          }
          res.statusCode = 200;
          res.end(JSON.stringify({ ok: true, storage: "supabase" }));
          return;
        }
        const existing = fs.existsSync(DATA_FILE) ? JSON.parse(fs.readFileSync(DATA_FILE, "utf8") || "{}") : {};
        if (parsed.key && "value" in parsed) {
          existing[String(parsed.key)] = parsed.value;
        } else {
          Object.assign(existing, parsed);
        }
        fs.writeFileSync(DATA_FILE, JSON.stringify(existing, null, 2));
        res.statusCode = 200;
        res.end(JSON.stringify({ ok: true, storage: "local" }));
      } catch (err) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: "Invalid request or storage error." }));
      }
    });
    return;
  }

  res.statusCode = 405;
  res.end(JSON.stringify({ error: "Method not allowed." }));
};
