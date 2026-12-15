import Link from "next/link";
import { notFound } from "next/navigation";
import { getTurf, type Turf } from "@/lib/db";
import { isOwner } from "@/lib/owner-auth";
import { formatHour, slotLabel, slotPrice, slotStarts } from "@/lib/slots.mjs";
import { deleteTurf, saveTurf } from "../../actions";
import Login from "../../Login";
import Nav from "../../Nav";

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
      <Nav on="turfs" />
      <p><Link href="/owner/turfs">← All turfs</Link></p>
      <h1>{isNew ? "Add turf" : t.name}</h1>
      {sp.error && <p className="error">{sp.error}</p>}
      {sp.saved && <p className="ok">Saved.</p>}
      <form action={saveTurf} className="card">
        <input type="hidden" name="is_new" value={isNew ? "1" : "0"} />
        <input type="hidden" name="old_price" value={t.price_per_slot} />
        {isNew ? (
          <><label htmlFor="id">Short ID (used in the link, optional)</label><input id="id" name="id" placeholder="e.g. green-field-cidco" /></>
        ) : <input type="hidden" name="id" value={t.id} />}
        <label htmlFor="name">Turf name</label><input id="name" name="name" required defaultValue={t.name} />
        <label htmlFor="area">Area</label><input id="area" name="area" defaultValue={t.area} placeholder="e.g. Gangapur Road" />
        <label htmlFor="city">City</label><input id="city" name="city" defaultValue={t.city} />
        <label htmlFor="address">Full address</label><input id="address" name="address" defaultValue={t.address} />
        <label htmlFor="map_url">Google Maps link</label><input id="map_url" name="map_url" defaultValue={t.map_url ?? ""} placeholder="https://maps.app.goo.gl/…" />
        <label htmlFor="description">About (pitch, parking, lights…)</label><input id="description" name="description" defaultValue={t.description ?? ""} />
        <label htmlFor="owner_phone">Owner mobile (gets WhatsApp booking messages)</label><input id="owner_phone" name="owner_phone" required defaultValue={t.owner_phone} inputMode="tel" />
        <div className="row">
          <div><label htmlFor="opening_hour">Opens at</label>
            <select id="opening_hour" name="opening_hour" defaultValue={t.opening_hour}>{HOURS.slice(0, 24).map((h) => <option key={h} value={h}>{formatHour(h)}</option>)}</select></div>
          <div><label htmlFor="closing_hour">Closes at</label>
            <select id="closing_hour" name="closing_hour" defaultValue={t.closing_hour}>{HOURS.slice(1).map((h) => <option key={h} value={h}>{h === 24 ? "12 AM (midnight)" : formatHour(h)}</option>)}</select></div>
          <div><label htmlFor="slot_hours">Slot length</label>
            <select id="slot_hours" name="slot_hours" defaultValue={t.slot_hours}>{[1, 2, 3, 4].map((h) => <option key={h} value={h}>{h} hour{h > 1 ? "s" : ""}</option>)}</select></div>
        </div>
        <label htmlFor="price_per_slot">Price per slot (₹)</label><input id="price_per_slot" name="price_per_slot" type="number" min={1} required defaultValue={t.price_per_slot} />
        <label className="radio"><input type="checkbox" name="active" defaultChecked={t.active} /> Show to teams (untick to hide this turf)</label>

        {starts.length > 0 && (
          <>
            <h2>Slots and prices</h2>
            <p className="muted">Change a price for one slot (for example evening slots), or untick a slot to stop offering it. Save after changing the hours above to see the new slots.</p>
            <table>
              <thead><tr><th>Slot</th><th>Open</th><th>Price ₹</th></tr></thead>
              <tbody>
                {starts.map((s) => (
                  <tr key={s}>
                    <td>{slotLabel(s, t.slot_hours)}</td>
                    <td><input type="hidden" name={`seen_${s}`} value="1" /><input type="checkbox" name={`open_${s}`} defaultChecked={!closed.has(s)} style={{ width: "auto" }} /></td>
                    <td><input type="number" min={1} name={`price_${s}`} defaultValue={slotPrice(t, s)} style={{ width: 100, padding: 6 }} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        <button type="submit">{isNew ? "Add turf" : "Save"}</button>
      </form>
      {!isNew && (
        <form action={deleteTurf} className="card">
          <input type="hidden" name="id" value={t.id} />
          <strong>Delete turf</strong>
          <p className="muted">Only works if the turf has no bookings. Otherwise untick &quot;Show to teams&quot; above.</p>
          <button className="danger">Delete {t.name}</button>
        </form>
      )}
    </>
  );
}
