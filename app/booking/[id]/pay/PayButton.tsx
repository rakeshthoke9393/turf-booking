"use client";
import { useState } from "react";
import Script from "next/script";
import { confirmPayment } from "@/app/actions";

type RazorpayResponse = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };
declare global { interface Window { Razorpay?: new (o: object) => { open(): void; on(e: string, f: (r: { error?: { description?: string } }) => void): void } } }

export default function PayButton(p: { bookingId: string; orderId: string; keyId: string; amount: number; turfName: string; phone: string; team: string }) {
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  function pay() {
    if (!window.Razorpay) { setMsg("Payment page is still loading. Please try again."); return; }
    setMsg("");
    const rzp = new window.Razorpay({
      key: p.keyId, order_id: p.orderId, amount: p.amount * 100, currency: "INR",
      name: p.turfName, description: `Slot booking for ${p.team}`,
      prefill: { contact: p.phone }, theme: { color: "#15803d" },
      handler: async (r: RazorpayResponse) => {
        setBusy(true);
        const res = await confirmPayment(p.bookingId, r.razorpay_order_id, r.razorpay_payment_id, r.razorpay_signature);
        if (res.ok) window.location.href = `/booking/${p.bookingId}`;
        else { setBusy(false); setMsg(res.message); }
      },
    });
    rzp.on("payment.failed", (r) => setMsg(r.error?.description || "Payment failed. Please try again."));
    rzp.open();
  }
  return (
    <>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      {msg && <p className="error" role="alert">{msg}</p>}
      <button className="big" onClick={pay} disabled={busy}>{busy ? "Confirming…" : `Pay ₹${p.amount}`}</button>
    </>
  );
}
