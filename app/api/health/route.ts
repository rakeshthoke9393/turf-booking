import { getAppInfo } from "@/lib/app-info";
import { db } from "@/lib/db";
import { onlineReady, paymentSettings } from "@/lib/payments";

export const dynamic = "force-dynamic";

// Setup check: open /api/health after deploying. Shows only yes/no answers, never data or keys.
export async function GET() {
  const out = { ok: false, env: false, database: false, customer_tables: false, admin_password: Boolean(process.env.OWNER_PASSWORD), contact_details: false, online_payment: false };
  out.env = Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (out.env) {
    try {
      const has = async (t: string, col: string) => !(await db().from(t).select(col).limit(1)).error;
      out.database = await has("turfs", "id");
      out.customer_tables = (await has("customers", "id")) && (await has("customer_sessions", "token_hash")) && (await has("login_attempts", "id")) && (await has("bookings", "customer_id"));
      if (out.database) {
        const info = await getAppInfo();
        out.contact_details = Boolean(info.email || info.phone);
        out.online_payment = onlineReady(await paymentSettings());
      }
    } catch (e) { console.error(e); }
  }
  out.ok = out.env && out.database && out.customer_tables && out.admin_password;
  return Response.json(out, { status: out.ok ? 200 : 503 });
}
