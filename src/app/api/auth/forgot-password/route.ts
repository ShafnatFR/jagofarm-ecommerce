import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { issueToken } from "@/lib/auth-tokens";
import { sendResetPasswordEmail } from "@/lib/mailer-auth";

const schema = z.object({
  email: z.string().email("Email tidak valid"),
});

/** Pesan selalu sama agar endpoint tidak bisa dipakai untuk enumerasi akun. */
const GENERIC_MESSAGE =
  "Jika email tersebut terdaftar, kami telah mengirim tautan untuk mengatur ulang password. Silakan cek inbox atau folder spam Anda.";

function getOrigin(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, "");

  const forwardedHost = request.headers.get("x-forwarded-host");
  if (forwardedHost) {
    const proto = request.headers.get("x-forwarded-proto") ?? "https";
    return `${proto}://${forwardedHost}`;
  }

  return new URL(request.url).origin;
}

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
    return NextResponse.json({ message: GENERIC_MESSAGE }, { status: 200 });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const origin = getOrigin(request);

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });

  // Tidak ada baris baru bila email tidak terdaftar; respons sama untuk semua kasus.
  if (user) {
    try {
      const token = await issueToken(user.id, 60);
      await sendResetPasswordEmail({ to: email, token, origin });
    } catch (error) {
      console.error("Forgot password:", error);
    }
  }

  return NextResponse.json({ message: GENERIC_MESSAGE }, { status: 200 });
}
