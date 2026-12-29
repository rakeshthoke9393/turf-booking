import Link from "next/link";
import { activeBookings, CLOSED_NOTE, listTurfs } from "@/lib/db";
import { isOwner } from "@/lib/owner-auth";
import { waitingForReset } from "@/lib/password-reset";
import { longDate } from "@/lib/dates";
import { addDays, isValidDate, nowInIndia, slotLabel, slotPrice, turfSlots } from "@/lib/slots.mjs";
import DayStrip from "../DayStrip";
import Submit, { Switch } from "../Submit";
import { Header, OwnerNav, RowLink } from "../ui";
import { blockSlot, cancelBooking, setDay, setSlot } from "./actions";
import Login from "./Login";

export const dynamic = "force-dynamic";
export const metadata = { title: "Owner", robots: "noindex" };

// The owner's day: every time slot with its booking, or an ON/OFF switch when nobody has booked it.
export default async function Owner({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (!(await isOwner())) return <Login error={sp.error} />;
  const { date: today, hour } = nowInIndia();
  const date = isValidDate(sp.date) ? sp.date! : today;
  const turfs = await listTurfs();
  if (turfs.length === 0) {
    return <><Header title="Bookings" /><div className="card center"><p>Add your turf to start getting bookings.</p><Link className="btn big" href="/owner/turfs/new">Add my turf</Link></div><OwnerNav on="bookings" /></>;
  }
  const turf = turfs.find((t) => t.id === sp.turf) ?? turfs[0];
  const [bookings, waiting] = await Promise.all([activeBookings(turf.id, date), waitingForReset()]);
  const bySlot = new Map(bookings.map((b) => [b.start_hour, b]));
  const starts = turfSlots(turf);
  const over = (s: number) => date < today || (date === today && s <= hour);
  const isOff = (s: number) => bySlot.get(s)?.status === "blocked" && bySlot.get(s)?.team_name === CLOSED_NOTE;
  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const toCollect = confirmed.filter((b) => b.payment_status !== "paid").reduce((n, b) => n + b.price, 0);
  const paidOnline = confirmed.filter((b) => b.payment_status === "paid").reduce((n, b) => n + b.price, 0);
  const booked = bookings.filter((b) => !isOff(b.start_hour)).length;
  const canClose = starts.filter((s) => !over(s) && !bySlot.has(s)), canOpen = starts.filter((s) => !over(s) && isOff(s));
  const link = (d: string, t = turf.id) => `/owner?turf=${encodeURIComponent(t)}&date=${d}`;
  const where = (s?: number) => (
    <>
      <input type="hidden" name="turf" value={turf.id} /><input type="hidden" name="date" value={date} />
      {s !== undefined && <input type="hidden" name="start" value={s} />}
    </>
  );

  return (
    <>
      <Header title={turf.name} />
      {waiting.length > 0 && <RowLink href="/owner/customers" title={`${waiting.length} ${waiting.length === 1 ? "player" : "players"} forgot their password`} note="Tap to send a link on WhatsApp" />}
      {turfs.length > 1 && (
        <div className="pills">{turfs.map((t) => <Link key={t.id} href={link(date, t.id)} className={t.id === turf.id ? "on" : ""}>{t.name}</Link>)}</div>
      )}
      <DayStrip today={today} date={date} href={(d) => link(d)} />
      <h2>{longDate(date)}</h2>
      <p>
        <b>{booked} booked</b>, {canClose.length} open for booking
        {toCollect > 0 && <><br />₹{toCollect} to collect at the turf</>}
        {paidOnline > 0 && <><br />₹{paidOnline} paid online</>}
      </p>
      {!turf.active && <p className="card">Players cannot see this turf now. <Link href={`/owner/turfs/${turf.id}`}>Show it to players</Link></p>}
      {starts.some((s) => !over(s)) && <p className="muted">Turn a time OFF if the turf is not available on this day. It changes only this day.</p>}

      {starts.map((s) => {
        const b = bySlot.get(s), off = isOff(s), label = slotLabel(s, turf.slot_hours);
        if (!b || off) {
          return (
            <div key={s} className={`card day ${off || over(s) ? "off" : ""}`}>
              <div className="between">
                <div><strong>{label}</strong><br /><span className="muted">{over(s) ? (off ? "Was closed" : "Not booked") : off ? "Closed" : `Open, ₹${slotPrice(turf, s)}`}</span></div>
                {!over(s) && (
                  <form action={setSlot}>
                    {where(s)}<input type="hidden" name="open" value={off ? "1" : "0"} />
                    <Switch on={!off} label={`${label} open for booking`} />
                  </form>
                )}
              </div>
              {!off && !over(s) && (
                <details>
                  <summary>Someone booked by phone?</summary>
                  <form action={blockSlot}>
                    {where(s)}
                    <label htmlFor={`note_${s}`}>Their name</label>
                    <input id={`note_${s}`} name="note" required maxLength={60} />
                    <Submit>Save booking</Submit>
                  </form>
                </details>
              )}
            </div>
          );
        }
        return (
          <div key={s} className="card day booked">
            <div className="between">
              <div>
                <strong>{label}</strong><br />{b.team_name}<br />
                <span className={b.payment_status === "paid" ? "ok" : "muted"}>
                  {b.status === "pending" ? "Paying online now" : b.status === "blocked" ? "Booked by phone" : b.payment_status === "paid" ? `₹${b.price} paid online` : `Collect ₹${b.price} at the turf`}
                </span>
              </div>
              {b.status === "confirmed" && b.phone !== "-" && <a className="btn outline" href={`tel:${b.phone}`}>Call</a>}
            </div>
            {b.status !== "pending" && !over(s) && (
              <details>
                <summary>Cancel this booking</summary>
                <form action={cancelBooking}>
                  <input type="hidden" name="id" value={b.id} /><input type="hidden" name="back" value={link(date)} />
                  <p>{b.payment_status === "paid" ? "The money is not returned automatically. Refund it in your Razorpay account." : b.status === "confirmed" ? "Call the player and tell them. The app does not inform them." : "This time will be open for players again."}</p>
                  <Submit className="danger">Yes, cancel it</Submit>
                </form>
              </details>
            )}
          </div>
        );
      })}
      {starts.length === 0 && <p className="card">This turf has no time slots. <Link href={`/owner/turfs/${turf.id}`}>Set the hours</Link></p>}

      {canClose.length > 0 && (
        <details className="card">
          <summary>Close the whole day</summary>
          <form action={setDay}>{where()}<input type="hidden" name="open" value="0" />
            <p>All {canClose.length} open times on {longDate(date)} will turn OFF. Bookings already made stay.</p>
            <Submit className="danger">Yes, close this day</Submit>
          </form>
        </details>
      )}
      {canOpen.length > 0 && <form action={setDay}>{where()}<input type="hidden" name="open" value="1" /><Submit className="secondary big">Turn ON all closed times</Submit></form>}
      <p className="center"><Link href={link(addDays(date, -1))}>See the day before</Link></p>
      <OwnerNav on="bookings" />
    </>
  );
}
