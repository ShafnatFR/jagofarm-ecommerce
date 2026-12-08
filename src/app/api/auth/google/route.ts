import { NextRequest, NextResponse } from "next/server";
import {
  GOOGLE_STATE_COOKIE,
  sanitizeNext,
  GOOGLE_STATE_TTL_SEC,
  buildAuthUrl,
  callbackUrl,
  createState,
  googleConfig,
} from "@/lib/google-oauth";

export const dynamic = "force-dynamic";

/**
 * Mulai login Google: set cookie state lalu redirect ke accounts.google.com.
 * Endpoint ini GET supaya bisa dipakai sebagai tautan/tombol biasa.
 */
export async function GET(request: NextRequest) {
  const config = googleConfig();
  const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") || request.nextUrl.origin;

  if (!config) {
    return NextResponse.redirect(new URL("/login?error=google_belum_dikonfigurasi", origin));
  }

  // `next` diteruskan lewat cookie state agar tidak terlihat sebagai parameter bebas.
  const next = sanitizeNext(request.nextUrl.searchParams.get("next"));
  const state = createState();
  const redirectUri = callbackUrl(origin);
  const authUrl = buildAuthUrl({ clientId: config.clientId, redirectUri, state });

  const response = NextResponse.redirect(authUrl);
  response.cookies.set({
    name: GOOGLE_STATE_COOKIE,
    value: `${state}|${next}`,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: GOOGLE_STATE_TTL_SEC,
  });
  return response;
}

