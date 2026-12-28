import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db, getTurf, isStalePending, type Booking } from "@/lib/db";
import { longDate } from "@/lib/dates";
import { slotLabel } from "@/lib/slots.mjs";

export const dynamic = "force-dynamic";

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await db().from("bookings").select("*").eq("id", id).maybeSingle();
  const b = data as Booking | null;
  if (!b || b.status === "blocked") notFound();
  if (b.status === "pending" && !isStalePending(b)) redirect(`/booking/${id}/pay`);
  const turf = await getTurf(b.turf_id);
  if (!turf) notFound();
  const when = `${longDate(b.date)}, ${slotLabel(b.start_hour, turf.slot_hours)}`;
  const paid = b.payment_status === "paid";
  const ok = b.status === "confirmed";
  const msg = `New booking at ${turf.name}\nTeam: ${b.team_name}\nWhen: ${when}\nPhone: ${b.phone}\n${paid ? `Paid online ₹${b.price}` : `Will pay ₹${b.price} at turf`}\nBooking ID: ${b.id.slice(0, 8)}`;
  const wa = `https://wa.me/${turf.owner_phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;

  return (
    <div className="card">
      {ok ? <h1>✅ Booking confirmed</h1> : b.status === "pending" || (b.status === "cancelled" && !paid && b.payment_method === "online") ? <h1>Payment not completed</h1> : <h1>Booking cancelled</h1>}
      {!ok && paid && <p className="error">Your payment was received but this slot is no longer available. Please call the owner for a refund.</p>}
      <p><strong>{turf.name}</strong><br /><span className="muted">{turf.address}</span></p>
      <p>{when}<br />Team: {b.team_name}<br />{paid ? `Paid online ₹${b.price}` : `Pay ₹${b.price} at the turf`}<br /><span className="muted">Booking ID: {b.id.slice(0, 8)}</span></p>
      {ok && <a className="btn" href={wa}>Send booking to owner on WhatsApp</a>}
      <p><Link href="/account">My bookings</Link> · <Link href="/book">Book another slot</Link></p>
      <p className="muted">To cancel, call the owner on {turf.owner_phone}.</p>
    </div>
  );
}
