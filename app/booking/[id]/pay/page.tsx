import { notFound, redirect } from "next/navigation";
import { db, getTurf, isStalePending, PENDING_MINUTES, type Booking } from "@/lib/db";
import { longDate } from "@/lib/dates";
import { paymentSettings } from "@/lib/payments";
import { slotLabel } from "@/lib/slots.mjs";
import { cancelPending } from "@/app/actions";
import PayButton from "./PayButton";

export const dynamic = "force-dynamic";

export default async function PayPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await db().from("bookings").select("*").eq("id", id).maybeSingle();
  const b = data as Booking | null;
  if (!b) notFound();
  if (b.status !== "pending" || isStalePending(b) || !b.razorpay_order_id) redirect(`/booking/${id}`);
  const turf = (await getTurf(b.turf_id))!;
  const s = await paymentSettings();

  return (
    <div className="card">
      <h1>Pay to confirm</h1>
      <p><strong>{turf.name}</strong><br />{longDate(b.date)}, {slotLabel(b.start_hour, turf.slot_hours)}<br />Team: {b.team_name}</p>
      <p className="muted">Your slot is held for {PENDING_MINUTES} minutes. Pay now to confirm it.</p>
      <PayButton bookingId={b.id} orderId={b.razorpay_order_id} keyId={s.razorpay_key_id} amount={b.price} turfName={turf.name} phone={b.phone} team={b.team_name} />
      <form action={cancelPending}><input type="hidden" name="id" value={b.id} /><button className="secondary">Cancel</button></form>
    </div>
  );
}
