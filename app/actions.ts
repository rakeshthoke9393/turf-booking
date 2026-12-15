"use server";
import { redirect } from "next/navigation";
import { db, getTurf } from "@/lib/db";
import { isBookable, isValidDate, normalizePhone, slotStarts } from "@/lib/slots.mjs";

export async function bookSlot(formData: FormData) {
  const date = String(formData.get("date") || "");
  const start = Number(formData.get("start"));
  const team = String(formData.get("team") || "").trim().slice(0, 60);
  const phone = normalizePhone(formData.get("phone"));
  const back = (msg: string) => redirect(`/?date=${encodeURIComponent(date)}&slot=${start}&error=${encodeURIComponent(msg)}`);

  const turf = await getTurf();
  if (!isValidDate(date) || !slotStarts(turf.opening_hour, turf.closing_hour, turf.slot_hours).includes(start)) back("Please pick a valid slot.");
  if (!isBookable(date, start)) back("This slot can no longer be booked.");
  if (!team) back("Please enter your team name.");
  if (!phone) back("Please enter a valid 10 digit mobile number.");

  const { data, error } = await db().from("bookings")
    .insert({ turf_id: turf.id, date, start_hour: start, team_name: team, phone, price: turf.price_per_slot, status: "confirmed" })
    .select("id").single();
  if (error) {
    if (error.code === "23505") back("Sorry, someone just booked this slot. Please pick another.");
    throw new Error(error.message);
  }
  redirect(`/booking/${data!.id}`);
}
