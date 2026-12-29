import Link from "next/link";
import { getAppInfo } from "@/lib/app-info";
import { Header } from "../ui";
import Contact from "../Contact";

export const dynamic = "force-dynamic";
export const metadata = { title: "Privacy policy · TurfBook" };

export default async function Privacy() {
  const info = await getAppInfo();
  return (
    <>
      <Header title="Privacy policy" back="/account/profile" />
      <p className="muted">Last updated: 29 December 2026. For the TurfBook website and the Turf Booking Android app{info.business && <>, run by {info.business}</>}.</p>

      <h2>What we collect</h2>
      <ul>
        <li><b>Account:</b> your name, mobile number and password. The password is stored only as a scrambled hash that nobody can read.</li>
        <li><b>Bookings:</b> team name, mobile number, turf, date, time, price and payment status.</li>
        <li><b>Online payments:</b> if you pay online, Razorpay handles the payment. We keep only the order and payment ID. We never see your card, UPI or bank details.</li>
        <li><b>Security:</b> your IP address with failed login and sign-up tries, removed after about one day, to stop password guessing.</li>
        <li><b>Forgot password:</b> if you ask for a new password, we keep the request until you make one, or for about 7 days. The turf sends the link to your mobile number on WhatsApp.</li>
      </ul>
      <p>We do not collect your location, contacts, photos or files. There are no ads and no tracking.</p>

      <h2>How we use it</h2>
      <p>To make and show your bookings, let the turf contact you about them, take payments, and keep accounts safe.</p>

      <h2>Who gets it</h2>
      <ul>
        <li>The turf you book sees your team name, mobile number and booking.</li>
        <li>Razorpay gets your mobile number and the amount when you pay online.</li>
        <li>Supabase (database) and Vercel (website hosting) store and process the data for us.</li>
      </ul>
      <p>We do not sell your data. If you tap the WhatsApp button, you send the booking details yourself through WhatsApp.</p>

      <h2>Security</h2>
      <p>Data travels over an encrypted (HTTPS) connection, and only our server and the admin can read the database.</p>

      <h2>How long we keep it, and deleting it</h2>
      <p>We keep your account until you delete it. You can <Link href="/delete-account">delete your account</Link> at any time. This removes your name and mobile number from our database and cancels your coming bookings. Turf, date, price and payment ID of old bookings stay as business records, without your name or number.</p>

      <h2>Children</h2>
      <p>TurfBook is not meant for children under 13. If you are under 18, ask a parent or guardian to book for you.</p>

      <h2 id="contact">Contact</h2>
      <Contact info={info} />
    </>
  );
}
