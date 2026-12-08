import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Baca SESSION_SECRET saat dipakai (bukan saat modul dimuat) supaya test bisa
 * mengganti env per kasus. Tetap melempar bila kosong atau < 32 karakter.
 */
function secret(): string {
  const value = (process.env.SESSION_SECRET ?? "").trim();
  if (!value || value.length < 32) {
    throw new Error("SESSION_SECRET harus diisi (minimal 32 karakter)");
  }
  return value;
}

export interface SessionPayload {
  u: string; // user id
  v: number; // session version
  e: number; // exp unix seconds
}

const COOKIE_NAME = "jf_session";

export function cookieName(): string {
  return COOKIE_NAME;
}

/** Buat nilai cookie sesi: base64url(JSON).base64url(HMAC-SHA256). */
export function createSessionValue(userId: string, version: number, ttlDays = 7): string {
  const exp = Math.floor(Date.now() / 1000) + ttlDays * 24 * 60 * 60;
  const payload: SessionPayload = { u: userId, v: version, e: exp };
  const payloadB64 = base64url(JSON.stringify(payload));
  const sig = createHmac("sha256", secret()).update(payloadB64).digest("base64url");
  return `${payloadB64}.${sig}`;
}

/**
 * Baca dan verifikasi nilai cookie → {userId, version} | null.
 * Tolak signature salah (timingSafeEqual) dan exp lewat.
 */
export function readSessionValue(cookieValue: string | undefined | null): { userId: string; version: number; expiresAt: number } | null {
  if (!cookieValue) return null;

  const dot = cookieValue.lastIndexOf(".");
  if (dot <= 0) return null;

  const payloadB64 = cookieValue.slice(0, dot);
  const sigB64 = cookieValue.slice(dot + 1);

  const expected = createHmac("sha256", secret()).update(payloadB64).digest("base64url");
  const sigBuf = Buffer.from(sigB64, "base64url");
  const expBuf = Buffer.from(expected, "base64url");
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null;

  let payload: SessionPayload;
  try {
    payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!payload || typeof payload.u !== "string" || typeof payload.v !== "number" || typeof payload.e !== "number") {
    return null;
  }
  if (payload.e <= Math.floor(Date.now() / 1000)) return null;

  return { userId: payload.u, version: payload.v, expiresAt: payload.e };
}

function base64url(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}
