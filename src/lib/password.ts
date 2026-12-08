import { scrypt, randomBytes, timingSafeEqual } from "node:crypto";
import { compare } from "bcryptjs";

type ScryptOpts = { N: number; R: number; P: number; maxmem: number };

function scryptAsync(
  password: string,
  salt: Buffer,
  keylen: number,
  opts: ScryptOpts
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keylen, opts, (err, key) => {
      if (err) reject(err);
      else resolve(key as Buffer);
    });
  });
}

export interface HashResult {
  hash: string;
  needsRehash: boolean;
}

const N = 131072;
const R = 8;
const P = 1;
const KEYLEN = 64;
const MAXMEM = 256 * 1024 * 1024;

/** Hash password baru dengan scrypt → `saltHex:keyHex`. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(32).toString("hex");
  const key = await scryptAsync(password, Buffer.from(salt, "hex"), KEYLEN, {
    N,
    R,
    P,
    maxmem: MAXMEM,
  });
  return `${salt}:${key.toString("hex")}`;
}

/**
 * Verifikasi password terhadap hash tersimpan.
 * - Hash berawalan `$2a$`/`$2b$` (bcrypt legacy) → bcryptjs.compare.
 * - Selain itu → scrypt + timingSafeEqual.
 * Tidak pernah melempar detail internal; error → false.
 */
export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  try {
    if (stored.startsWith("$2a$") || stored.startsWith("$2b$")) {
      return compare(password, stored);
    }

    const [saltHex, keyHex] = stored.split(":");
    if (!saltHex || !keyHex) return false;

    const key = await scryptAsync(password, Buffer.from(saltHex, "hex"), KEYLEN, {
      N,
      R,
      P,
      maxmem: MAXMEM,
    });

    const expected = Buffer.from(keyHex, "hex");
    if (expected.length !== key.length) return false;
    return timingSafeEqual(key, expected);
  } catch {
    return false;
  }
}

/** True bila hash bukan format scrypt (perlu di-upgrade saat login berikutnya). */
export function needsRehash(stored: string | null | undefined): boolean {
  if (!stored) return true;
  return !stored.includes(":");
}
