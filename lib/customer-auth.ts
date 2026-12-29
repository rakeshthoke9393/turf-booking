import "server-only";
import { cookies } from "next/headers";
import { createHash, randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { clearResetRequest } from "@/lib/password-reset";

export type Customer = { id: string; name: string; phone: string; created_at: string; last_login_at: string | null };
// Never select password_hash where it is not needed.
export const CUSTOMER_FIELDS = "id,name,phone,created_at,last_login_at";

const COOKIE = "customer_session";
const DAYS = 90;
const hash = (t: string) => createHash("sha256").update(t).digest("hex");

export async function currentCustomer(): Promise<Customer | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const { data, error } = await db().from("customer_sessions").select(`customers(${CUSTOMER_FIELDS})`)
    .eq("token_hash", hash(token)).gt("expires_at", new Date().toISOString()).maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.customers as unknown as Customer) ?? null;
}

export async function startSession(customerId: string) {
  const token = randomBytes(32).toString("hex");
  const now = new Date();
  await db().from("customer_sessions").delete().eq("customer_id", customerId).lt("expires_at", now.toISOString());
  const { error } = await db().from("customer_sessions").insert({ token_hash: hash(token), customer_id: customerId, expires_at: new Date(now.getTime() + DAYS * 86_400_000).toISOString() });
  if (error) throw new Error(error.message);
  await db().from("customers").update({ last_login_at: now.toISOString() }).eq("id", customerId);
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: DAYS * 86_400, path: "/" });
}

export async function endSession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db().from("customer_sessions").delete().eq("token_hash", hash(token));
  jar.delete(COOKIE);
}

// Delete an account: cancel coming bookings, remove name and phone from old ones, then remove the customer.
// Booking rows stay (without personal details) so the turf's payment records still add up.
export async function removeCustomer(id: string, today: string) {
  const steps = [
    () => db().from("bookings").update({ status: "cancelled" }).eq("customer_id", id).gte("date", today).in("status", ["pending", "confirmed"]),
    () => db().from("bookings").update({ team_name: "Deleted user", phone: "-" }).eq("customer_id", id),
    () => db().from("customers").delete().eq("id", id),
  ];
  await clearResetRequest(id);
  for (const step of steps) {
    const { error } = await step();
    if (error) throw new Error(error.message);
  }
}
