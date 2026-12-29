import test from "node:test";
import assert from "node:assert/strict";
import { checkResetToken, makeResetToken, readResetToken, RESET_HOURS } from "./reset-token.mjs";

const id = "3f0c2a52-9a55-4a5e-8f0e-0d6a4f1f2b11", other = "3f0c2a52-9a55-4a5e-8f0e-0d6a4f1f2b12";
const now = Date.UTC(2026, 11, 29), hour = 3_600_000;

test("a reset link works for its own customer until it expires", () => {
  const t = makeResetToken("key", id, "hash1", now);
  assert.equal(readResetToken(t).id, id);
  assert.equal(checkResetToken("key", t, "hash1", now), true);
  assert.equal(checkResetToken("key", t, "hash1", now + (RESET_HOURS - 1) * hour), true);
  assert.equal(checkResetToken("key", t, "hash1", now + RESET_HOURS * hour), false);
});
test("a reset link stops working after the password changes", () => {
  assert.equal(checkResetToken("key", makeResetToken("key", id, "hash1", now), "hash2", now), false);
});
test("a changed or made-up reset link is refused", () => {
  const t = makeResetToken("key", id, "hash1", now);
  assert.equal(checkResetToken("other key", t, "hash1", now), false);
  assert.equal(checkResetToken("key", t.replace(id, other), "hash1", now), false);
  const [, exp] = t.split(".");
  assert.equal(checkResetToken("key", t.replace(exp, String(Number(exp) + 99999)), "hash1", now), false);
  for (const bad of ["", null, undefined, "x", `${id}.1.x`, `${t}x`]) assert.equal(checkResetToken("key", bad, "hash1", now), false, String(bad));
  assert.throws(() => makeResetToken("", id, "hash1", now));
  assert.equal(checkResetToken("", t, "hash1", now), false);
});
