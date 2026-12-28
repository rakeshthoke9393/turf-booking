import Link from "next/link";
import { redirect } from "next/navigation";
import { currentCustomer } from "@/lib/customer-auth";
import { longDate } from "@/lib/dates";
import { db, isStalePending, listTurfs, type Booking } from "@/lib/db";
import { nowInIndia, slotLabel } from "@/lib/slots.mjs";
import TopBar from "../TopBar";
import { logout, saveProfile } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "My bookings" };

export default async function Account({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const c = await currentCustomer();
  if (!c) redirect("/account/login");
  const { data, error } = await db().from("bookings").select("*").eq("customer_id", c.id).order("date", { ascending: false }).order("start_hour", { ascending: false }).limit(50);
  if (error) throw new Error(error.message);
  const turfs = new Map((await listTurfs()).map((t) => [t.id, t]));
  const all = (data ?? []) as Booking[];
  const today = nowInIndia().date;
  const status = (b: Booking) => b.status === "confirmed" ? (b.payment_status === "paid" ? "Confirmed, paid online" : `Confirmed, pay ₹${b.price} at turf`)
    : b.status === "pending" && !isStalePending(b) ? "Waiting for payment" : b.status === "pending" ? "Payment not completed" : "Cancelled";
  const list = (rows: Booking[]) => rows.map((b) => {
    const t = turfs.get(b.turf_id);
    return (
      <Link key={b.id} href={`/booking/${b.id}`} className="card turf">
        <strong>{t?.name ?? "Turf"}</strong>
        <span>{longDate(b.date)}, {slotLabel(b.start_hour, t?.slot_hours ?? 1)}</span>
        <span className={b.status === "confirmed" ? "ok" : "muted"}>{status(b)}</span>
      </Link>
    );
  });
  const coming = all.filter((b) => b.date >= today).reverse(), past = all.filter((b) => b.date < today);

  return (
    <>
      <TopBar />
      <h1>My bookings</h1>
      {coming.length ? list(coming) : <p className="muted">No coming bookings. <Link href="/book">Book a turf</Link></p>}
      {past.length > 0 && <><h2>Past</h2>{list(past)}</>}

      <h2>My details</h2>
      <form action={saveProfile} className="card">
        {sp.saved && <p className="ok">Saved.</p>}
        {sp.error && <p className="error">{sp.error}</p>}
        <label htmlFor="name">Name</label>
        <input id="name" name="name" required maxLength={60} defaultValue={c.name} />
        <p className="muted">Mobile: {c.phone}</p>
        <button type="submit">Save</button>
      </form>
      <form action={logout}><button className="secondary">Log out</button></form>
      <p className="muted"><Link href="/privacy">Privacy policy</Link> · <Link href="/delete-account">Delete my account</Link></p>
    </>
  );
}
