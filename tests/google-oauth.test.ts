import assert from "node:assert/strict";
import { test } from "node:test";
import {
  GOOGLE_STATE_COOKIE,
  buildAuthUrl,
  callbackUrl,
  createState,
  isStateValid,
  profileFromUserinfo,
  sanitizeNext,
} from "../src/lib/google-oauth";

test("google-oauth: callbackUrl memakai path yang didaftarkan", () => {
  assert.equal(
    callbackUrl("https://e-commerce.jagofarm.dev"),
    "https://e-commerce.jagofarm.dev/api/auth/google/callback",
  );
  assert.equal(GOOGLE_STATE_COOKIE, "jf_oauth_state");
});

test("google-oauth: state acak 32 hex dan dibandingkan ketat", () => {
  const state = createState();
  assert.match(state, /^[0-9a-f]{32}$/);
  assert.notEqual(createState(), state);
  assert.equal(isStateValid(state, state), true);
  assert.equal(isStateValid(state, `${state}0`), false);
  assert.equal(isStateValid(state, undefined), false);
  assert.equal(isStateValid(undefined, state), false);
  assert.equal(isStateValid("", ""), false);
});

test("google-oauth: buildAuthUrl memuat parameter wajib", () => {
  const url = new URL(
    buildAuthUrl({ clientId: "abc.apps.googleusercontent.com", redirectUri: "https://x/api/auth/google/callback", state: "s1" }),
  );
  assert.equal(url.origin + url.pathname, "https://accounts.google.com/o/oauth2/v2/auth");
  assert.equal(url.searchParams.get("client_id"), "abc.apps.googleusercontent.com");
  assert.equal(url.searchParams.get("response_type"), "code");
  assert.equal(url.searchParams.get("scope"), "openid email profile");
  assert.equal(url.searchParams.get("state"), "s1");
  assert.equal(url.searchParams.get("redirect_uri"), "https://x/api/auth/google/callback");
});

test("google-oauth: profil butuh email valid dan email_verified true", () => {
  assert.deepEqual(profileFromUserinfo({ email: "A@B.com ", name: " A ", email_verified: true }), {
    email: "a@b.com",
    name: "A",
    emailVerified: true,
  });
  // Google kadang mengirim "true" sebagai string: perlakukan sebagai belum terverifikasi.
  assert.equal(profileFromUserinfo({ email: "a@b.com", email_verified: "true" })?.emailVerified, false);
  assert.equal(profileFromUserinfo({ email: "tanpa-at", email_verified: true }), null);
  assert.equal(profileFromUserinfo({ email_verified: true }), null);
  assert.equal(profileFromUserinfo(null), null);
  assert.equal(profileFromUserinfo("x"), null);
  // Nama kosong → null, bukan string kosong.
  assert.equal(profileFromUserinfo({ email: "a@b.com", name: "   ", email_verified: true })?.name, null);
});

test("google-oauth: sanitizeNext hanya path internal", () => {
  assert.equal(sanitizeNext("/account"), "/account");
  assert.equal(sanitizeNext("/admin/orders?page=2"), "/admin/orders?page=2");
  assert.equal(sanitizeNext("https://evil.com"), "");
  assert.equal(sanitizeNext("//evil.com"), "");
  assert.equal(sanitizeNext("/\\evil.com"), "");
  assert.equal(sanitizeNext(null), "");
  assert.equal(sanitizeNext(""), "");
  assert.equal(sanitizeNext(`/${"a".repeat(300)}`).length, 200);
});
