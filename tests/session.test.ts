import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test, beforeEach, after } from "node:test";
import { cookieName, createSessionValue, readSessionValue } from "../src/lib/session";

const SECRET = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

beforeEach(() => {
  process.env.SESSION_SECRET = SECRET;
});

after(() => {
  process.env.SESSION_SECRET = "";
});

test("session: cookie name = jf_session", () => {
  assert.equal(cookieName(), "jf_session");
});

test("session: buat dan baca nilai sesi", () => {
  const value = createSessionValue("user-1", 3, 7);
  const read = readSessionValue(value);
  assert.equal(read?.userId, "user-1");
  assert.equal(read?.version, 3);
});

test("session: cookie diubah satu byte → null", () => {
  const value = createSessionValue("user-1", 1);
  const tampered = value.slice(0, -1) + (value.slice(-1) === "a" ? "b" : "a");
  assert.equal(readSessionValue(tampered), null);
});

test("session: cookie exp lampau → null", () => {
  const past = JSON.stringify({ u: "user-1", v: 1, e: Math.floor(Date.now() / 1000) - 100 });
  const pastB64 = Buffer.from(past, "utf8").toString("base64url");
  const pastSig = createHmac("sha256", SECRET).update(pastB64).digest("base64url");
  assert.equal(readSessionValue(`${pastB64}.${pastSig}`), null);
});

test("session: SESSION_SECRET kosong → throw", () => {
  process.env.SESSION_SECRET = "";
  assert.throws(() => createSessionValue("user-1", 1), /SESSION_SECRET/);
  assert.throws(() => readSessionValue("a.b"), /SESSION_SECRET/);
});

test("session: SESSION_SECRET < 32 char → throw", () => {
  process.env.SESSION_SECRET = "short";
  assert.throws(() => createSessionValue("user-1", 1), /SESSION_SECRET/);
});
