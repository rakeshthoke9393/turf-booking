import "server-only";
import { headers } from "next/headers";
import { db } from "@/lib/db";

const WINDOW_MINUTES = 15;

export async function clientIp() {
  return ((await headers()).get("x-forwarded-for") || "").split(",")[0].trim() || "unknown";
}
// True when a key (a phone number or an IP address) already used all its tries in the last 15 minutes.
export async function tooMany(key: string, max: number) {
  const since = new Date(Date.now() - WINDOW_MINUTES * 60_000).toISOString();
  const { count, error } = await db().from("login_attempts").select("id", { count: "exact", head: true }).eq("key", key).gte("at", since);
  if (error) throw new Error("login_attempts: " + (error.message || "run supabase/schema.sql again"));
  return (count ?? 0) >= max;
}
export async function recordAttempt(...keys: string[]) {
  const { error } = await db().from("login_attempts").insert(keys.map((key) => ({ key })));
  if (error) throw new Error(error.message);
  // Old rows are not needed. They hold IP addresses, so do not keep them.
  await db().from("login_attempts").delete().lt("at", new Date(Date.now() - 86_400_000).toISOString());
}
