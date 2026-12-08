import { randomBytes, timingSafeEqual } from "node:crypto";

/** Nama cookie penyimpan state OAuth (anti-CSRF). */
export const GOOGLE_STATE_COOKIE = "jf_oauth_state";
/** Umur state/cookie OAuth dalam detik. */
export const GOOGLE_STATE_TTL_SEC = 10 * 60;

const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const USERINFO_ENDPOINT = "https://www.googleapis.com/oauth2/v3/userinfo";

/** URL callback yang harus didaftarkan di Google Cloud Console. */
export function callbackUrl(origin: string): string {
  return new URL("/api/auth/google/callback", origin).toString();
}

export function createState(): string {
  return randomBytes(16).toString("hex");
}

/** Bandingkan state dari cookie dengan yang dikirim Google (konstan waktu). */
export function isStateValid(expected: string | undefined | null, received: string | null | undefined): boolean {
  if (!expected || !received) return false;
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(received, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

export function buildAuthUrl(opts: { clientId: string; redirectUri: string; state: string }): string {
  const url = new URL(AUTH_ENDPOINT);
  url.searchParams.set("client_id", opts.clientId);
  url.searchParams.set("redirect_uri", opts.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", opts.state);
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

export interface GoogleProfile {
  email: string;
  name: string | null;
  emailVerified: boolean;
}

/**
 * Validasi respons `/oauth2/v3/userinfo`.
 * Email wajib ada; `email_verified` hanya diterima bila benar-benar `true`
 * supaya akun Google yang belum terverifikasi tidak bisa mengambil alih akun lokal.
 */
export function profileFromUserinfo(data: unknown): GoogleProfile | null {
  if (!data || typeof data !== "object") return null;
  const raw = data as Record<string, unknown>;
  const email = typeof raw.email === "string" ? raw.email.trim().toLowerCase() : "";
  if (!email || !email.includes("@")) return null;
  const name = typeof raw.name === "string" && raw.name.trim() ? raw.name.trim().slice(0, 100) : null;
  return { email, name, emailVerified: raw.email_verified === true };
}

/** Tukar authorization code → profil Google. Melempar Error bila gagal. */
export async function exchangeCode(opts: {
  code: string;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}): Promise<GoogleProfile> {
  const tokenRes = await fetch(TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: opts.code,
      client_id: opts.clientId,
      client_secret: opts.clientSecret,
      redirect_uri: opts.redirectUri,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  if (!tokenRes.ok) throw new Error(`token exchange gagal (${tokenRes.status})`);
  const token = (await tokenRes.json()) as { access_token?: string };
  if (!token.access_token) throw new Error("access_token tidak ada pada respons token");

  const infoRes = await fetch(USERINFO_ENDPOINT, {
    headers: { authorization: `Bearer ${token.access_token}` },
    cache: "no-store",
  });
  if (!infoRes.ok) throw new Error(`userinfo gagal (${infoRes.status})`);

  const profile = profileFromUserinfo(await infoRes.json());
  if (!profile) throw new Error("profil Google tidak lengkap");
  return profile;
}

export function googleConfig(): { clientId: string; clientSecret: string } | null {
  const clientId = (process.env.GOOGLE_CLIENT_ID ?? "").trim();
  const clientSecret = (process.env.GOOGLE_CLIENT_SECRET ?? "").trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

/** Hanya izinkan path internal (cegah open redirect setelah login). */
export function sanitizeNext(value: string | null | undefined): string {
  if (!value) return "";
  // `//host` dan `/\host` dibaca browser sebagai URL protocol-relative (open redirect).
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return "";
  return value.slice(0, 200);
}
