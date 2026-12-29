import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getSetting, listTurfs, setSetting } from "@/lib/db";
import { checkPassword, hashPassword } from "@/lib/password.mjs";

const COOKIE = "owner_session";

// The ID and password the owner chose in the panel. Until then the ID is the owner mobile number of a turf
// and the password is OWNER_PASSWORD. Changing OWNER_PASSWORD in Vercel makes the saved login invalid ("made_with"
// no longer matches), so an owner who forgot the password can always get back in.
type Saved = { phone: string; password_hash: string; made_with: string };

function envPassword() {
  const pw = process.env.OWNER_PASSWORD;
  if (!pw) throw new Error("OWNER_PASSWORD must be set");
  return pw;
}
const madeWith = () => createHmac("sha256", process.env.SUPABASE_SERVICE_ROLE_KEY || "").update("owner-login:" + envPassword()).digest("hex");
const savedLogin = cache(async (): Promise<Saved | null> => {
  const s = await getSetting<Saved | null>("owner_login", null);
  return s && s.made_with === madeWith() ? s : null;
});
const token = (saved: Saved | null) => createHmac("sha256", envPassword()).update("owner-session-v1" + (saved?.password_hash ?? "")).digest("hex");
function same(input: string, want: string) {
  const a = Buffer.from(input), b = Buffer.from(want);
  return b.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}

export async function ownerPasswordMatches(password: string) {
  const saved = await savedLogin();
  return saved ? checkPassword(password, saved.password_hash) : same(password, envPassword());
}
export async function ownerLoginMatches(phone: string | null, password: string) {
  const saved = await savedLogin();
  const idOk = Boolean(phone) && (saved ? saved.phone === phone : (await listTurfs()).some((t) => t.owner_phone === phone));
  return (await ownerPasswordMatches(password)) && idOk;
}
export async function ownerId() {
  return (await savedLogin())?.phone ?? (await listTurfs())[0]?.owner_phone ?? "";
}
export async function isOwner() {
  const got = (await cookies()).get(COOKIE)?.value;
  return Boolean(got) && same(got!, token(await savedLogin()));
}

async function setCookie(saved: Saved | null) {
  (await cookies()).set(COOKIE, token(saved), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 60 * 60 * 24 * 30, path: "/" });
}
export async function setOwnerCookie() {
  await setCookie(await savedLogin());
}
export async function clearOwnerCookie() {
  (await cookies()).delete(COOKIE);
}
// Logs the owner out on every other phone, because the session depends on the password.
export async function saveOwnerLogin(phone: string, password: string) {
  const saved = { phone, password_hash: await hashPassword(password), made_with: madeWith() };
  await setSetting("owner_login", saved);
  await setCookie(saved);
}
