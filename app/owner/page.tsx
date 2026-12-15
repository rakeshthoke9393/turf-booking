import Link from "next/link";
import { activeBookings, listTurfs } from "@/lib/db";
import { isOwner } from "@/lib/owner-auth";
import { longDate } from "@/lib/dates";
import { addDays, isValidDate, nowInIndia, slotLabel, slotPrice, turfSlots } from "@/lib/slots.mjs";
import { blockSlot, cancelBooking } from "./actions";
import Login from "./Login";
import Nav from "./Nav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin", robots: "noindex" };

export default async function Owner({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (!(await isOwner())) return <Login error={sp.error} />;
  const today = nowInIndia().date;
  const date = isValidDate(sp.date) ? sp.date! : today;
  const turfs = await listTurfs();
  if (turfs.length === 0) return <><Nav on="bookings" /><p>No turfs yet. <Link href="/owner/turfs/new">Add your first turf</Link>.</p></>;
  const turf = turfs.find((t) => t.id === sp.turf) ?? turfs[0];
  const bookings = await activeBookings(turf.id, date);
  const bySlot = new Map(bookings.map((b) => [b.start_hour, b]));
  const starts = turfSlots(turf);
  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const toCollect = confirmed.filter((b) => b.payment_status !== "paid").reduce((s, b) => s + b.price, 0);
  const paidOnline = confirmed.filter((b) => b.payment_status === "paid").reduce((s, b) => s + b.price, 0);
  const link = (d: string) => `/owner?turf=${turf.id}&date=${d}`;

  return (
    <>
      <Nav on="bookings" />
      {turfs.length > 1 && (
        <form action="/owner" className="filters">
          <input type="hidden" name="date" value={date} />
          <div><label htmlFor="turf">Turf</label>
            <select id="turf" name="turf" defaultValue={turf.id}>{turfs.map((t) => <option key={t.id} value={t.id}>{t.name}{t.active ? "" : " (hidden)"}</option>)}</select>
          </div>
          <button type="submit">Show</button>
        </form>
      )}
      <h1>{turf.name}</h1>
      <div className="card">
        <Link href={link(addDays(date, -1))}>← Prev</Link>{" "}
        <strong style={{ margin: "0 12px" }}>{longDate(date)}</strong>
        <Link href={link(addDays(date, 1))}>Next →</Link>{" "}
        {date !== today && <Link href={link(today)} style={{ marginLeft: 12 }}>Today</Link>}
        <p className="muted">{confirmed.length} bookings · ₹{paidOnline} paid online · ₹{toCollect} to collect at turf</p>
      </div>
      <table>
        <thead><tr><th>Slot</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {starts.map((s) => {
            const b = bySlot.get(s);
            return (
              <tr key={s}>
                <td>{slotLabel(s, turf.slot_hours)}<br /><span className="muted">₹{slotPrice(turf, s)}</span></td>
                <td>
                  {!b && <span className="muted">Free</span>}
                  {b?.status === "confirmed" && <><strong>{b.team_name}</strong><br /><a href={`tel:${b.phone}`}>{b.phone}</a><br /><span className={b.payment_status === "paid" ? "ok" : "muted"}>{b.payment_status === "paid" ? "Paid online" : "Pay at turf"}</span></>}
                  {b?.status === "pending" && <span className="muted">⏳ {b.team_name} is paying…</span>}
                  {b?.status === "blocked" && <>🔒 {b.team_name}</>}
                </td>
                <td>
                  {b && b.status !== "pending" ? (
                    <form action={cancelBooking}>
                      <input type="hidden" name="id" value={b.id} /><input type="hidden" name="back" value={link(date)} />
                      <button className={b.status === "confirmed" ? "danger" : "secondary"}>{b.status === "confirmed" ? "Cancel" : "Unblock"}</button>
                    </form>
                  ) : !b ? (
                    <form action={blockSlot}>
                      <input type="hidden" name="turf" value={turf.id} /><input type="hidden" name="date" value={date} /><input type="hidden" name="start" value={s} />
                      <input name="note" placeholder="Name (optional)" style={{ width: 130, padding: 6, fontSize: ".85rem", marginRight: 4 }} />
                      <button className="secondary">Block</button>
                    </form>
                  ) : null}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="muted">Cancelling a booking that was paid online does not refund it automatically. Refund it from your Razorpay dashboard.</p>
    </>
  );
}
