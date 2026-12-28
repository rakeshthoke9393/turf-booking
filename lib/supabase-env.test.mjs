import test from "node:test";
import assert from "node:assert/strict";
import { cleanSupabaseUrl, explainDbError, keyKind } from "./supabase-env.mjs";

const REF = "abcdefghijklmnopqrst", OK = `https://${REF}.supabase.co`;
test("cleans hand-typed Supabase addresses", () => {
  for (const v of [OK, ` ${OK}/ `, `${REF}.supabase.co`, REF, `"${OK}"`, `${OK}/rest/v1/`, `https://supabase.com/dashboard/project/${REF}/settings/api`]) assert.equal(cleanSupabaseUrl(v), OK, v);
  assert.equal(cleanSupabaseUrl("http://gateway"), "http://gateway");
  assert.equal(cleanSupabaseUrl(""), "");
  assert.equal(cleanSupabaseUrl("my url"), "");
});
test("tells secret and public keys apart", () => {
  const jwt = (role) => `x.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.y`;
  assert.equal(keyKind("sb_secret_abc"), "secret");
  assert.equal(keyKind("sb_publishable_abc"), "public");
  assert.equal(keyKind(jwt("service_role")), "secret");
  assert.equal(keyKind(jwt("anon")), "public");
  assert.equal(keyKind("local"), "unknown");
});
test("explains database errors", () => {
  assert.match(explainDbError({ message: "TypeError: fetch failed" }), /SUPABASE_URL/);
  assert.match(explainDbError({ message: "Invalid API key" }), /SERVICE_ROLE_KEY is wrong/);
  assert.match(explainDbError({ code: "PGRST205", message: "Could not find the table 'public.turfs' in the schema cache" }), /schema.sql/);
  assert.match(explainDbError({ code: "42501", message: "permission denied for table turfs" }), /schema.sql.*Secret key/);
});
