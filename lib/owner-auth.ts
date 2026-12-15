import "server-only";
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE = "owner_session";
function token() {
  const pw = process.env.OWNER_PASSWORD;
  if (!pw) throw new Error("OWNER_PASSWORD must be set");
  return createHmac("sha256", pw).update("owner-session-v1").digest("hex");
}
export function passwordMatches(input: string) {
  const pw = process.env.OWNER_PASSWORD || "";
  const a = Buffer.from(input), b = Buffer.from(pw);
  return pw.length > 0 && a.length === b.length && timingSafeEqual(a, b);
}
export async function isOwner() {
  return (await cookies()).get(COOKIE)?.value === token();
}
export async function setOwnerCookie() {
  (await cookies()).set(COOKIE, token(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 60 * 60 * 24 * 30, path: "/" });
}
export async function clearOwnerCookie() {
  (await cookies()).delete(COOKIE);
}
