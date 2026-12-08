import assert from "node:assert/strict";
import { test } from "node:test";
import { hashPassword, verifyPassword, needsRehash } from "../src/lib/password";

test("password: scrypt hash lalu verifikasi cocok", async () => {
  const hash = await hashPassword("rahasia123");
  assert.match(hash, /^[0-9a-f]{64}:[0-9a-f]{128}$/);
  assert.equal(await verifyPassword("rahasia123", hash), true);
  assert.equal(await verifyPassword("salah", hash), false);
});

test("password: bcrypt legacy ($2b$) cocok via bcryptjs", async () => {
  const { hash } = await import("bcryptjs");
  const real = await hash("password123", 10);
  assert.equal(await verifyPassword("password123", real), true);
  assert.equal(await verifyPassword("salah", real), false);
});

test("password: needsRehash bcrypt legacy → true", () => {
  assert.equal(needsRehash("$2b$12$abcdefghijklmnopqrstuv"), true);
  assert.equal(needsRehash(null), true);
  assert.equal(needsRehash(undefined), true);
  assert.equal(needsRehash(""), true);
});

test("password: needsRehash scrypt → false", () => {
  assert.equal(needsRehash("deadbeef0123456789abcdef01234567:aaaa"), false);
});

test("password: hash yang bukan scrypt/bcrypt → needsRehash true", () => {
  assert.equal(needsRehash("not-a-hash"), true);
});
