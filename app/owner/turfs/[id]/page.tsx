import { notFound } from "next/navigation";
import Submit from "@/app/Submit";
import { Header } from "@/app/ui";
import { getTurf, type Turf } from "@/lib/db";
import { isOwner } from "@/lib/owner-auth";
import { formatHour, slotLabel, slotPrice, slotStarts } from "@/lib/slots.mjs";
import { deleteTurf, saveTurf } from "../../actions";
import Login from "../../Login";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit turf", robots: "noindex" };

const BLANK: Turf = { id: "", name: "", address: "", area: "", city: "Nashik", map_url: null, description: null, owner_phone: "", opening_hour: 6, closing_hour: 24, slot_hours: 2, price_per_slot: 1200, active: true, slot_prices: {}, closed_slots: [] };
const HOURS = Array.from({ length: 25 }, (_, i) => i);

export default async function EditTurf({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  if (!(await isOwner())) return <Login />;
  const isNew = id === "new";
  const t = isNew ? BLANK : await getTurf(id);
  if (!t) notFound();
  const closed = new Set(t.closed_slots || []);
  const starts = isNew ? [] : slotStarts(t.opening_hour, t.closing_hour, t.slot_hours);

  return (
    <>
      <Header title={isNew ? "Add a turf" : t.name} back="/owner/turfs" />
      {sp.error && <p className="error" role="alert">{sp.error}</p>}
      {sp.saved && <p className="ok" role="status">Saved. Players see the change now.</p>}
      <form action={saveTurf}>
        <input type="hidden" name="is_new" value={isNew ? "1" : "0"} />
        <input type="hidden" name="old_price" value={t.price_per_slot} />
        {!isNew && <input type="hidden" name="id" value={t.id} />}

        <section className="card">
          <h2>Price and hours</h2>
          <label htmlFor="price_per_slot">Price for one booking (₹)</label><input id="price_per_slot" name="price_per_slot" type="number" inputMode="numeric" min={1} required defaultValue={t.price_per_slot} />
          <div className="row">
            <div><label htmlFor="opening_hour">Opens at</label>
              <select id="opening_hour" name="opening_hour" defaultValue={t.opening_hour}>{HOURS.slice(0, 24).map((h) => <option key={h} value={h}>{formatHour(h)}</option>)}</select></div>
            <div><label htmlFor="closing_hour">Closes at</label>
              <select id="closing_hour" name="closing_hour" defaultValue={t.closing_hour}>{HOURS.slice(1).map((h) => <option key={h} value={h}>{h === 24 ? "12 AM" : formatHour(h)}</option>)}</select></div>
          </div>
          <label htmlFor="slot_hours">One booking is for</label>
          <select id="slot_hours" name="slot_hours" defaultValue={t.slot_hours}>{[1, 2, 3, 4, 5, 6].map((h) => <option key={h} value={h}>{h} hour{h > 1 ? "s" : ""}</option>)}</select>
          {starts.length > 0 && (
            <details>
              <summary>Different price for some times</summary>
              <p className="muted">Untick a time to stop it on all days. To stop it for one day only, use the ON/OFF switch in Bookings.</p>
              {starts.map((s) => (
                <div key={s} className="between slotrow">
                  <input type="hidden" name={`seen_${s}`} value="1" />
                  <label className="radio"><input type="checkbox" name={`open_${s}`} defaultChecked={!closed.has(s)} /> {slotLabel(s, t.slot_hours)}</label>
                  <span>₹ <input type="number" inputMode="numeric" min={1} name={`price_${s}`} aria-label={`Price for ${slotLabel(s, t.slot_hours)}`} defaultValue={slotPrice(t, s)} /></span>
                </div>
              ))}
            </details>
          )}
        </section>

        <section className="card">
          <h2>Turf details</h2>
          <label htmlFor="name">Turf name</label><input id="name" name="name" required defaultValue={t.name} />
          <label htmlFor="owner_phone">Your mobile number</label><input id="owner_phone" name="owner_phone" required defaultValue={t.owner_phone} type="tel" />
          <p className="muted">Players call or WhatsApp you on this number.</p>
          <label htmlFor="address">Full address</label><input id="address" name="address" defaultValue={t.address} />
          <div className="row">
            <div><label htmlFor="area">Area</label><input id="area" name="area" defaultValue={t.area} /></div>
            <div><label htmlFor="city">City</label><input id="city" name="city" defaultValue={t.city} /></div>
          </div>
          <label htmlFor="map_url">Google Maps link (optional)</label><input id="map_url" name="map_url" defaultValue={t.map_url ?? ""} placeholder="https://maps.app.goo.gl/…" />
          <label htmlFor="description">About, like parking or lights (optional)</label><input id="description" name="description" defaultValue={t.description ?? ""} />
          <label className="radio"><input type="checkbox" name="active" defaultChecked={t.active} /> Show this turf to players</label>
        </section>
        <Submit className="big">{isNew ? "Add turf" : "Save changes"}</Submit>
      </form>
      {!isNew && (
        <details className="card">
          <summary>Delete this turf</summary>
          <form action={deleteTurf}>
            <input type="hidden" name="id" value={t.id} />
            <p>This works only if the turf has never had a booking or a closed time. Otherwise, turn off &quot;Show this turf to players&quot; above.</p>
            <Submit className="danger">Yes, delete it</Submit>
          </form>
        </details>
      )}
    </>
  );
}
