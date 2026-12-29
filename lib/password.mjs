// Password hashing (scrypt) and safe redirect targets.
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scrypt = promisify(scryptCb);
export const MIN_PASSWORD = 8;

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, 32);
  return `scrypt:${salt.toString("hex")}:${key.toString("hex")}`;
}

export async function checkPassword(password, stored) {
  const [kind, salt, hash] = String(stored || "").split(":");
  if (kind !== "scrypt" || !salt || !hash) return false;
  const want = Buffer.from(hash, "hex");
  const got = await scrypt(password, Buffer.from(salt, "hex"), want.length);
  return want.length > 0 && timingSafeEqual(want, got);
}

// Only paths inside this site, so a link cannot send someone to another website after login.
export function safeNext(v, fallback = "/account") {
  const s = String(v || "");
  if (!s.startsWith("/") || /[\\\u0000-\u001f]/.test(s)) return fallback;
  const u = new URL(s, "http://site.invalid");
  return u.origin === "http://site.invalid" && !u.pathname.startsWith("//") ? u.pathname + u.search + u.hash : fallback;
}

// Where the log in or sign up form lives. While booking it is part of the confirm screen, so the chosen time stays visible.
export function authUrl(mode, next, error = "") {
  const err = error ? `&error=${encodeURIComponent(error)}` : "";
  if (/^\/turf\/[^/?#]+\/confirm\?[^#]*$/.test(next)) return `${next}&mode=${mode}${err}`;
  return `/account/${mode}?next=${encodeURIComponent(next)}${err}`;
}
