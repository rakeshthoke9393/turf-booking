import "server-only";
import { headers } from "next/headers";
import { db, setSetting } from "@/lib/db";
import { checkResetToken, makeResetToken, readResetToken, RESET_HOURS } from "@/lib/reset-token.mjs";

// There is no SMS or email service. A player asks for help, the owner sees it in the Players tab and sends
// the link on WhatsApp to the number of the account, so only the holder of that number gets it.

const PREFIX = "password_reset:"; // one row in the settings table for each player who is waiting
const KEEP_DAYS = 7;
const secret = () => process.env.SUPABASE_SERVICE_ROLE_KEY || "";
const oldest = () => new Date(Date.now() - KEEP_DAYS * 86_400_000).toISOString();

export async function askForReset(phone: string) {
  const { error: e } = await db().from("settings").delete().like("key", `${PREFIX}%`).lt("updated_at", oldest());
  if (e) throw new Error(e.message);
  const { data, error } = await db().from("customers").select("id").eq("phone", phone).maybeSingle();
  if (error) throw new Error(error.message);
  if (data) await setSetting(PREFIX + data.id, {});
}

export async function clearResetRequest(customerId: string) {
  const { error } = await db().from("settings").delete().eq("key", PREFIX + customerId);
  if (error) throw new Error(error.message);
}

// Ids of the players who are waiting for a link, oldest first.
export async function waitingForReset(): Promise<string[]> {
  const { data, error } = await db().from("settings").select("key").like("key", `${PREFIX}%`).gte("updated_at", oldest()).order("updated_at").limit(50);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => String(r.key).slice(PREFIX.length));
}

type WithHash = { id: string; name: string; phone: string; password_hash: string };

// Opens WhatsApp with the message ready, addressed to the player's own number.
export async function resetWhatsAppLink(c: WithHash) {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host");
  const link = `${h.get("x-forwarded-proto") || "https"}://${host}/account/reset?t=${makeResetToken(secret(), c.id, c.password_hash)}`;
  const msg = `Hi ${c.name}, tap this link to make a new BookMyTurf password:\n${link}\n\nIt works once, for ${RESET_HOURS} hours. Do not share it with anyone.`;
  return `https://wa.me/${c.phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;
}

// The account a reset link belongs to, or null when the link is wrong, old or already used.
export async function customerForReset(token: unknown): Promise<WithHash | null> {
  const t = readResetToken(token);
  if (!t) return null;
  const { data, error } = await db().from("customers").select("id,name,phone,password_hash").eq("id", t.id).maybeSingle();
  if (error) throw new Error(error.message);
  return data && checkResetToken(secret(), token, data.password_hash) ? (data as WithHash) : null;
}
