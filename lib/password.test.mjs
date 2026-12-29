import test from "node:test";
import assert from "node:assert/strict";
import { authUrl, checkPassword, hashPassword, safeNext } from "./password.mjs";

test("password hash matches only the right password", async () => {
  const h = await hashPassword("cricket123");
  assert.ok(!h.includes("cricket123"));
  assert.equal(await checkPassword("cricket123", h), true);
  assert.equal(await checkPassword("cricket124", h), false);
  assert.equal(await checkPassword("x", ""), false);
  assert.notEqual(h, await hashPassword("cricket123"));
});
test("safeNext keeps only paths on this site", () => {
  assert.equal(safeNext("/turf/a?date=2026-01-01&slot=6#book"), "/turf/a?date=2026-01-01&slot=6#book");
  for (const bad of ["https://evil.com", "//evil.com", "/\\evil.com", "/\t/evil.com", "/.//evil.com", "", null]) assert.equal(safeNext(bad), "/account", String(bad));
});
test("authUrl keeps the login form on the confirm screen while booking", () => {
  assert.equal(authUrl("login", "/turf/a/confirm?date=2026-01-01&slot=6", "No & no"), "/turf/a/confirm?date=2026-01-01&slot=6&mode=login&error=No%20%26%20no");
  assert.equal(authUrl("signup", "/account"), "/account/signup?next=%2Faccount");
  assert.equal(authUrl("login", "/turf/a/confirm"), "/account/login?next=%2Fturf%2Fa%2Fconfirm");
});
