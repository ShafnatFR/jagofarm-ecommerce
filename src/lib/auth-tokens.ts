import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/prisma";

/** TTL token lupa password: 60 menit (REQ-005). */
export const PASSWORD_RESET_TTL_MINUTES = 60;
/** TTL token undangan user lama: 7 hari (REQ-009). */
export const INVITE_TTL_MINUTES = 7 * 24 * 60;

export interface TokenUsability {
  usedAt: Date | null;
  expiresAt: Date;
}

/** Murni: apakah token masih boleh dipakai (belum digunakan & belum lewat expiresAt). */
export function isTokenUsable(row: TokenUsability | null, now: Date): boolean {
  if (!row) return false;
  if (row.usedAt !== null) return false;
  return row.expiresAt.getTime() > now.getTime();
}

/** Hash token mentah (sha256 hex) — diekspor agar bisa diuji secara terisolasi. */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

function generateToken(): string {
  return randomBytes(32).toString("hex");
}

/**
 * Buat token acak 32 byte (hex), simpan `sha256(token)` di `password_resets`,
 * kembalikan token mentah sekali saja.
 */
export async function issueToken(userId: string, ttlMinutes: number): Promise<string> {
  const token = generateToken();
  const expiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);

  await prisma.passwordReset.create({
    data: {
      userId,
      tokenHash: hashToken(token),
      expiresAt,
    },
  });

  return token;
}

/**
 * Validasi & konsumsi token: tolak bila sudah `usedAt` atau `expiresAt` lewat,
 * tandai `usedAt`, naikkan `users.session_version` (batalkan semua sesi lama)
 * dalam satu transaksi. Kembalikan userId bila berhasil.
 *
 * Melempar Error dengan properti `status`: 410 (sudah dipakai) atau 400
 * (kedaluwarsa / tidak ada).
 */
export async function consumeToken(token: string): Promise<string> {
  const tokenHash = hashToken(token);
  const now = new Date();

  const row = await prisma.passwordReset.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!row || !isTokenUsable(row, now)) {
    const alreadyUsed = row !== null && row.usedAt !== null;
    const error = new Error(
      alreadyUsed ? "Tautan reset password sudah dipakai" : "Tautan reset password tidak valid atau kadaluarsa"
    ) as Error & { status: number };
    error.status = alreadyUsed ? 410 : 400;
    throw error;
  }

  await prisma.$transaction([
    prisma.passwordReset.update({
      where: { tokenHash },
      data: { usedAt: now },
    }),
    prisma.user.update({
      where: { id: row.userId },
      data: { sessionVersion: { increment: 1 } },
    }),
  ]);

  return row.userId;
}
