import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { readSessionValue } from "@/lib/session";

export type AuthUser = {
  id: string;
  email: string;
  name: string | null;
  image: string | null;
  role: "customer" | "admin";
};

/**
 * Backward-compatible `auth()` that returns a NextAuth-like session object.
 * Used by API routes that do: const session = await auth()
 */
export async function auth() {
  const user = await getCurrentUser();
  if (!user) return null;
  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      image: user.image,
      role: user.role,
    },
  };
}

/**
 * Error kontrol-flow internal Next (DYNAMIC_SERVER_USAGE, NEXT_REDIRECT,
 * NEXT_NOT_FOUND) dipakai framework untuk menentukan mode render/redirect —
 * JANGAN ditelan, harus dilempar ulang.
 */
function isNextControlFlowError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const digest = (error as { digest?: unknown }).digest;
  return typeof digest === "string";
}

/** Make sure the user has a cart (idempotent, never throws). */
async function ensureCart(userId: string) {
  try {
    await prisma.cart.upsert({
      where: { userId },
      update: {},
      create: { userId },
    });
  } catch (error) {
    console.error("[auth] failed to ensure cart for user", userId, error);
  }
}

/**
 * Get current authenticated user dari cookie `jf_session` (HMAC-SHA256),
 * lalu muat baris users via Prisma. Tolak bila sessionVersion tidak cocok
 * (sesi dibatalkan, mis. setelah reset password).
 *
 * Tidak pernah melempar error ke pemanggil: cookie rusak / tidak ada / user
 * tidak ditemukan → null (pemanggil dianggap belum login, bukan 500).
 */
export async function getCurrentUser(): Promise<AuthUser | null> {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get("jf_session")?.value;

  const session = readSessionValue(cookieValue);
  if (!session) return null;

  const dbUser = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, image: true, role: true, sessionVersion: true },
  }).catch((error) => {
    if (isNextControlFlowError(error)) throw error;
    console.error("[auth] prisma.user.findUnique gagal:", error instanceof Error ? error.message : error);
    return null;
  });

  if (!dbUser) return null;
  if (dbUser.sessionVersion !== session.version) return null;

  await ensureCart(dbUser.id).catch(() => null);

  return {
    id: dbUser.id,
    email: dbUser.email,
    name: dbUser.name,
    image: dbUser.image,
    role: dbUser.role as "customer" | "admin",
  };
}

/**
 * Require authenticated user or throw
 */
export async function requireAuth(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/**
 * Require admin role or throw
 */
export async function requireAdmin(): Promise<AuthUser> {
  const user = await requireAuth();
  if (user.role === "customer") redirect("/login");
  return user;
}

/**
 * Explicit admin guard: throws unless the current user is admin.
 * Prefer this in new admin-only code paths.
 */
export async function requireAdminUser(): Promise<AuthUser> {
  const user = await requireAuth();
  if (user.role !== "admin") redirect("/login");
  return user;
}

/**
 * Require admin role or throw.
 */
export async function requireStrictAdmin(): Promise<AuthUser> {
  const user = await requireAuth();
  if (user.role !== "admin") redirect("/login");
  return user;
}

/**
 * Guard aksi sensitif: admin + 2FA aktif.
 * Dilewati bila belum ada admin ber-2FA (mode bootstrap) — agar tidak lockout.
 * Pakai di: refund dana, hapus produk/artikel, ubah role.
 */
export async function requireAdminWith2FA(): Promise<AuthUser> {
  const user = await requireStrictAdmin();
  const row = await prisma.user.findUnique({
    where: { id: user.id },
    select: { totpEnabled: true },
  });
  if (row?.totpEnabled) return user;
  const enforced = await prisma.user.count({
    where: { role: "admin", totpEnabled: true },
  });
  if (enforced > 0) {
    throw new Error("2FA_REQUIRED: aktifkan 2FA di /account/security dulu");
  }
  return user;
}
