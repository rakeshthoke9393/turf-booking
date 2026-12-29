import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { currentCustomer } from "@/lib/customer-auth";
import { listTurfs, type Turf } from "@/lib/db";
import { slotPrice, turfSlots } from "@/lib/slots.mjs";
import Pending from "../Pending";
import LocationSelect from "./LocationSelect";
import { Header, Icon, PlayerNav } from "../ui";

export const dynamic = "force-dynamic";
export const metadata = { title: "Book a turf" };

const placeOf = (t: Turf) => t.area || t.city;

// Step 1: choose a location and a turf.
export default async function Book({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  // Opening the app logged out starts at the login page.
  if (!(await currentCustomer())) redirect("/account/login");
  const turfs = await listTurfs({ activeOnly: true });
  const places = [...new Set(turfs.map(placeOf).filter(Boolean))].sort();
  // The link wins, else the location picked last time.
  const wanted = sp.area ?? (await cookies()).get("location")?.value ?? "";
  const place = places.includes(wanted) ? wanted : "";

  return (
    <>
      <Header title="Choose a turf" />
      {places.length > 0 && <LocationSelect places={places} value={place} />}
      {turfs.length === 0 && <p className="card">No turf is open for booking right now. Please check again later.</p>}
      {turfs.filter((t) => !place || placeOf(t) === place).map((t) => {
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
