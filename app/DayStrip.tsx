import Link from "next/link";
import { DAYS_AHEAD, dayLabel } from "@/lib/dates";
import { addDays } from "@/lib/slots.mjs";
import Pending from "./Pending";

export default function DayStrip({ today, date, href }: { today: string; date: string; href: (d: string) => string }) {
  return (
    <div className="dates">
      {Array.from({ length: DAYS_AHEAD + 1 }, (_, i) => addDays(today, i)).map((d, i) => {
        const l = dayLabel(d);
        return (
          <Link key={d} href={href(d)} scroll={false} className={`date ${d === date ? "on" : ""}`} aria-current={d === date ? "date" : undefined}>
            <b>{i === 0 ? "Today" : i === 1 ? "Tomorrow" : l.wd}</b>{l.dm}<Pending />
          </Link>
        );
      })}
    </div>
  );
}
