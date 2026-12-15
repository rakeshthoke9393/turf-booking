import Link from "next/link";
import { activeBookings, getTurf } from "@/lib/db";
import { isOwner } from "@/lib/owner-auth";
import { addDays, isValidDate, nowInIndia, slotLabel, slotStarts } from "@/lib/slots.mjs";
import { blockSlot, cancelBooking, login, logout } from "./actions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Owner dashboard", robots: "noindex" };

export default async function Owner({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (!(await isOwner())) {
    return (
      <form action={login} className="card">
        <h1>Owner login</h1>
        {sp.error && <p className="error">Wrong password.</p>}
        <label htmlFor="password">Password</label>
        <input id="password" type="password" name="password" required autoFocus />
        <button type="submit">Log in</button>
      </form>
    );
  }
  const today = nowInIndia().date;
  const date = isValidDate(sp.date) ? sp.date! : today;
  const turf = await getTurf();
  const bookings = await activeBookings(turf.id, date);
  const bySlot = new Map(bookings.map((b) => [b.start_hour, b]));
  const starts = slotStarts(turf.opening_hour, turf.closing_hour, turf.slot_hours);
  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const label = new Date(date + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

  return (
    <>
      <h1>{turf.name}</h1>
      <p className="muted">Owner dashboard · <form action={logout} style={{ display: "inline" }}><button className="secondary" style={{ margin: 0, padding: "2px 8px" }}>Log out</button></form></p>
      <div className="card">
        <Link href={`/owner?date=${addDays(date, -1)}`}>← Prev</Link>{" "}
        <strong style={{ margin: "0 12px" }}>{label}</strong>
        <Link href={`/owner?date=${addDays(date, 1)}`}>Next →</Link>{" "}
        {date !== today && <Link href="/owner" style={{ marginLeft: 12 }}>Today</Link>}
        <p className="muted">{confirmed.length} online bookings · ₹{confirmed.reduce((s, b) => s + b.price, 0)} to collect</p>
      </div>
      <table>
        <thead><tr><th>Slot</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {starts.map((s) => {
            const b = bySlot.get(s);
            return (
              <tr key={s}>
                <td>{slotLabel(s, turf.slot_hours)}</td>
                <td>
                  {!b && <span className="muted">Free</span>}
                  {b?.status === "confirmed" && <><strong>{b.team_name}</strong><br /><a href={`tel:${b.phone}`}>{b.phone}</a></>}
                  {b?.status === "blocked" && <>🔒 {b.team_name}</>}
                </td>
                <td>
                  {b ? (
                    <form action={cancelBooking}>
                      <input type="hidden" name="id" value={b.id} /><input type="hidden" name="date" value={date} />
                      <button className={b.status === "confirmed" ? "danger" : "secondary"}>{b.status === "confirmed" ? "Cancel" : "Unblock"}</button>
                    </form>
                  ) : (
                    <form action={blockSlot}>
                      <input type="hidden" name="date" value={date} /><input type="hidden" name="start" value={s} />
                      <input name="note" placeholder="Name (optional)" style={{ width: 130, padding: 6, fontSize: ".85rem", marginRight: 4 }} />
                      <button className="secondary">Block</button>
                    </form>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
