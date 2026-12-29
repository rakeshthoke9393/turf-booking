import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Header, PlayerNav } from "@/app/ui";
import { db, getTurf, isStalePending, type Booking } from "@/lib/db";
import { longDate } from "@/lib/dates";
import { slotLabel } from "@/lib/slots.mjs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your booking" };

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await db().from("bookings").select("*").eq("id", id).maybeSingle();
  const b = data as Booking | null;
  if (!b || b.status === "blocked") notFound();
  if (b.status === "pending" && !isStalePending(b)) redirect(`/booking/${id}/pay`);
  const turf = await getTurf(b.turf_id);
  if (!turf) notFound();
  const time = slotLabel(b.start_hour, turf.slot_hours);
  const paid = b.payment_status === "paid";
  const ok = b.status === "confirmed";
  const unpaidOnline = b.status === "pending" || (b.status === "cancelled" && !paid && b.payment_method === "online");
  const msg = `New booking at ${turf.name}\nTeam: ${b.team_name}\nWhen: ${longDate(b.date)}, ${time}\nPhone: ${b.phone}\n${paid ? `Paid online ₹${b.price}` : `Will pay ₹${b.price} at turf`}\nBooking ID: ${b.id.slice(0, 8)}`;
  const wa = `https://wa.me/${turf.owner_phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;

  return (
    <>
      <Header title="Your booking" back="/account" />
      <div className={`banner ${ok ? "good" : "bad"}`}>{ok ? "Your slot is booked" : unpaidOnline ? "Not booked: payment was not completed" : "This booking is cancelled"}</div>
      {!ok && paid && <p className="error">Your payment was received but this slot is no longer available. Please call the turf for a refund.</p>}
      <div className="card summary">
        <strong>{turf.name}</strong>
        <span>{longDate(b.date)}</span>
        <span>{time}</span>
        {(ok || paid) && <b className="price">{paid ? `₹${b.price} paid` : `Pay ₹${b.price} at the turf`}</b>}
        <span className="muted">{turf.address}{turf.map_url && <> · <a href={turf.map_url}>Open map</a></>}</span>
        <span className="muted">Booked for {b.team_name} · ID {b.id.slice(0, 8)}</span>
      </div>
      {ok ? (
        <>
          <a className="btn big" href={wa}>Tell the turf on WhatsApp</a>
          <p className="muted center">Optional. Your slot is already booked.</p>
          <a className="btn big outline" href={`tel:${turf.owner_phone}`}>Call the turf</a>
          <p className="muted center">To cancel or change the time, call the turf.</p>
        </>
      ) : (
        <>
          <Link className="btn big" href={`/turf/${turf.id}`}>Book another time</Link>
          {paid && <a className="btn big outline" href={`tel:${turf.owner_phone}`}>Call the turf</a>}
        </>
      )}
      <PlayerNav on="bookings" />
    </>
  );
}
