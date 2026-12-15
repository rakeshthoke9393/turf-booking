"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db, getTurf } from "@/lib/db";
import { clearOwnerCookie, isOwner, passwordMatches, setOwnerCookie } from "@/lib/owner-auth";
import { isValidDate, slotStarts } from "@/lib/slots.mjs";

export async function login(formData: FormData) {
  if (!passwordMatches(String(formData.get("password") || ""))) redirect("/owner?error=1");
  await setOwnerCookie();
  redirect("/owner");
}
export async function logout() {
  await clearOwnerCookie();
  redirect("/owner");
}
async function guard() {
  if (!(await isOwner())) redirect("/owner");
}

// Block a slot for a phone or walk-in booking (optionally with the team's name).
export async function blockSlot(formData: FormData) {
  await guard();
  const date = String(formData.get("date"));
  const start = Number(formData.get("start"));
  const note = String(formData.get("note") || "").trim().slice(0, 60) || "Blocked by owner";
  const turf = await getTurf();
  if (!isValidDate(date) || !slotStarts(turf.opening_hour, turf.closing_hour, turf.slot_hours).includes(start)) redirect(`/owner?date=${date}`);
  const { error } = await db().from("bookings").insert({ turf_id: turf.id, date, start_hour: start, team_name: note, phone: "-", status: "blocked", price: 0 });
  if (error && error.code !== "23505") throw new Error(error.message);
  revalidatePath("/owner");
  redirect(`/owner?date=${date}`);
}

// Cancel a team booking or free a blocked slot.
export async function cancelBooking(formData: FormData) {
  await guard();
  const id = String(formData.get("id"));
  const date = String(formData.get("date"));
  const { error } = await db().from("bookings").update({ status: "cancelled" }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/owner");
  redirect(`/owner?date=${date}`);
}
