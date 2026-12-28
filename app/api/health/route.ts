import { getAppInfo } from "@/lib/app-info";
import { db } from "@/lib/db";
import { onlineReady, paymentSettings } from "@/lib/payments";
import { cleanSupabaseKey, cleanSupabaseUrl, explainDbError, keyKind } from "@/lib/supabase-env.mjs";

export const dynamic = "force-dynamic";

// Setup check: open /api/health after deploying. Shows yes/no answers and a fixed hint, never data or keys.
export async function GET() {
  const url = cleanSupabaseUrl(process.env.SUPABASE_URL), key = cleanSupabaseKey(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const out = { ok: false, problem: "", env: Boolean(url && key), database: false, customer_tables: false, admin_password: Boolean(process.env.OWNER_PASSWORD), contact_details: false, online_payment: false };
  if (!url) out.problem = "SUPABASE_URL is missing or not a web address.";
  else if (!key) out.problem = "SUPABASE_SERVICE_ROLE_KEY is missing.";
  else if (keyKind(key) === "public") out.problem = "SUPABASE_SERVICE_ROLE_KEY holds the public key. Use the Secret key (sb_secret_…) instead.";
  else {
    try {
      const check = async (t: string, col: string) => {
        const { error } = await db().from(t).select(col).limit(1);
        if (error) { console.error("health", t, error.code, error.message); out.problem ||= explainDbError(error); }
        return !error;
      };
      out.database = (await check("turfs", "id")) && (await check("bookings", "id")) && (await check("settings", "key"));
      if (out.database) {
        out.customer_tables = (await check("customers", "id")) && (await check("customer_sessions", "token_hash")) && (await check("login_attempts", "id")) && (await check("bookings", "customer_id"));
        const info = await getAppInfo();
        out.contact_details = Boolean(info.email || info.phone);
        out.online_payment = onlineReady(await paymentSettings());
      }
    } catch (e) { console.error(e); out.problem ||= explainDbError(e); }
  }
  if (!out.problem && !out.admin_password) out.problem = "OWNER_PASSWORD is missing.";
  out.ok = out.env && out.database && out.customer_tables && out.admin_password;
  return Response.json(out, { status: out.ok ? 200 : 503 });
}
