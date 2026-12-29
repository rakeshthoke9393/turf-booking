import Link from "next/link";
import { notFound } from "next/navigation";
import { activeBookings, getTurf, listTurfs } from "@/lib/db";
import { DAYS_AHEAD, longDate } from "@/lib/dates";
import { addDays, isBookable, isValidDate, nowInIndia, slotLabel, slotPrice, turfSlots } from "@/lib/slots.mjs";
import DayStrip from "@/app/DayStrip";
import Pending from "@/app/Pending";
import { Header, PlayerNav } from "@/app/ui";

export const dynamic = "force-dynamic";

const PARTS: [string, number, number][] = [["Morning", 0, 12], ["Afternoon", 12, 17], ["Evening", 17, 24]];

// Step 2: pick a day and tap a time. Tapping a time opens the confirm screen.
export default async function TurfPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const turfs = await listTurfs({ activeOnly: true });
  const turf = turfs.find((t) => t.id === id) ?? await getTurf(id);
  if (!turf || !turf.active) notFound();
  const starts = turfSlots(turf);
  const today = nowInIndia().date;
  const inWindow = isValidDate(sp.date) && sp.date! >= today && sp.date! <= addDays(today, DAYS_AHEAD);
  // Late in the day nothing is left for today, so open tomorrow instead.
  const date = inWindow ? sp.date! : starts.some((s) => isBookable(today, s)) ? today : addDays(today, 1);
  const taken = new Set((await activeBookings(turf.id, date)).map((b) => b.start_hour));
  const isFree = (s: number) => !taken.has(s) && isBookable(date, s);
  // Times that are already over are left out; booked ones stay, greyed.
  const shown = starts.filter((s) => isBookable(date, s));

  return (
    <>
      <Header title={turf.name} back={turfs.length > 1 ? "/book" : undefined} />
      <p className="muted">{turf.address}{turf.map_url && <> · <a href={turf.map_url}>Open map</a></>}</p>
      {sp.error && <p className="error" role="alert">{sp.error}</p>}

      <h2>1. Pick a day</h2>
      <DayStrip today={today} date={date} href={(d) => `/turf/${turf.id}?date=${d}`} />

      <h2>2. Tap a time to book</h2>
      <p className="muted">{longDate(date)}</p>
      {!shown.some(isFree) && <p className="card">No free time on this day. Please pick another day above.</p>}
      {PARTS.map(([name, from, to]) => {
        const slots = shown.filter((s) => s >= from && s < to);
        return slots.length > 0 && (
          <section key={name}>
            <h3>{name}</h3>
            <div className="slots">
              {slots.map((s) => isFree(s)
                ? <Link key={s} href={`/turf/${turf.id}/confirm?date=${date}&slot=${s}`} className="slot"><b>{slotLabel(s, turf.slot_hours)}</b>₹{slotPrice(turf, s)}<Pending /></Link>
                : <div key={s} className="slot taken"><b>{slotLabel(s, turf.slot_hours)}</b>Booked</div>)}
            </div>
          </section>
        );
      })}
      {turf.description && <><h2>About this turf</h2><p>{turf.description}</p></>}
      <PlayerNav on="book" />
    </>
  );
}
