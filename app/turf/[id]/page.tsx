import Link from "next/link";
import { notFound } from "next/navigation";
import { activeBookings, getTurf } from "@/lib/db";
import { DAYS_AHEAD, dayLabel } from "@/lib/dates";
import { paymentChoices, paymentSettings } from "@/lib/payments";
import { addDays, isBookable, isValidDate, nowInIndia, slotLabel, slotPrice, turfSlots } from "@/lib/slots.mjs";
import { bookSlot } from "@/app/actions";
import { currentCustomer } from "@/lib/customer-auth";
import TopBar from "@/app/TopBar";

export const dynamic = "force-dynamic";

export default async function TurfPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const turf = await getTurf(id);
  if (!turf || !turf.active) notFound();
  const today = nowInIndia().date;
  const date = isValidDate(sp.date) && sp.date! >= today && sp.date! <= addDays(today, DAYS_AHEAD) ? sp.date! : today;
  const starts = turfSlots(turf);
  const taken = new Set((await activeBookings(turf.id, date)).map((b) => b.start_hour));
  const picked = sp.slot !== undefined ? Number(sp.slot) : null;
  const pickedOk = picked !== null && starts.includes(picked) && !taken.has(picked) && isBookable(date, picked);
  const freeCount = starts.filter((s) => !taken.has(s) && isBookable(date, s)).length;
  const customer = await currentCustomer();
  const next = encodeURIComponent(`/turf/${turf.id}?date=${date}&slot=${picked}#book`);
  const choices = paymentChoices(await paymentSettings());

  return (
    <>
      <TopBar />
      <p><Link href={`/book?date=${date}`}>← All turfs</Link></p>
      <h1>{turf.name}</h1>
      <p className="muted">{turf.address}{turf.map_url && <> · <a href={turf.map_url}>Map</a></>}</p>
      {turf.description && <p>{turf.description}</p>}

      <h2>Pick a date</h2>
      <div className="dates">
        {Array.from({ length: DAYS_AHEAD + 1 }, (_, i) => addDays(today, i)).map((d) => {
          const l = dayLabel(d);
          return <Link key={d} href={`/turf/${turf.id}?date=${d}`} className={`date ${d === date ? "on" : ""}`}>{d === today ? "Today" : l.wd}<br />{l.dm}</Link>;
        })}
      </div>

      <h2>{freeCount} of {starts.length} slots free</h2>
      <div className="slots">
        {starts.map((s) => {
          const free = !taken.has(s) && isBookable(date, s);
          const cls = `slot ${free ? "free" : "taken"} ${pickedOk && picked === s ? "on" : ""}`;
          const body = <>{slotLabel(s, turf.slot_hours)}<small>{free ? `₹${slotPrice(turf, s)} · Free` : taken.has(s) ? "Booked" : "Closed"}</small></>;
          return free ? <Link key={s} href={`/turf/${turf.id}?date=${date}&slot=${s}#book`} className={cls}>{body}</Link> : <div key={s} className={cls}>{body}</div>;
        })}
      </div>

      {pickedOk && !customer && (
        <div id="book" className="card">
          <strong>{slotLabel(picked!, turf.slot_hours)} on {dayLabel(date).wd}, {dayLabel(date).dm} · ₹{slotPrice(turf, picked!)}</strong>
          <p>Log in or create a free account to book this slot.</p>
          <Link className="btn" href={`/account/signup?next=${next}`}>Create account</Link>{" "}
          <Link className="btn outline" href={`/account/login?next=${next}`}>Log in</Link>
        </div>
      )}
      {pickedOk && customer && (
        <form id="book" action={bookSlot} className="card">
          <strong>Book {slotLabel(picked!, turf.slot_hours)} on {dayLabel(date).wd}, {dayLabel(date).dm} · ₹{slotPrice(turf, picked!)}</strong>
          {sp.error && <p className="error">{sp.error}</p>}
          <input type="hidden" name="turf" value={turf.id} />
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="start" value={picked!} />
          <label htmlFor="team">Team name</label>
          <input id="team" name="team" required maxLength={60} defaultValue={customer.name} placeholder="e.g. Pathardi Strikers" />
          <label htmlFor="phone">Mobile number</label>
          <input id="phone" name="phone" required inputMode="tel" defaultValue={customer.phone} placeholder="10 digit mobile" />
          {choices.length > 1 ? (
            <>
              <label>Payment</label>
              <label className="radio"><input type="radio" name="pay" value="online" defaultChecked /> Pay online now (UPI, card)</label>
              <label className="radio"><input type="radio" name="pay" value="at_turf" /> Pay at the turf</label>
            </>
          ) : <input type="hidden" name="pay" value={choices[0]} />}
          <button type="submit">{choices.length === 1 && choices[0] === "online" ? "Pay and book" : "Confirm booking"}</button>
          {choices.length === 1 && choices[0] === "at_turf" && <p className="muted">Pay at the turf before you play.</p>}
        </form>
      )}
      {!pickedOk && sp.error && <p className="error">{sp.error}</p>}
    </>
  );
}
