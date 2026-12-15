export const DAYS_AHEAD = 14;
export function dayLabel(date: string) {
  const d = new Date(date + "T00:00:00Z");
  return { wd: d.toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }), dm: d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }) };
}
export function longDate(date: string) {
  return new Date(date + "T00:00:00Z").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
}
