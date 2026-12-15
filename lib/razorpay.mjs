// Razorpay helpers (no secrets here; they are passed in).
import { createHmac, timingSafeEqual } from "node:crypto";

function safeEqualHex(a, b) {
  const x = Buffer.from(String(a || "")), y = Buffer.from(String(b || ""));
  return x.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}
export function checkoutSignatureOk(orderId, paymentId, signature, secret) {
  if (!secret) return false;
  return safeEqualHex(createHmac("sha256", secret).update(`${orderId}|${paymentId}`).digest("hex"), signature);
}
export function webhookSignatureOk(rawBody, signature, secret) {
  if (!secret) return false;
  return safeEqualHex(createHmac("sha256", secret).update(rawBody).digest("hex"), signature);
}
// Create an order. amount is in rupees. Returns the Razorpay order object.
export async function createOrder({ keyId, keySecret, amount, receipt, notes }) {
  const res = await fetch((process.env.RAZORPAY_API_BASE || "https://api.razorpay.com") + "/v1/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64") },
    body: JSON.stringify({ amount: Math.round(amount * 100), currency: "INR", receipt, notes }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error("Razorpay: " + (data?.error?.description || res.status));
  return data;
}
