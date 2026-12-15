import { markOrderPaid, paymentSettings } from "@/lib/payments";
import { webhookSignatureOk } from "@/lib/razorpay.mjs";

// Razorpay calls this when a payment succeeds, so a booking is confirmed
// even if the team closes the app before returning from the payment page.
export async function POST(req: Request) {
  const raw = await req.text();
  const s = await paymentSettings();
  if (!webhookSignatureOk(raw, req.headers.get("x-razorpay-signature") || "", s.razorpay_webhook_secret)) {
    return new Response("bad signature", { status: 400 });
  }
  const event = JSON.parse(raw);
  if (event.event === "order.paid" || event.event === "payment.captured") {
    const pay = event.payload?.payment?.entity;
    if (pay?.order_id && pay?.id) {
      const r = await markOrderPaid(pay.order_id, pay.id);
      if (r === "slot_lost") console.error("Paid after slot was lost, refund needed", pay.order_id);
    }
  }
  return Response.json({ ok: true });
}
