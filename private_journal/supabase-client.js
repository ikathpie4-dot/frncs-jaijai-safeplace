/* ============================================================================
   SAFE SPACE — Optional Supabase Integration & Upload Validation
   No credentials are hardcoded. Provide SUPABASE_URL and SUPABASE_ANON_KEY
   via localStorage or window.SAFE_SPACE_ENV when ready to connect a backend.
   ============================================================================ */

const ALLOWED_MEDIA_MIME = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "audio/mpeg"
]);

const MAX_MEDIA_BYTES = 25 * 1024 * 1024; // 25 MB

export function validateMediaFile(file) {
  if (!file) return { ok: false, reason: "No file selected." };
  if (!ALLOWED_MEDIA_MIME.has(file.type)) {
    return { ok: false, reason: `Unsupported file type: ${file.type || "unknown"}` };
  }
  if (file.size > MAX_MEDIA_BYTES) {
    return { ok: false, reason: "File exceeds the 25 MB upload limit." };
  }
  return { ok: true };
}

export function getSupabaseConfig() {
  const env = (typeof window !== "undefined" && window.SAFE_SPACE_ENV) || {};
  const url = env.SUPABASE_URL || (typeof localStorage !== "undefined" && localStorage.getItem("safe_space_sb_url")) || "";
  const anonKey = env.SUPABASE_ANON_KEY || (typeof localStorage !== "undefined" && localStorage.getItem("safe_space_sb_anon")) || "";
  return { url, anonKey, configured: Boolean(url && anonKey) };
}

