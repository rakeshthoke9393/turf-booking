"use server";
import { redirect } from "next/navigation";
import { currentCustomer } from "@/lib/customer-auth";
import { db, getTurf, releaseStalePending } from "@/lib/db";
import { markOrderPaid, paymentChoices, paymentSettings } from "@/lib/payments";
import { checkoutSignatureOk, createOrder } from "@/lib/razorpay.mjs";
import { isBookable, isValidDate, normalizePhone, slotPrice, turfSlots } from "@/lib/slots.mjs";

export async function bookSlot(formData: FormData) {
  const turfId = String(formData.get("turf") || "");
  const date = String(formData.get("date") || "");
  const start = Number(formData.get("start"));
  const team = String(formData.get("team") || "").trim().slice(0, 60);
  const phone = normalizePhone(formData.get("phone"));
  const back = (msg: string) => redirect(`/turf/${encodeURIComponent(turfId)}?date=${encodeURIComponent(date)}&slot=${start}&error=${encodeURIComponent(msg)}#book`);

  const turf = await getTurf(turfId);
  if (!turf || !turf.active) redirect("/book");
  if (!isValidDate(date) || !turfSlots(turf).includes(start)) back("Please pick a valid slot.");
  if (!isBookable(date, start)) back("This slot can no longer be booked.");
  const customer = await currentCustomer();
  if (!customer) redirect(`/account/login?next=${encodeURIComponent(`/turf/${turfId}?date=${date}&slot=${start}#book`)}`);
  if (!team) back("Please enter your team name.");
  if (!phone) back("Please enter a valid 10 digit mobile number.");

  const settings = await paymentSettings();
  const choices = paymentChoices(settings);
  const wanted = formData.get("pay") === "online" ? "online" : "at_turf";
  const pay = choices.includes(wanted) ? wanted : choices[0];
  const price = slotPrice(turf, start);

  await releaseStalePending(turf.id, date, start);
  const { data, error } = await db().from("bookings")
    .insert({ turf_id: turf.id, date, start_hour: start, team_name: team, phone, customer_id: customer.id, price, payment_method: pay, status: pay === "online" ? "pending" : "confirmed" })
    .select("id").single();
  if (error) {
    if (error.code === "23505") back("Sorry, someone just booked this slot. Please pick another.");
    throw new Error(error.message);
  }
  const id = data!.id as string;
  if (pay === "online") {
    try {
      const order = await createOrder({ keyId: settings.razorpay_key_id, keySecret: settings.razorpay_key_secret, amount: price, receipt: id.slice(0, 30), notes: { booking_id: id, turf: turf.id } });
      await db().from("bookings").update({ razorpay_order_id: order.id }).eq("id", id);
    } catch (e) {
      console.error(e);
      await db().from("bookings").update({ status: "cancelled" }).eq("id", id);
      back("Online payment is not working right now. Please try again or pay at the turf.");
    }
    redirect(`/booking/${id}/pay`);
  }
  redirect(`/booking/${id}`);
}

// Called by the payment page after Razorpay checkout succeeds.
export async function confirmPayment(bookingId: string, orderId: string, paymentId: string, signature: string) {
  const settings = await paymentSettings();
  const { data: b } = await db().from("bookings").select("razorpay_order_id").eq("id", bookingId).maybeSingle();
  if (!b || b.razorpay_order_id !== orderId || !checkoutSignatureOk(orderId, paymentId, signature, settings.razorpay_key_secret)) {
    return { ok: false, message: "We could not verify this payment. If money was deducted, contact the turf owner." };
  }
  const r = await markOrderPaid(orderId, paymentId);
  if (r === "slot_lost") return { ok: false, message: "Payment received, but the slot was taken while you paid. The owner will refund you." };
  return { ok: true, message: "" };
}

// Team gives up a pending online booking.
export async function cancelPending(formData: FormData) {
  const id = String(formData.get("id") || "");
  await db().from("bookings").update({ status: "cancelled" }).eq("id", id).eq("status", "pending").eq("payment_status", "unpaid");
  redirect("/book");
}
