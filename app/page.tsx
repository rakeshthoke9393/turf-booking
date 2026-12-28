import Link from "next/link";

export const metadata = { title: "TurfBook · Book cricket turfs in Nashik" };

// Launch page: players go to booking, turf owners go to the admin panel.
export default function Launch() {
  return (
    <>
      <section className="hero">
        <div className="logo">🏏</div>
        <h1>TurfBook</h1>
        <p className="muted">Find a free cricket turf in Nashik and book your slot in one minute. No more calling turf after turf.</p>
      </section>

      <div className="roles">
        <Link href="/book" className="card role">
          <strong>⚽ I want to play</strong>
          <p className="muted">Pick your location, see free slots at every turf, book and pay.</p>
          <span className="btn">Book a turf</span>
        </Link>
        <Link href="/owner" className="card role">
          <strong>🏟️ I own a turf</strong>
          <p className="muted">Admin login: add your turf, set slots and prices, see bookings.</p>
          <span className="btn">Admin login</span>
        </Link>
      </div>

      <h2>How it works</h2>
      <ol className="steps">
        <li>Choose your location and date.</li>
        <li>Tap a free slot under the turf you like, then Book now.</li>
        <li>Pay online or at the turf. You get a booking confirmation, and the owner gets your booking.</li>
      </ol>
    </>
  );
}
