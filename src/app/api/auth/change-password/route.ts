import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/password";
import { createSessionValue, cookieName } from "@/lib/session";

const schema = z.object({
  currentPassword: z.string().min(1, "Password lama wajib diisi"),
  newPassword: z.string().min(8, "Password baru minimal 8 karakter"),
});

/**
 * Ganti password untuk user yang sedang login (pengganti
 * `supabase.auth.updateUser({ password })`).
 *
 * Password lama wajib benar. Setelah ganti, `session_version` dinaikkan supaya
 * sesi lain (perangkat lain) langsung putus, lalu cookie perangkat ini
 * diterbitkan ulang dengan versi baru agar tidak ikut ter-logout.
 */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login kembali" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? "Data tidak valid";
    return NextResponse.json({ error: first }, { status: 400 });
  }

  const { currentPassword, newPassword } = parsed.data;

  const row = await prisma.user.findUnique({
    where: { id: user.id },
    select: { passwordHash: true },
  });
  if (!row?.passwordHash) {
    return NextResponse.json({ error: "Akun tanpa password lokal" }, { status: 400 });
  }

  if (!(await verifyPassword(currentPassword, row.passwordHash))) {
    return NextResponse.json({ error: "Password lama salah" }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      passwordHash: await hashPassword(newPassword),
      sessionVersion: { increment: 1 },
    },
    select: { sessionVersion: true },
  });

  const response = NextResponse.json({ ok: true });
  response.cookies.set({
    name: cookieName(),
    value: createSessionValue(user.id, updated.sessionVersion),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });

  return response;
}
