// Pure helpers for slots and dates. Times are India Standard Time.

export function slotStarts(opening, closing, length) {
  const out = [];
  for (let h = opening; h + length <= closing; h += length) out.push(h);
  return out;
}

export function formatHour(h) {
  const hh = h % 24;
  const suffix = hh < 12 ? "AM" : "PM";
  const twelve = hh % 12 === 0 ? 12 : hh % 12;
  return `${twelve} ${suffix}`;
}

export function slotLabel(start, length) {
  return `${formatHour(start)} – ${formatHour(start + length)}`;
}

// Current date (YYYY-MM-DD) and hour in India.
export function nowInIndia(now = new Date()) {
  const ist = new Date(now.getTime() + 330 * 60 * 1000);
  return { date: ist.toISOString().slice(0, 10), hour: ist.getUTCHours() + ist.getUTCMinutes() / 60 };
}

export function addDays(date, n) {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function isValidDate(s) {
  return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + "T00:00:00Z"));
}

// A slot can be booked if it is in the booking window and has not started.
export function isBookable(date, start, now = new Date(), daysAhead = 14) {
  const { date: today, hour } = nowInIndia(now);
  if (date < today || date > addDays(today, daysAhead)) return false;
  if (date === today && start <= hour) return false;
  return true;
}

// Indian mobile: 10 digits starting 6-9, optional +91 / 0 prefix. Returns +91XXXXXXXXXX or null.
export function normalizePhone(input) {
  const digits = String(input || "").replace(/\D/g, "");
  const m = digits.match(/^(?:91|0)?([6-9]\d{9})$/);
  return m ? `+91${m[1]}` : null;
}

// Slots a turf offers: every slot between opening and closing, minus closed ones.
export function turfSlots(turf) {
  const closed = new Set(turf.closed_slots || []);
  return slotStarts(turf.opening_hour, turf.closing_hour, turf.slot_hours).filter((s) => !closed.has(s));
}

// Price of one slot: its own price if set, else the turf's default price.
export function slotPrice(turf, start) {
  const p = Number((turf.slot_prices || {})[String(start)]);
  return Number.isFinite(p) && p > 0 ? Math.round(p) : turf.price_per_slot;
}

// Lowercase id from a name: "Shaurya Bhumi Turf" -> "shaurya-bhumi-turf".
export function slugify(s) {
  return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}
