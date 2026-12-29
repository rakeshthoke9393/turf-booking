import Link from "next/link";
import { currentCustomer } from "@/lib/customer-auth";
import { longDate } from "@/lib/dates";
import { db, isStalePending, listTurfs, type Booking } from "@/lib/db";
import { nowInIndia, slotLabel } from "@/lib/slots.mjs";
import Pending from "../Pending";
import { Header, Icon, PlayerNav } from "../ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "My bookings" };

export default async function MyBookings() {
  const c = await currentCustomer();
  if (!c) {
    return (
      <>
        <Header title="My bookings" />
        <div className="card center">
          <p>Log in to see your bookings.</p>
          <Link className="btn big" href="/account/login?next=/account">Log in</Link>
          <p>New here? <Link href="/book">Book your first slot</Link></p>
        </div>
        <PlayerNav on="bookings" />
      </>
    );
  }
  const { data, error } = await db().from("bookings").select("*").eq("customer_id", c.id).order("date", { ascending: false }).order("start_hour", { ascending: false }).limit(50);
  if (error) throw new Error(error.message);
  const turfs = new Map((await listTurfs()).map((t) => [t.id, t]));
  const all = (data ?? []) as Booking[];
  const { date: today, hour } = nowInIndia();
  const live = (b: Booking) => b.status === "confirmed" || (b.status === "pending" && !isStalePending(b));
  const over = (b: Booking) => b.date < today || (b.date === today && b.start_hour + (turfs.get(b.turf_id)?.slot_hours ?? 1) <= hour);
  const status = (b: Booking) => b.status === "confirmed" ? (b.payment_status === "paid" ? "Booked, paid" : over(b) ? "Booked" : `Booked, pay ₹${b.price} at the turf`)
    : live(b) ? "Payment pending" : b.status === "pending" ? "Payment not completed" : "Cancelled";
  const list = (rows: Booking[]) => rows.map((b) => {
    const t = turfs.get(b.turf_id);
    return (
      <Link key={b.id} href={`/booking/${b.id}`} className="rowlink">
        <span>
          <strong>{longDate(b.date)}, {slotLabel(b.start_hour, t?.slot_hours ?? 1)}</strong>
          <small>{t?.name ?? "Turf"}</small>
          <small>{status(b)}</small>
        </span><Pending /><Icon name="next" />
      </Link>
    );
  });
  const coming = all.filter((b) => live(b) && !over(b)).reverse(), rest = all.filter((b) => !live(b) || over(b));

  return (
    <>
      <Header title="My bookings" />
      {coming.length > 0 && <h2>Coming up</h2>}
      {coming.length ? coming.map((b) => {
        const t = turfs.get(b.turf_id);
        return (
          <div key={b.id} className="card summary booked">
            <strong>{b.date === today ? "Today" : longDate(b.date)}</strong>
            <strong>{slotLabel(b.start_hour, t?.slot_hours ?? 1)}</strong>
            <span>{t?.name ?? "Turf"}</span>
            <span className="ok">{status(b)}</span>
            <Link className="btn outline" href={`/booking/${b.id}`}>{b.status === "pending" ? "Pay now" : "See details"}</Link>
          </div>
        );
      }) : (
        <div className="card center"><p>You have no upcoming booking.</p><Link className="btn big" href="/book">Book a turf</Link></div>
      )}
      {rest.length > 0 && <details className="old"><summary>Old and cancelled bookings ({rest.length})</summary>{list(rest)}</details>}
      <PlayerNav on="bookings" />
    </>
  );
}
