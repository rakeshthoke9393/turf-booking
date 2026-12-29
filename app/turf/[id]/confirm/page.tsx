import { notFound, redirect } from "next/navigation";
import { bookSlot } from "@/app/actions";
import AuthForm from "@/app/account/AuthForm";
import Submit from "@/app/Submit";
import { Header } from "@/app/ui";
import { currentCustomer } from "@/lib/customer-auth";
import { longDate } from "@/lib/dates";
import { activeBookings, getTurf } from "@/lib/db";
import { paymentChoices, paymentSettings } from "@/lib/payments";
import { isBookable, isValidDate, slotLabel, slotPrice, turfSlots } from "@/lib/slots.mjs";

export const dynamic = "force-dynamic";
export const metadata = { title: "Confirm booking" };

// Step 3: check the details and book. Someone without an account makes one right here.
export default async function Confirm({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const turf = await getTurf(id);
  if (!turf || !turf.active) notFound();
  const start = Number(sp.slot);
  if (!isValidDate(sp.date) || !sp.slot || !turfSlots(turf).includes(start)) redirect(`/turf/${turf.id}`);
  const date = sp.date!;
  const back = `/turf/${turf.id}?date=${date}`;
  const [bookings, customer, settings] = await Promise.all([activeBookings(turf.id, date), currentCustomer(), paymentSettings()]);
  if (!isBookable(date, start) || bookings.some((b) => b.start_hour === start)) {
    redirect(`${back}&error=${encodeURIComponent("That time is no longer free. Please pick another.")}`);
  }
  const choices = paymentChoices(settings);
  const price = slotPrice(turf, start);

  return (
    <>
      <Header title={customer ? "Confirm booking" : "Almost done"} back={back} />
      <div className="card summary">
        <strong>{turf.name}</strong>
        <span>{longDate(date)}</span>
        <span>{slotLabel(start, turf.slot_hours)}</span>
        <b className="price">₹{price}</b>
      </div>

      {!customer ? (
        <AuthForm mode={sp.mode === "login" ? "login" : "signup"} next={`/turf/${turf.id}/confirm?date=${date}&slot=${start}`} error={sp.error} />
      ) : (
        <form action={bookSlot}>
          {sp.error && <p className="error" role="alert">{sp.error}</p>}
          <input type="hidden" name="turf" value={turf.id} />
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="start" value={start} />
          <details className="card" open={Boolean(sp.error)}>
            <summary><span>Booking for <b>{customer.name}</b><br /><span className="muted">{customer.phone}</span></span><u>Change</u></summary>
            <label htmlFor="team">Your name or team name</label>
            <input id="team" name="team" maxLength={60} defaultValue={customer.name} />
            <label htmlFor="phone">Mobile number</label>
            <input id="phone" name="phone" inputMode="tel" defaultValue={customer.phone} />
          </details>
          {choices.length > 1 ? (
            <fieldset className="card">
              <legend>How do you want to pay?</legend>
              <label className="radio"><input type="radio" name="pay" value="online" defaultChecked /> Pay now (UPI or card)</label>
              <label className="radio"><input type="radio" name="pay" value="at_turf" /> Pay at the turf</label>
            </fieldset>
          ) : <input type="hidden" name="pay" value={choices[0]} />}
          {choices.length === 1 && choices[0] === "at_turf" && <p>Nothing to pay now. Pay ₹{price} at the turf before you play.</p>}
          <Submit className="big">{choices.length === 1 && choices[0] === "online" ? `Pay ₹${price} and book` : "Confirm booking"}</Submit>
        </form>
      )}
    </>
  );
}
