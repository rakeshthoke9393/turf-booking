import Link from "next/link";
import type { ReactNode } from "react";
import Pending from "./Pending";

const PATHS = {
  ball: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM5.8 5.6c2.6 3.6 2.6 9.2 0 12.8M18.2 5.6c-2.6 3.6-2.6 9.2 0 12.8",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  person: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21c.6-4 3.8-6 8-6s7.4 2 8 6",
  people: "M9 5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM2.5 20c.5-3.6 3-5.2 6.5-5.2s6 1.6 6.5 5.2M16 5.3a3.5 3.5 0 0 1 0 6.4M18 15.2c2 .7 3.2 2.3 3.5 4.8",
  turf: "M3 5h18v14H3zM12 5v14M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z",
  more: "M4 7h16M4 12h16M4 17h16",
  back: "M15 5l-7 7 7 7",
  next: "M9 5l7 7-7 7",
};
export function Icon({ name }: { name: keyof typeof PATHS }) {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>;
}

// Top of every screen: a back arrow where there is somewhere to go back to, and the screen's name.
export function Header({ title, back }: { title: ReactNode; back?: string }) {
  return (
    <header className="head">
      {back && <Link href={back} className="back" aria-label="Back"><Icon name="back" /></Link>}
      <h1>{title}</h1>
    </header>
  );
}

type Tab = { key: string; href: string; label: string; icon: keyof typeof PATHS };
function Tabs({ tabs, on }: { tabs: Tab[]; on: string }) {
  return (
    <nav className="nav" aria-label="Main menu">
      {tabs.map((t) => (
        <Link key={t.key} href={t.href} className={t.key === on ? "on" : ""} aria-current={t.key === on ? "page" : undefined}>
          <Icon name={t.icon} />{t.label}<Pending />
        </Link>
      ))}
    </nav>
  );
}
export function PlayerNav({ on }: { on: "book" | "bookings" | "account" }) {
  return <Tabs on={on} tabs={[
    { key: "book", href: "/book", label: "Book", icon: "ball" },
    { key: "bookings", href: "/account", label: "My bookings", icon: "calendar" },
    { key: "account", href: "/account/profile", label: "Account", icon: "person" },
  ]} />;
}
export function OwnerNav({ on }: { on: "bookings" | "turfs" | "customers" | "more" }) {
  return <Tabs on={on} tabs={[
    { key: "bookings", href: "/owner", label: "Bookings", icon: "calendar" },
    { key: "turfs", href: "/owner/turfs", label: "My turfs", icon: "turf" },
    { key: "customers", href: "/owner/customers", label: "Players", icon: "people" },
    { key: "more", href: "/owner/more", label: "More", icon: "more" },
  ]} />;
}

// A row that opens another screen.
export function RowLink({ href, title, note }: { href: string; title: ReactNode; note?: ReactNode }) {
  return (
    <Link href={href} className="rowlink">
      <span><strong>{title}</strong>{note && <small>{note}</small>}</span><Pending /><Icon name="next" />
    </Link>
  );
}
