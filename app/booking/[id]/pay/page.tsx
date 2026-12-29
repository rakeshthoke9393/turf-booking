import { notFound, redirect } from "next/navigation";
import { db, getTurf, isStalePending, PENDING_MINUTES, type Booking } from "@/lib/db";
import { longDate } from "@/lib/dates";
import { paymentSettings } from "@/lib/payments";
import { slotLabel } from "@/lib/slots.mjs";
import { cancelPending } from "@/app/actions";
import Submit from "@/app/Submit";
import { Header } from "@/app/ui";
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
    <>
      <Header title="Pay to finish booking" />
      <div className="card summary">
        <strong>{turf.name}</strong>
        <span>{longDate(b.date)}</span>
        <span>{slotLabel(b.start_hour, turf.slot_hours)}</span>
        <b className="price">₹{b.price}</b>
      </div>
      <p>We hold this time for you for {PENDING_MINUTES} minutes. It is booked after you pay.</p>
      <PayButton bookingId={b.id} orderId={b.razorpay_order_id} keyId={s.razorpay_key_id} amount={b.price} turfName={turf.name} phone={b.phone} team={b.team_name} />
      <form action={cancelPending}><input type="hidden" name="id" value={b.id} /><Submit className="secondary big">Do not book</Submit></form>
    </>
  );
}
