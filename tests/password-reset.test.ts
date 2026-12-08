import assert from "node:assert/strict";
import { test } from "node:test";
import { hashToken, isTokenUsable } from "../src/lib/auth-tokens";

const FIXED_NOW = new Date("2026-01-01T12:00:00Z");

test("auth-tokens: hashToken stabil (input sama → hash sama)", () => {
  const token = "deadbeef".repeat(8); // 32 byte hex
  assert.equal(hashToken(token), hashToken(token));
});

test("auth-tokens: hashToken adalah sha256 → 64 karakter heksadesimal", () => {
  assert.match(hashToken("token-acak-1234"), /^[0-9a-f]{64}$/);
});

test("auth-tokens: hashToken tidak reversibel (hash bukan token sendiri, sensitif besar kecil)", () => {
  const token = "deadbeef".repeat(8);
  const hash = hashToken(token);
  assert.notEqual(hash, token);
  assert.notEqual(hashToken(token.toUpperCase()), hash);
  assert.notEqual(hashToken("bbedaef".repeat(8)), hash);
});

test("auth-tokens: isTokenUsable(null) → false", () => {
  assert.equal(isTokenUsable(null, FIXED_NOW), false);
});

test("auth-tokens: isTokenUsable sudah digunakan (usedAt terisi) → false", () => {
  assert.equal(
    isTokenUsable(
      { usedAt: new Date("2026-01-01T10:00:00Z"), expiresAt: new Date("2026-01-02T00:00:00Z") },
      FIXED_NOW
    ),
    false
  );
});

test("auth-tokens: isTokenUsable kedaluwarsa (expiresAt lewat) → false", () => {
  assert.equal(
    isTokenUsable({ usedAt: null, expiresAt: new Date("2026-01-01T00:00:00Z") }, FIXED_NOW),
    false
  );
});

test("auth-tokens: isTokenUsable batas tepat expiry dianggap kedaluwarsa → false", () => {
  assert.equal(isTokenUsable({ usedAt: null, expiresAt: FIXED_NOW }, FIXED_NOW), false);
});

test("auth-tokens: isTokenUsable masih berlaku → true", () => {
  assert.equal(
    isTokenUsable({ usedAt: null, expiresAt: new Date("2026-01-02T00:00:00Z") }, FIXED_NOW),
    true
  );
});
