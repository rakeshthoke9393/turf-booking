import Link from "next/link";

export const metadata = { title: "TurfBook · Book a turf in Nashik" };

// Launch page: players go to booking, turf owners go to the admin panel.
export default function Launch() {
  return (
    <section className="hero">
      <h1>TurfBook</h1>
      <p>Book a turf in Nashik. Pick a day, pick a time, done.</p>
      <Link href="/book" className="btn big">Book a turf</Link>
      <p className="muted">Own a turf? <Link href="/owner">Owner login</Link></p>
    </section>
  );
}
