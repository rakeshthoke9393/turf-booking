import Link from "next/link";
import { Header, OwnerNav, RowLink } from "@/app/ui";
import { listTurfs } from "@/lib/db";
import { isOwner } from "@/lib/owner-auth";
import { formatHour } from "@/lib/slots.mjs";
import Login from "../Login";

export const dynamic = "force-dynamic";
export const metadata = { title: "My turfs", robots: "noindex" };

export default async function Turfs({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  if (!(await isOwner())) return <Login />;
  const turfs = await listTurfs();
  return (
    <>
      <Header title="My turfs" />
      {sp.deleted && <p className="ok" role="status">Turf deleted.</p>}
      <p className="muted">Tap a turf to change its price, hours or details.</p>
      {turfs.map((t) => (
        <RowLink key={t.id} href={`/owner/turfs/${t.id}`} title={t.name}
          note={<>{!t.active && <>Hidden from players<br /></>}{formatHour(t.opening_hour)} to {formatHour(t.closing_hour)}, ₹{t.price_per_slot} for {t.slot_hours} hour{t.slot_hours > 1 ? "s" : ""}</>} />
      ))}
      <Link className="btn big outline" href="/owner/turfs/new">Add a turf</Link>
      <OwnerNav on="turfs" />
    </>
  );
}
