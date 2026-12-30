import Link from "next/link";
import Brand from "./Brand";
import Pending from "./Pending";
import { Icon } from "./ui";

export const metadata = { title: "BookMyTurf · Book a turf in Nashik" };

// First screen of the app and after every logout: choose player or owner, then log in.
export default function Start() {
  return (
    <>
      <Brand />
      <nav className="choose" aria-label="Who are you?">
        <Link href="/account/login"><Icon name="ball" /><strong>Turf player</strong><span>Book a turf</span><Pending /></Link>
        <Link href="/owner"><Icon name="turf" /><strong>Turf owner</strong><span>Manage my turf</span><Pending /></Link>
      </nav>
      <p className="muted center"><Link href="/privacy#contact">Help</Link> · <Link href="/privacy">Privacy policy</Link></p>
    </>
  );
}
