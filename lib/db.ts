import "server-only";
import { createClient } from "@supabase/supabase-js";

export type Turf = {
  id: string; name: string; address: string; city: string; map_url: string | null;
  owner_phone: string; opening_hour: number; closing_hour: number; slot_hours: number; price_per_slot: number;
};
export type Booking = {
  id: string; turf_id: string; date: string; start_hour: number; team_name: string;
  phone: string; status: "confirmed" | "blocked" | "cancelled"; price: number; created_at: string;
};

export function db() {
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set");
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function getTurf(): Promise<Turf> {
  const { data, error } = await db().from("turfs").select("*").eq("id", process.env.TURF_ID || "shaurya-bhumi").single();
  if (error || !data) throw new Error("Turf not found: " + (error?.message ?? ""));
  return data as Turf;
}

export async function activeBookings(turfId: string, date: string): Promise<Booking[]> {
  const { data, error } = await db().from("bookings").select("*")
    .eq("turf_id", turfId).eq("date", date).neq("status", "cancelled").order("start_hour");
  if (error) throw new Error(error.message);
  return (data ?? []) as Booking[];
}
