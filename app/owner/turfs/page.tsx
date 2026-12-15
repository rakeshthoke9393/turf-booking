import Link from "next/link";
import { listTurfs } from "@/lib/db";
import { isOwner } from "@/lib/owner-auth";
import { formatHour } from "@/lib/slots.mjs";
import Login from "../Login";
import Nav from "../Nav";

export const dynamic = "force-dynamic";
export const metadata = { title: "Turfs", robots: "noindex" };

export default async function Turfs({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (!(await isOwner())) return <Login />;
  const turfs = await listTurfs();
  return (
    <>
      <Nav on="turfs" />
      <h1>Turfs</h1>
      {sp.deleted && <p className="ok">Turf deleted.</p>}
      <Link className="btn" href="/owner/turfs/new">+ Add turf</Link>
      {turfs.map((t) => (
        <Link key={t.id} href={`/owner/turfs/${t.id}`} className="card turf">
          <strong>{t.name} {!t.active && <span className="muted">(hidden)</span>}</strong>
          <span className="muted">{[t.area, t.city].filter(Boolean).join(", ")}</span>
          <span>{formatHour(t.opening_hour)} – {formatHour(t.closing_hour)} · {t.slot_hours}-hour slots · ₹{t.price_per_slot}</span>
        </Link>
      ))}
    </>
  );
}
