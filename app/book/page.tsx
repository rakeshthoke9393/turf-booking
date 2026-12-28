import Link from "next/link";
import { activeBookings, listTurfs } from "@/lib/db";
import { DAYS_AHEAD, dayLabel } from "@/lib/dates";
import TopBar from "../TopBar";
import { addDays, formatHour, isBookable, slotLabel, isValidDate, nowInIndia, slotPrice, turfSlots } from "@/lib/slots.mjs";

export const dynamic = "force-dynamic";

// Teams pick a date, area and (optionally) a time, and see which turfs are free.
export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const today = nowInIndia().date;
  const date = isValidDate(sp.date) && sp.date! >= today && sp.date! <= addDays(today, DAYS_AHEAD) ? sp.date! : today;
  const turfs = await listTurfs({ activeOnly: true });
  const areas = [...new Set(turfs.map((t) => t.area).filter(Boolean))].sort();
  const area = sp.area && areas.includes(sp.area) ? sp.area : "";
  const allHours = [...new Set(turfs.flatMap((t) => turfSlots(t)))].sort((a, b) => a - b);
  const time = sp.time !== undefined && sp.time !== "" && allHours.includes(Number(sp.time)) ? Number(sp.time) : null;
  const bookings = await activeBookings(null, date);

  const rows = turfs.filter((t) => !area || t.area === area).map((t) => {
    const taken = new Set(bookings.filter((b) => b.turf_id === t.id).map((b) => b.start_hour));
    const free = turfSlots(t).filter((s) => !taken.has(s) && isBookable(date, s));
    // With a time picked, a turf matches if a slot covers that hour.
    const match = time === null ? null : free.find((s) => s <= time && time < s + t.slot_hours) ?? null;
    return { t, free, match };
  }).filter((r) => time === null || r.match !== null).sort((a, b) => b.free.length - a.free.length);

  const q = (o: Record<string, string | number | null>) => {
    const p = new URLSearchParams();
    const all = { date, area, time: time ?? "", ...o };
    for (const [k, v] of Object.entries(all)) if (v !== "" && v !== null) p.set(k, String(v));
    return "/book?" + p.toString();
  };

  return (
    <>
      <TopBar />
      <h1>Book a cricket turf</h1>
      <p className="muted">Pick your location, then tap a free slot to book.</p>

      <h2>Date</h2>
      <div className="dates">
        {Array.from({ length: DAYS_AHEAD + 1 }, (_, i) => addDays(today, i)).map((d) => {
          const l = dayLabel(d);
          return <Link key={d} href={q({ date: d })} className={`date ${d === date ? "on" : ""}`}>{d === today ? "Today" : l.wd}<br />{l.dm}</Link>;
        })}
      </div>

      <form action="/book" className="filters">
        <input type="hidden" name="date" value={date} />
        <div>
          <label htmlFor="area">Location</label>
          <select id="area" name="area" defaultValue={area}>
            <option value="">All locations</option>
            {areas.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </div>
        <div>
          <label htmlFor="time">Time</label>
          <select id="time" name="time" defaultValue={time ?? ""}>
            <option value="">Any time</option>
            {allHours.map((h) => <option key={h} value={h}>{formatHour(h)}</option>)}
          </select>
        </div>
        <button type="submit">Search</button>
      </form>

      <h2>{rows.length} {rows.length === 1 ? "turf" : "turfs"} {time !== null ? `free at ${formatHour(time)}` : "found"}</h2>
      {rows.length === 0 && <p className="muted">No turf is free for this choice. Try another time or date.</p>}
      {rows.map(({ t, free, match }) => {
        const prices = turfSlots(t).map((s) => slotPrice(t, s));
        const href = `/turf/${t.id}?date=${date}${match !== null ? `&slot=${match}#book` : ""}`;
        return (
          <div key={t.id} className="card turf">
            <Link href={href} className="turf-head">
              <strong>{t.name}</strong>
              <span className="muted">{[t.area, t.city].filter(Boolean).join(", ")}</span>
              <span>From ₹{prices.length ? Math.min(...prices) : t.price_per_slot} per {t.slot_hours}-hour slot</span>
            </Link>
            <span className={free.length ? "ok" : "error"}>{free.length ? `${free.length} slots free · tap one to book` : "Fully booked"}</span>
            {free.length > 0 && (
              <div className="chips">
                {free.map((s) => (
                  <Link key={s} href={`/turf/${t.id}?date=${date}&slot=${s}#book`} className={`chip ${s === match ? "on" : ""}`}>
                    {slotLabel(s, t.slot_hours)}<small>₹{slotPrice(t, s)}</small>
                  </Link>
                ))}
              </div>
            )}
          </div>
        );
      })}
      <p className="muted"><Link href="/privacy">Privacy policy</Link> · <Link href="/owner">Turf owner login</Link></p>
    </>
  );
}
