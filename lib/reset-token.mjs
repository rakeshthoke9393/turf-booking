// The secret part of a "make a new password" link. Nothing is stored: the link is signed with the server's key
// together with the current password hash, so it stops working once the password changes.
import { createHmac, timingSafeEqual } from "node:crypto";

export const RESET_HOURS = 24;

const sign = (secret, id, expires, passwordHash) =>
  createHmac("sha256", secret).update(`password-reset-v1:${id}:${expires}:${passwordHash}`).digest("base64url");

export function makeResetToken(secret, id, passwordHash, now = Date.now()) {
  if (!secret) throw new Error("A secret is needed to sign reset links");
  const expires = Math.floor(now / 1000) + RESET_HOURS * 3600;
  return `${id}.${expires}.${sign(secret, id, expires, passwordHash)}`;
}

// The customer id and expiry written in a link, or null. This alone does not prove that the link is real.
export function readResetToken(token) {
  const m = /^([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.(\d{1,12})\.([\w-]{43})$/.exec(String(token || ""));
  return m && { id: m[1], expires: Number(m[2]), signature: m[3] };
}

export function checkResetToken(secret, token, passwordHash, now = Date.now()) {
  const t = readResetToken(token);
  if (!secret || !t || t.expires * 1000 <= now) return false;
  return timingSafeEqual(Buffer.from(sign(secret, t.id, t.expires, passwordHash)), Buffer.from(t.signature));
}
