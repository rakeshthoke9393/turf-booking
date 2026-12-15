import "server-only";
import { db, getSetting, setSetting } from "@/lib/db";

// "at_turf": pay at the turf only. "online": must pay online. "both": team chooses.
export type PaymentMode = "at_turf" | "online" | "both";
export type PaymentSettings = { mode: PaymentMode; razorpay_key_id: string; razorpay_key_secret: string; razorpay_webhook_secret: string };

const EMPTY: PaymentSettings = { mode: "at_turf", razorpay_key_id: "", razorpay_key_secret: "", razorpay_webhook_secret: "" };

// Keys set as environment variables win over keys saved in the admin panel.
export async function paymentSettings(): Promise<PaymentSettings> {
  const s = { ...EMPTY, ...(await getSetting<Partial<PaymentSettings>>("payments", {})) };
  if (process.env.RAZORPAY_KEY_ID) s.razorpay_key_id = process.env.RAZORPAY_KEY_ID;
  if (process.env.RAZORPAY_KEY_SECRET) s.razorpay_key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (process.env.RAZORPAY_WEBHOOK_SECRET) s.razorpay_webhook_secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  return s;
}
export async function savePaymentSettings(s: PaymentSettings) {
  await setSetting("payments", s);
}
export function onlineReady(s: PaymentSettings) {
  return Boolean(s.razorpay_key_id && s.razorpay_key_secret);
}
// Which payment choices a team sees. Falls back to pay at turf if keys are missing.
export function paymentChoices(s: PaymentSettings): ("at_turf" | "online")[] {
  if (!onlineReady(s) || s.mode === "at_turf") return ["at_turf"];
  return s.mode === "online" ? ["online"] : ["online", "at_turf"];
}

// Mark a Razorpay order as paid. Used by the checkout callback and the webhook.
// Returns "ok", "not_found" or "slot_lost" (paid after the hold expired and someone else took the slot).
export async function markOrderPaid(orderId: string, paymentId: string): Promise<"ok" | "not_found" | "slot_lost"> {
  const { data: b } = await db().from("bookings").select("*").eq("razorpay_order_id", orderId).maybeSingle();
  if (!b) return "not_found";
  if (b.status === "confirmed" && b.payment_status === "paid") return "ok";
  const { error } = await db().from("bookings")
    .update({ status: "confirmed", payment_status: "paid", razorpay_payment_id: paymentId }).eq("id", b.id);
  if (!error) return "ok";
  if (error.code === "23505") {
    // Keep the money on record so the admin can refund it.
    await db().from("bookings").update({ payment_status: "paid", razorpay_payment_id: paymentId }).eq("id", b.id);
    return "slot_lost";
  }
  throw new Error(error.message);
}
