import Link from "next/link";
import { getTurf, activeBookings } from "@/lib/db";
import { addDays, isBookable, isValidDate, nowInIndia, slotLabel, slotStarts } from "@/lib/slots.mjs";
import { bookSlot } from "./actions";

export const dynamic = "force-dynamic";
const DAYS_AHEAD = 14;

function dayLabel(date: string) {
  const d = new Date(date + "T00:00:00Z");
  return { wd: d.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }), dm: d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }) };
}

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const today = nowInIndia().date;
  const date = isValidDate(sp.date) && sp.date! >= today && sp.date! <= addDays(today, DAYS_AHEAD) ? sp.date! : today;
  const turf = await getTurf();
  const starts = slotStarts(turf.opening_hour, turf.closing_hour, turf.slot_hours);
  const taken = new Set((await activeBookings(turf.id, date)).map((b) => b.start_hour));
  const picked = sp.slot !== undefined ? Number(sp.slot) : null;
  const pickedOk = picked !== null && starts.includes(picked) && !taken.has(picked) && isBookable(date, picked);
  const freeCount = starts.filter((s) => !taken.has(s) && isBookable(date, s)).length;

  return (
    <>
      <h1>{turf.name}</h1>
      <p className="muted">{turf.address}{turf.map_url && <> · <a href={turf.map_url}>Map</a></>}</p>
      <p className="muted">₹{turf.price_per_slot} per {turf.slot_hours}-hour slot · Pay at the turf</p>

      <h2>Pick a date</h2>
      <div className="dates">
        {Array.from({ length: DAYS_AHEAD + 1 }, (_, i) => addDays(today, i)).map((d) => {
          const l = dayLabel(d);
          return <Link key={d} href={`/?date=${d}`} className={`date ${d === date ? "on" : ""}`}>{d === today ? "Today" : l.wd}<br />{l.dm}</Link>;
        })}
      </div>

      <h2>{freeCount} of {starts.length} slots free</h2>
      <div className="slots">
        {starts.map((s) => {
          const free = !taken.has(s) && isBookable(date, s);
          const cls = `slot ${free ? "free" : "taken"} ${pickedOk && picked === s ? "on" : ""}`;
          const body = <>{slotLabel(s, turf.slot_hours)}<small>{free ? `₹${turf.price_per_slot} · Free` : taken.has(s) ? "Booked" : "Closed"}</small></>;
          return free ? <Link key={s} href={`/?date=${date}&slot=${s}#book`} className={cls}>{body}</Link> : <div key={s} className={cls}>{body}</div>;
        })}
      </div>

      {pickedOk && (
        <form id="book" action={bookSlot} className="card">
          <strong>Book {slotLabel(picked!, turf.slot_hours)} on {dayLabel(date).wd}, {dayLabel(date).dm}</strong>
          {sp.error && <p className="error">{sp.error}</p>}
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="start" value={picked!} />
          <label htmlFor="team">Team name</label>
          <input id="team" name="team" required maxLength={60} placeholder="e.g. Pathardi Strikers" />
          <label htmlFor="phone">Mobile number</label>
          <input id="phone" name="phone" required inputMode="tel" placeholder="10 digit mobile" />
          <button type="submit">Confirm booking · ₹{turf.price_per_slot}</button>
          <p className="muted">Pay at the turf before you play.</p>
        </form>
      )}
      {!pickedOk && sp.error && <p className="error">{sp.error}</p>}
    </>
  );
}
