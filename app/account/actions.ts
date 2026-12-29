"use server";
import { redirect } from "next/navigation";
import { currentCustomer, endSession, removeCustomer, startSession } from "@/lib/customer-auth";
import { db } from "@/lib/db";
import { authUrl, checkPassword, hashPassword, MIN_PASSWORD, safeNext } from "@/lib/password.mjs";
import { askForReset, clearResetRequest, customerForReset } from "@/lib/password-reset";
import { clientIp, recordAttempt, tooMany } from "@/lib/rate-limit";
import { normalizePhone, nowInIndia } from "@/lib/slots.mjs";

const PER_PHONE = 8, PER_IP = 60; // many phones share one IP on Indian mobile networks
const WAIT = "Too many tries. Please wait 15 minutes and try again.";

export async function signup(formData: FormData) {
  const next = safeNext(formData.get("next"), "/book");
  const fail = (msg: string) => redirect(authUrl("signup", next, msg));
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
  const next = safeNext(formData.get("next"), "/book");
  const fail = (msg: string) => redirect(authUrl("login", next, msg));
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

// Forgot password, step 1. The answer is the same whether or not the number has an account.
export async function askReset(formData: FormData) {
  const next = encodeURIComponent(safeNext(formData.get("next"), "/book"));
  const fail = (msg: string) => redirect(`/account/forgot?next=${next}&error=${encodeURIComponent(msg)}`);
  const phone = normalizePhone(formData.get("phone"));
  if (!phone) fail("Please enter a valid 10 digit mobile number.");
  const ip = `reset-ip:${await clientIp()}`;
  if (await tooMany(ip, PER_IP)) fail(WAIT);
  await recordAttempt(ip);
  await askForReset(phone!);
  redirect(`/account/forgot?next=${next}&sent=1`);
}

// Forgot password, step 2: the player opened the link and typed a new password.
export async function resetPassword(formData: FormData) {
  const token = String(formData.get("t") || "");
  const page = `/account/reset?t=${encodeURIComponent(token)}`;
  const fail = (msg: string) => redirect(`${page}&error=${encodeURIComponent(msg)}`);
  const password = String(formData.get("password") || "");
  if (password.length < MIN_PASSWORD || password.length > 200) fail(`Password must be at least ${MIN_PASSWORD} characters.`);
  if (password !== formData.get("again")) fail("The two passwords are not the same. Please type them again.");
  const c = await customerForReset(token);
  if (!c) redirect(page); // shows that the link is old or used
  // Matching the old hash too means one link can never set two passwords.
  const { data, error } = await db().from("customers").update({ password_hash: await hashPassword(password) })
    .eq("id", c.id).eq("password_hash", c.password_hash).select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) redirect(page);
  // Log out everywhere, and forget the wrong tries so the new password works at once.
  for (const { error: e } of await Promise.all([
    db().from("customer_sessions").delete().eq("customer_id", c.id),
    db().from("login_attempts").delete().eq("key", `login:${c.phone}`),
  ])) if (e) throw new Error(e.message);
  await clearResetRequest(c.id);
  redirect("/account/reset?done=1");
}

export async function logout() {
  await endSession();
  redirect("/account/login");
}

export async function saveProfile(formData: FormData) {
  const c = await currentCustomer();
  if (!c) redirect("/account/login");
  const name = String(formData.get("name") || "").trim().slice(0, 60);
  if (!name) redirect("/account/profile?error=" + encodeURIComponent("Please enter your name."));
  const { error } = await db().from("customers").update({ name }).eq("id", c.id);
  if (error) throw new Error(error.message);
  redirect("/account/profile?saved=1");
}

export async function deleteAccount(formData: FormData) {
  const c = await currentCustomer();
  if (!c) redirect("/account/login?next=/delete-account");
  if (formData.get("sure") !== "on") redirect("/delete-account?error=1");
  await removeCustomer(c.id, nowInIndia().date);
  await endSession();
  redirect("/delete-account?done=1");
}
