"use server";
import { redirect } from "next/navigation";
import { currentCustomer, endSession, removeCustomer, startSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { checkPassword, hashPassword, MIN_PASSWORD, safeNext } from "@/lib/password.mjs";
import { clientIp, recordAttempt, tooMany } from "@/lib/rate-limit";
import { normalizePhone, nowInIndia } from "@/lib/slots.mjs";

const PER_PHONE = 8, PER_IP = 60; // many phones share one IP on Indian mobile networks
const WAIT = "Too many tries. Please wait 15 minutes and try again.";

export async function signup(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const fail = (msg: string) => redirect(`/account/signup?next=${encodeURIComponent(next)}&error=${encodeURIComponent(msg)}`);
  const name = String(formData.get("name") || "").trim().slice(0, 60);
  const phone = normalizePhone(formData.get("phone"));
  const password = String(formData.get("password") || "");
  if (!name) fail("Please enter your name.");
  if (!phone) fail("Please enter a valid 10 digit mobile number.");
  if (password.length < MIN_PASSWORD || password.length > 200) fail(`Password must be at least ${MIN_PASSWORD} characters.`);
  const ip = `signup-ip:${await clientIp()}`;
  if (await tooMany(ip, PER_IP)) fail(WAIT);
  await recordAttempt(ip);
  const { data, error } = await db().from("customers").insert({ name, phone, password_hash: await hashPassword(password) }).select("id").single();
  if (error?.code === "23505") fail("This mobile number already has an account. Please log in.");
  if (error) throw new Error(error.message);
  await startSession(data!.id);
  redirect(next);
}

export async function login(formData: FormData) {
  const next = safeNext(formData.get("next"));
  const fail = (msg: string) => redirect(`/account/login?next=${encodeURIComponent(next)}&error=${encodeURIComponent(msg)}`);
  const phone = normalizePhone(formData.get("phone"));
  if (!phone) fail("Please enter a valid 10 digit mobile number.");
  const keys = [`login:${phone}`, `login-ip:${await clientIp()}`];
  if ((await tooMany(keys[0], PER_PHONE)) || (await tooMany(keys[1], PER_IP))) fail(WAIT);
  const { data, error } = await db().from("customers").select("id,password_hash").eq("phone", phone!).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || !(await checkPassword(String(formData.get("password") || ""), data.password_hash))) {
    await recordAttempt(...keys);
    fail("Wrong mobile number or password.");
  }
  await startSession(data!.id);
  redirect(next);
}

export async function logout() {
  await endSession();
  redirect("/book");
}

export async function saveProfile(formData: FormData) {
  const c = await currentCustomer();
  if (!c) redirect("/account/login");
  const name = String(formData.get("name") || "").trim().slice(0, 60);
  if (!name) redirect("/account?error=" + encodeURIComponent("Please enter your name."));
  const { error } = await db().from("customers").update({ name }).eq("id", c.id);
  if (error) throw new Error(error.message);
  redirect("/account?saved=1");
}

export async function deleteAccount(formData: FormData) {
  const c = await currentCustomer();
  if (!c) redirect("/account/login?next=/delete-account");
  if (formData.get("sure") !== "on") redirect("/delete-account?error=1");
  await removeCustomer(c.id, nowInIndia().date);
  await endSession();
  redirect("/delete-account?done=1");
}
