import Link from "next/link";
import { notFound } from "next/navigation";
import { db, getTurf, type Booking } from "@/lib/db";
import { slotLabel } from "@/lib/slots.mjs";

export const dynamic = "force-dynamic";

export default async function BookingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { data } = await db().from("bookings").select("*").eq("id", id).maybeSingle();
  const b = data as Booking | null;
  if (!b || b.status === "blocked") notFound();
  const turf = await getTurf();
  const when = `${new Date(b.date + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}, ${slotLabel(b.start_hour, turf.slot_hours)}`;
  const msg = `New booking at ${turf.name}\nTeam: ${b.team_name}\nWhen: ${when}\nPhone: ${b.phone}\nBooking ID: ${b.id.slice(0, 8)}`;
  const wa = `https://wa.me/${turf.owner_phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`;

  return (
    <div className="card">
      {b.status === "cancelled" ? <h1>Booking cancelled</h1> : <h1>✅ Booking confirmed</h1>}
      <p><strong>{turf.name}</strong><br /><span className="muted">{turf.address}</span></p>
      <p>{when}<br />Team: {b.team_name}<br />Pay ₹{b.price} at the turf<br /><span className="muted">Booking ID: {b.id.slice(0, 8)}</span></p>
      {b.status !== "cancelled" && <a className="btn" href={wa}>Send booking to owner on WhatsApp</a>}
      <p><Link href="/">Book another slot</Link></p>
      <p className="muted">Save this page. To cancel, call the owner on {turf.owner_phone}.</p>
    </div>
  );
}
