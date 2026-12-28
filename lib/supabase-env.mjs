// Forgiving reading of hand-typed Supabase settings, and plain words for what is wrong with them.

const strip = (v) => String(v || "").trim().replace(/^(["'])(.*)\1$/, "$2").trim();

// Accepts the project URL with small mistakes, or the address of the project's dashboard page.
export function cleanSupabaseUrl(input) {
  let s = strip(input);
  if (!s) return "";
  if (!/^https?:\/\//i.test(s)) s = /^[a-z0-9]{20}$/.test(s) ? `https://${s}.supabase.co` : "https://" + s;
  let u;
  try { u = new URL(s); } catch { return ""; }
  const ref = /^(?:www\.)?supabase\.com$/.test(u.hostname) && u.pathname.match(/\/project\/([a-z0-9]+)/)?.[1];
  return ref ? `https://${ref}.supabase.co` : u.origin;
}
export const cleanSupabaseKey = (v) => strip(v);

// "secret", "public" (the wrong key: it cannot read our tables) or "unknown".
export function keyKind(key) {
  if (key.startsWith("sb_secret_")) return "secret";
  if (key.startsWith("sb_publishable_")) return "public";
  try {
    const role = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString()).role;
    return role === "service_role" ? "secret" : role === "anon" ? "public" : "unknown";
  } catch { return "unknown"; }
}

// A fixed sentence per cause. Never includes the key, the address or the raw error.
export function explainDbError(error) {
  const m = `${error?.code || ""} ${error?.message || ""}`;
  if (/fetch failed|ENOTFOUND|ECONN/i.test(m)) return "Database address did not answer. Check SUPABASE_URL, and that the Supabase project is not paused.";
  if (/invalid api key|jwt|no api key|unregistered/i.test(m)) return "SUPABASE_SERVICE_ROLE_KEY is wrong. Copy the Secret key again from the same Supabase project.";
  if (/PGRST205|42P01|42703|PGRST204|schema cache|does not exist/i.test(m)) return "Tables are missing or old. Run supabase/schema.sql in the Supabase SQL Editor.";
  if (/42501|permission denied/i.test(m)) return "The database does not let the key use the tables. Run supabase/schema.sql in the Supabase SQL Editor, and check that the key is the Secret key.";
  return "Unknown database error. See the Vercel logs.";
}
