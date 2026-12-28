import Link from "next/link";
import { currentCustomer } from "@/lib/customer-auth";

export default async function TopBar() {
  const c = await currentCustomer();
  return (
    <nav className="topbar">
      <Link href="/book" className="brand">TurfBook</Link>
      {c ? <Link href="/account">My bookings</Link> : <Link href="/account/login">Log in</Link>}
    </nav>
  );
}
