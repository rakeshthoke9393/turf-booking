import Link from "next/link";
import { logout } from "./actions";

export default function Nav({ on }: { on: "bookings" | "turfs" | "customers" | "payments" | "app-info" }) {
  return (
    <nav className="tabs">
      <Link href="/owner" className={on === "bookings" ? "on" : ""}>Bookings</Link>
      <Link href="/owner/turfs" className={on === "turfs" ? "on" : ""}>Turfs</Link>
      <Link href="/owner/customers" className={on === "customers" ? "on" : ""}>Customers</Link>
      <Link href="/owner/payments" className={on === "payments" ? "on" : ""}>Payments</Link>
      <Link href="/owner/app-info" className={on === "app-info" ? "on" : ""}>App info</Link>
      <form action={logout}><button className="secondary">Log out</button></form>
    </nav>
  );
}
