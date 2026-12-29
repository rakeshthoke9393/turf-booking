import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cleanSupabaseKey, cleanSupabaseUrl } from "@/lib/supabase-env.mjs";

export type Turf = {
  id: string; name: string; address: string; area: string; city: string; map_url: string | null; description: string | null;
  owner_phone: string; opening_hour: number; closing_hour: number; slot_hours: number; price_per_slot: number;
  active: boolean; slot_prices: Record<string, number>; closed_slots: number[];
};
export type Booking = {
  id: string; turf_id: string; date: string; start_hour: number; team_name: string; phone: string;
  status: "pending" | "confirmed" | "blocked" | "cancelled"; price: number; created_at: string;
  payment_method: "at_turf" | "online"; payment_status: "unpaid" | "paid";
  razorpay_order_id: string | null; razorpay_payment_id: string | null;
};

// A time the owner switched off for one day is a "blocked" row with this note. Any other note is a phone booking.
export const CLOSED_NOTE = "Blocked by owner";

// A booking waiting for online payment holds its slot for this long.
export const PENDING_MINUTES = 15;

export function db() {
  const url = cleanSupabaseUrl(process.env.SUPABASE_URL), key = cleanSupabaseKey(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set");
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function getTurf(id: string): Promise<Turf | null> {
  const { data, error } = await db().from("turfs").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  return data as Turf | null;
}

export async function listTurfs(opts: { activeOnly?: boolean } = {}): Promise<Turf[]> {
  let q = db().from("turfs").select("*").order("name");
  if (opts.activeOnly) q = q.eq("active", true);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as Turf[];
}

export function isStalePending(b: Pick<Booking, "status" | "created_at">, now = Date.now()) {
  return b.status === "pending" && now - new Date(b.created_at).getTime() > PENDING_MINUTES * 60_000;
}

// Bookings that take a slot: confirmed, blocked, and pending ones that have not expired.
// Pass a turf id, or null for all turfs.
export async function activeBookings(turfId: string | null, date: string): Promise<Booking[]> {
  let q = db().from("bookings").select("*").eq("date", date).neq("status", "cancelled").order("start_hour");
  if (turfId) q = q.eq("turf_id", turfId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return ((data ?? []) as Booking[]).filter((b) => !isStalePending(b));
}

// Free a slot held by an expired online payment, so someone else can book it.
export async function releaseStalePending(turfId: string, date: string, start: number) {
  const cutoff = new Date(Date.now() - PENDING_MINUTES * 60_000).toISOString();
  await db().from("bookings").update({ status: "cancelled" })
    .eq("turf_id", turfId).eq("date", date).eq("start_hour", start).eq("status", "pending").lt("created_at", cutoff);
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const { data, error } = await db().from("settings").select("value").eq("key", key).maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.value as T) ?? fallback;
}
export async function setSetting(key: string, value: unknown) {
  const { error } = await db().from("settings").upsert({ key, value, updated_at: new Date().toISOString() });
  if (error) throw new Error(error.message);
}
