import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { consumeToken } from "@/lib/auth-tokens";
import { cookieName } from "@/lib/session";

const schema = z.object({
  token: z.string().min(1, "Token wajib diisi"),
  password: z.string().min(8, "Password minimal 8 karakter"),
});

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const first = parsed.error.issues[0]?.message ?? "Data tidak valid";
    return NextResponse.json({ error: first }, { status: 400 });
  }

  let userId: string;
  try {
    // validasi belum usedAt / belum expired → tandai usedAt → naikkan session_version
    userId = await consumeToken(parsed.data.token);
  } catch (error) {
    const status = (error as { status?: number })?.status;
    if (status === 410) {
      return NextResponse.json({ error: "Tautan sudah dipakai" }, { status: 410 });
    }
    return NextResponse.json({ error: "Tautan tidak valid atau kadaluarsa" }, { status: 400 });
  }

  const passwordHash = await hashPassword(parsed.data.password);

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  const response = NextResponse.json({
    message: "Password berhasil diperbarui. Silakan masuk kembali.",
  });

  // Hapus cookie sesi di browser; session_version yang naik di consumeToken
  // membatalkan semua sesi lama yang masih tersimpan di cookie klien lain.
  response.cookies.set({
    name: cookieName(),
    value: "",
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 0,
  });

  return response;
}
