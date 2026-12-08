import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { createSessionValue } from "@/lib/session";
import {
  GOOGLE_STATE_COOKIE,
  callbackUrl,
  exchangeCode,
  googleConfig,
  isStateValid,
  sanitizeNext,
} from "@/lib/google-oauth";

export const dynamic = "force-dynamic";

/**
 * Callback Google OAuth: verifikasi state, tukar code jadi profil, lalu
 * login-atau-daftar berdasarkan email. Email Google yang belum terverifikasi
 * ditolak supaya tidak bisa mengambil alih akun lokal.
 */
export async function GET(request: NextRequest) {
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || request.nextUrl.origin;
  const fail = (reason: string) => NextResponse.redirect(new URL(`/login?error=${reason}`, origin));

  const config = googleConfig();
  if (!config) return fail("google_belum_dikonfigurasi");

  if (request.nextUrl.searchParams.get("error")) return fail("google_dibatalkan");

  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state");
  const cookie = request.cookies.get(GOOGLE_STATE_COOKIE)?.value ?? "";
  const [expectedState, rawNext] = cookie.split("|");

  if (!code || !isStateValid(expectedState, state)) return fail("google_state_tidak_valid");

  let profile;
  try {
    profile = await exchangeCode({
      code,
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      redirectUri: callbackUrl(origin),
    });
  } catch {
    return fail("google_gagal");
  }

  if (!profile.emailVerified) return fail("google_email_belum_terverifikasi");

  const existing = await prisma.user.findUnique({
    where: { email: profile.email },
    select: { id: true, sessionVersion: true, emailVerified: true },
  });

  let user: { id: string; sessionVersion: number; role: string };
  if (existing) {
    user = await prisma.user.update({
      where: { id: existing.id },
      data: existing.emailVerified ? {} : { emailVerified: new Date() },
      select: { id: true, sessionVersion: true, role: true },
    });
  } else {
    user = await prisma.user.create({
      data: {
        email: profile.email,
        name: profile.name,
        emailVerified: new Date(),
        role: "customer",
      },
      select: { id: true, sessionVersion: true, role: true },
    });
  }

  // Keranjang wajib ada sebelum user belanja; pola sama dengan register.
  await prisma.cart.upsert({
    where: { userId: user.id },
    update: {},
    create: { userId: user.id },
  });

  const next = sanitizeNext(rawNext) || (user.role === "admin" ? "/admin" : "/account");
  const response = NextResponse.redirect(new URL(next, origin));
  response.cookies.set({
    name: "jf_session",
    value: createSessionValue(user.id, user.sessionVersion),
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 7 * 24 * 60 * 60,
  });
  response.cookies.delete(GOOGLE_STATE_COOKIE);
  return response;
}
