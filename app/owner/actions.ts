"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { activeBookings, CLOSED_NOTE, db, getTurf, releaseStalePending } from "@/lib/db";
import { clearOwnerCookie, isOwner, ownerLoginMatches, ownerPasswordMatches, saveOwnerLogin, setOwnerCookie } from "@/lib/owner-auth";
import { paymentSettings, savePaymentSettings, type PaymentMode } from "@/lib/payments";
import { saveAppInfo } from "@/lib/app-info";
import { removeCustomer } from "@/lib/customer-auth";
import { clearResetRequest } from "@/lib/password-reset";
import { hashPassword, MIN_PASSWORD } from "@/lib/password.mjs";
import { clientIp, recordAttempt, tooMany } from "@/lib/rate-limit";
import { isBookable, isValidDate, normalizePhone, nowInIndia, slotStarts, slugify, turfSlots } from "@/lib/slots.mjs";

export async function login(formData: FormData) {
  const key = `owner-ip:${await clientIp()}`;
  if (await tooMany(key, 10)) redirect("/owner?error=wait");
  if (!(await ownerLoginMatches(normalizePhone(formData.get("phone")), String(formData.get("password") || "")))) {
    await recordAttempt(key);
    redirect("/owner?error=1");
  }
  await setOwnerCookie();
  redirect("/owner");
}
export async function logout() {
  await clearOwnerCookie();
  redirect("/");
}
async function guard() {
  if (!(await isOwner())) redirect("/owner");
}
export async function changeOwnerLogin(formData: FormData) {
  await guard();
  const fail = (msg: string) => redirect(`/owner/login-details?error=${encodeURIComponent(msg)}`);
  const phone = normalizePhone(formData.get("phone"));
  const password = String(formData.get("password") || "");
  if (!phone) fail("Please enter a valid 10 digit mobile number.");
  if (password.length < MIN_PASSWORD || password.length > 200) fail(`Password must be at least ${MIN_PASSWORD} characters.`);
  const key = `owner-ip:${await clientIp()}`;
  if (await tooMany(key, 10)) fail("Too many tries. Please wait 15 minutes.");
  if (!(await ownerPasswordMatches(String(formData.get("old") || "")))) {
    await recordAttempt(key);
    fail("The password you use now is wrong.");
  }
  await saveOwnerLogin(phone!, password);
  redirect("/owner/login-details?saved=1");
}
function safeBack(v: FormDataEntryValue | null) {
  const s = String(v || "");
  return s.startsWith("/owner") ? s : "/owner";
}

// Save a phone or walk-in booking, so players cannot book the same time.
export async function blockSlot(formData: FormData) {
  await guard();
  const turfId = String(formData.get("turf"));
  const date = String(formData.get("date"));
  const start = Number(formData.get("start"));
  const note = String(formData.get("note") || "").trim().slice(0, 60) || CLOSED_NOTE;
  const turf = await getTurf(turfId);
  const back = `/owner?turf=${encodeURIComponent(turfId)}&date=${date}`;
  if (!turf || !isValidDate(date) || !turfSlots(turf).includes(start)) redirect(back);
  const { error } = await db().from("bookings").insert({ turf_id: turf.id, date, start_hour: start, team_name: note, phone: "-", status: "blocked", price: 0 });
  if (error && error.code !== "23505") throw new Error(error.message);
  revalidatePath("/owner");
  redirect(back);
}

// Switch times ON or OFF for one day. Real bookings are never touched.
async function switchTimes(formData: FormData, pick: (starts: number[]) => number[]) {
  await guard();
  const turfId = String(formData.get("turf"));
  const date = String(formData.get("date"));
  const back = `/owner?turf=${encodeURIComponent(turfId)}&date=${encodeURIComponent(date)}`;
  const turf = await getTurf(turfId);
  if (!turf || !isValidDate(date)) redirect("/owner");
  const starts = pick(turfSlots(turf)).filter((s) => isBookable(date, s));
  if (starts.length > 0 && formData.get("open") === "1") {
    const { error } = await db().from("bookings").update({ status: "cancelled" })
      .eq("turf_id", turf.id).eq("date", date).in("start_hour", starts).eq("status", "blocked").eq("team_name", CLOSED_NOTE);
    if (error) throw new Error(error.message);
  } else {
    const taken = new Set((await activeBookings(turf.id, date)).map((b) => b.start_hour));
    for (const start_hour of starts.filter((s) => !taken.has(s))) {
      await releaseStalePending(turf.id, date, start_hour);
      const { error } = await db().from("bookings").insert({ turf_id: turf.id, date, start_hour, team_name: CLOSED_NOTE, phone: "-", status: "blocked", price: 0 });
      if (error && error.code !== "23505") throw new Error(error.message); // 23505: a player booked it just now
    }
  }
  revalidatePath("/owner");
  redirect(back);
}
export async function setSlot(formData: FormData) {
  await switchTimes(formData, (starts) => starts.filter((s) => s === Number(formData.get("start"))));
}
export async function setDay(formData: FormData) {
  await switchTimes(formData, (starts) => starts);
}

// Cancel a team booking or free a blocked slot.
export async function cancelBooking(formData: FormData) {
  await guard();
  const { error } = await db().from("bookings").update({ status: "cancelled" }).eq("id", String(formData.get("id")));
  if (error) throw new Error(error.message);
  revalidatePath("/owner");
  redirect(safeBack(formData.get("back")));
}

function int(v: FormDataEntryValue | null, min: number, max: number) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}

// Add a new turf or save changes to one.
export async function saveTurf(formData: FormData) {
  await guard();
  const isNew = formData.get("is_new") === "1";
  const id = isNew ? slugify(formData.get("id") || formData.get("name")) : String(formData.get("id"));
  const fail = (msg: string) => redirect(`/owner/turfs/${isNew ? "new" : encodeURIComponent(id)}?error=${encodeURIComponent(msg)}`);
  const name = String(formData.get("name") || "").trim().slice(0, 80);
  const opening = int(formData.get("opening_hour"), 0, 23);
  const closing = int(formData.get("closing_hour"), 1, 24);
  const slotHours = int(formData.get("slot_hours"), 1, 6);
  const price = int(formData.get("price_per_slot"), 1, 100000);
  const phone = normalizePhone(formData.get("owner_phone"));
  if (!id) fail("Please enter a turf name.");
  if (!name) fail("Please enter a turf name.");
  if (opening === null || closing === null || closing <= opening) fail("Closing time must be after opening time.");
  if (slotHours === null || slotHours > closing! - opening!) fail("Slot length does not fit in the opening hours.");
  if (price === null) fail("Please enter a price.");
  if (!phone) fail("Please enter the owner's 10 digit mobile number.");

  // Per-slot prices and open/closed, only for slots that exist with these hours.
  const starts = slotStarts(opening!, closing!, slotHours!);
  const oldPrice = int(formData.get("old_price"), 1, 100000);
  const slotPrices: Record<string, number> = {};
  const closed: number[] = [];
  for (const s of starts) {
    // A slot still showing the old default price follows the new default price.
    const p = int(formData.get(`price_${s}`), 1, 100000);
    if (p !== null && p !== price && p !== oldPrice) slotPrices[String(s)] = p;
    if (formData.has(`seen_${s}`) && !formData.has(`open_${s}`)) closed.push(s);
  }
  const row = {
    name, area: String(formData.get("area") || "").trim().slice(0, 60), city: String(formData.get("city") || "").trim().slice(0, 60) || "Nashik",
    address: String(formData.get("address") || "").trim().slice(0, 200), map_url: String(formData.get("map_url") || "").trim().slice(0, 500) || null,
    description: String(formData.get("description") || "").trim().slice(0, 500) || null,
    owner_phone: phone!, opening_hour: opening!, closing_hour: closing!, slot_hours: slotHours!, price_per_slot: price!,
    active: formData.get("active") === "on", slot_prices: slotPrices, closed_slots: closed,
  };
  if (row.map_url && !/^https:\/\//.test(row.map_url)) fail("Map link must start with https://");
  if (isNew) {
    const { error } = await db().from("turfs").insert({ id, ...row });
    if (error?.code === "23505") fail("A turf with this ID already exists. Pick another ID.");
    if (error) throw new Error(error.message);
  } else {
    const { error } = await db().from("turfs").update(row).eq("id", id);
    if (error) throw new Error(error.message);
  }
  revalidatePath("/owner/turfs");
  redirect(`/owner/turfs/${id}?saved=1`);
}

// Delete a turf. Only allowed when it has no bookings; otherwise hide it.
export async function deleteTurf(formData: FormData) {
  await guard();
  const id = String(formData.get("id"));
  const { count } = await db().from("bookings").select("id", { count: "exact", head: true }).eq("turf_id", id);
  if ((count ?? 0) > 0) redirect(`/owner/turfs/${encodeURIComponent(id)}?error=${encodeURIComponent("This turf has bookings, so it cannot be deleted. Turn off 'Show this turf to players' instead.")}`);
  const { error } = await db().from("turfs").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/owner/turfs");
  redirect("/owner/turfs?deleted=1");
}

export async function savePayments(formData: FormData) {
  await guard();
  const old = await paymentSettings();
  const mode = String(formData.get("mode")) as PaymentMode;
  const keep = (field: string, prev: string) => String(formData.get(field) || "").trim() || prev;
  await savePaymentSettings({
    mode: ["at_turf", "online", "both"].includes(mode) ? mode : "at_turf",
    razorpay_key_id: String(formData.get("razorpay_key_id") || "").trim(),
    razorpay_key_secret: formData.get("clear_keys") === "on" ? "" : keep("razorpay_key_secret", old.razorpay_key_secret),
    razorpay_webhook_secret: formData.get("clear_keys") === "on" ? "" : keep("razorpay_webhook_secret", old.razorpay_webhook_secret),
  });
  redirect("/owner/payments?saved=1");
}

// Edit a customer, or set a new password for someone who forgot theirs.
export async function saveCustomer(formData: FormData) {
  await guard();
  const id = String(formData.get("id"));
  const fail = (msg: string) => redirect(`/owner/customers?error=${encodeURIComponent(msg)}`);
  const name = String(formData.get("name") || "").trim().slice(0, 60);
  const phone = normalizePhone(formData.get("phone"));
  const password = String(formData.get("password") || "");
  if (!name) fail("Please enter a name.");
  if (!phone) fail("Please enter a valid 10 digit mobile number.");
  if (password && password.length < MIN_PASSWORD) fail(`Password must be at least ${MIN_PASSWORD} characters.`);
  const { error } = await db().from("customers").update({ name, phone, ...(password ? { password_hash: await hashPassword(password) } : {}) }).eq("id", id);
  if (error?.code === "23505") fail("Another customer already uses this mobile number.");
  if (error) throw new Error(error.message);
  // A new password logs the customer out everywhere.
  if (password) {
    const { error: e } = await db().from("customer_sessions").delete().eq("customer_id", id);
    if (e) throw new Error(e.message);
    await clearResetRequest(id);
  }
  redirect("/owner/customers?saved=1");
}

// Remove a "forgot password" request from the list.
export async function dismissReset(formData: FormData) {
  await guard();
  await clearResetRequest(String(formData.get("id")));
  redirect("/owner/customers");
}

export async function deleteCustomer(formData: FormData) {
  await guard();
  if (formData.get("sure") !== "on") redirect("/owner/customers");
  await removeCustomer(String(formData.get("id")), nowInIndia().date);
  redirect("/owner/customers?deleted=1");
}

export async function saveInfo(formData: FormData) {
  await guard();
  const fail = (msg: string) => redirect(`/owner/app-info?error=${encodeURIComponent(msg)}`);
  const email = String(formData.get("email") || "").trim().slice(0, 120);
  const rawPhone = String(formData.get("phone") || "").trim();
  const phone = rawPhone ? normalizePhone(rawPhone) : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail("Please enter a valid email.");
  if (phone === null) fail("Please enter a valid 10 digit mobile number.");
  await saveAppInfo({ business: String(formData.get("business") || "").trim().slice(0, 80), email, phone: phone! });
  redirect("/owner/app-info?saved=1");
}
