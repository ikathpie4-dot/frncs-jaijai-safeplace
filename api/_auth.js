const crypto = require("crypto");

const SESSION_COOKIE = "safe_space_session";
const STATE_COOKIE = "safe_space_oauth_state";
const SESSION_TTL_SEC = 60 * 60 * 24 * 7; // 7 days

function getSessionSecret() {
  return process.env.SESSION_SECRET || "";
}

function getAllowlist() {
  const raw = process.env.AUTHORIZED_DISCORD_USER_IDS || "";
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function isAuthorizedUserId(userId) {
  if (!userId) return false;
  const allowlist = getAllowlist();
  return allowlist.includes(String(userId));
}

function parseCookies(req) {
  const header = (req.headers && req.headers.cookie) || "";
  const out = {};
  header.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx <= 0) return;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  });
  return out;
}

function signPayload(payloadObj) {
  const secret = getSessionSecret();
  if (!secret) throw new Error("SESSION_SECRET is not configured.");
  const data = Buffer.from(JSON.stringify(payloadObj)).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token) {
  const secret = getSessionSecret();
  if (!secret || !token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto.createHmac("sha256", secret).update(data).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

function isHttpsRequest(req) {
  const proto = req.headers && req.headers["x-forwarded-proto"];
  const host = (req.headers && req.headers.host) || "";
  if (host.startsWith("127.0.0.1") || host.startsWith("localhost")) return false;
  return proto === "https" || Boolean(req.socket && req.socket.encrypted);
}

function serializeCookie(name, value, maxAgeSec, req) {
  const parts = [
    `${name}=${encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSec}`
  ];
  if (isHttpsRequest(req)) parts.push("Secure");
  return parts.join("; ");
}

function getAuthenticatedSession(req) {
  const cookies = parseCookies(req);
  const session = verifyToken(cookies[SESSION_COOKIE]);
  if (!session || !session.id) return null;
  if (!isAuthorizedUserId(session.id)) return null;
  return session;
}

module.exports = {
  SESSION_COOKIE,
  STATE_COOKIE,
  SESSION_TTL_SEC,
  getAllowlist,
  isAuthorizedUserId,
  parseCookies,
  signPayload,
  verifyToken,
  serializeCookie,
  getAuthenticatedSession
};

