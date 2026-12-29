import Link from "next/link";
import { redirect } from "next/navigation";
import { listTurfs } from "@/lib/db";
import { slotPrice, turfSlots } from "@/lib/slots.mjs";
import Pending from "../Pending";
import { Header, Icon, PlayerNav } from "../ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Book a turf" };

// Step 1: choose a turf. Skipped while there is only one.
export default async function Book({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const turfs = await listTurfs({ activeOnly: true });
  if (turfs.length === 1) redirect(`/turf/${encodeURIComponent(turfs[0].id)}`);
  const areas = [...new Set(turfs.map((t) => t.area).filter(Boolean))].sort();
  const area = sp.area && areas.includes(sp.area) ? sp.area : "";

  return (
    <>
      <Header title="Choose a turf" />
      {areas.length > 1 && (
        <div className="pills">
          <Link href="/book" className={area ? "" : "on"}>All areas</Link>
          {areas.map((a) => <Link key={a} href={`/book?area=${encodeURIComponent(a)}`} className={a === area ? "on" : ""}>{a}</Link>)}
        </div>
      )}
      {turfs.length === 0 && <p className="card">No turf is open for booking right now. Please check again later.</p>}
      {turfs.filter((t) => !area || t.area === area).map((t) => {
        const prices = turfSlots(t).map((s) => slotPrice(t, s));
        return (
          <Link key={t.id} href={`/turf/${t.id}`} className="rowlink">
            <span>
              <strong>{t.name}</strong>
              <small>{[t.area, t.city].filter(Boolean).join(", ")}</small>
              <small>From ₹{prices.length ? Math.min(...prices) : t.price_per_slot} for {t.slot_hours} hour{t.slot_hours > 1 ? "s" : ""}</small>
            </span><Pending /><Icon name="next" />
          </Link>
        );
      })}
      <PlayerNav on="book" />
    </>
  );
}
