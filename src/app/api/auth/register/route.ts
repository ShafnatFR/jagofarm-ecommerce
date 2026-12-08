import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { createSessionValue } from "@/lib/session";

const registerSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter"),
  email: z.string().email("Email tidak valid"),
  password: z.string().min(8, "Password minimal 8 karakter"),
  phone: z.string().optional(),
  referralCode: z.string().trim().max(20).optional(),
});

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const firstMessage = Object.values(fieldErrors).flat().find(Boolean);
      return NextResponse.json(
        { error: firstMessage ?? "Data pendaftaran tidak valid", fieldErrors },
        { status: 400 },
      );
    }

    const { name, email, password, phone, referralCode } = parsed.data;
    const emailLower = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: emailLower },
      select: { id: true },
    });
    if (existingUser) {
      return NextResponse.json({ error: "Email sudah terdaftar" }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        email: emailLower,
        phone: phone || null,
        role: "customer",
        passwordHash,
        referralCode: referralCode?.trim() || null,
      },
      select: { id: true, name: true, email: true, role: true },
    });

    await prisma.cart.upsert({
      where: { userId: user.id },
      update: {},
      create: { userId: user.id },
    });

    if (referralCode) {
      try {
        const { recordReferral } = await import("@/lib/referral");
        const recorded = await recordReferral({ code: referralCode, refereeId: user.id });
        if (!recorded.ok) {
          console.warn(`Registration: referral "${referralCode}" tidak tercatat — ${recorded.reason}`);
        }
      } catch (refError) {
        console.error("Registration: gagal mencatat referral:", refError);
      }
    }

    const cookieValue = createSessionValue(user.id, 0);
    const response = NextResponse.json({ user }, { status: 201 });
    response.cookies.set({
      name: "jf_session",
      value: cookieValue,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan pada server" }, { status: 500 });
  }
}
