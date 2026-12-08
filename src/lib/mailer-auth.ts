import { sendEmailSafe } from "@/lib/email";

/** Origin default tautan reset jika NEXT_PUBLIC_SITE_URL tidak diatur (REQ-005). */
const DEFAULT_ORIGIN = "https://e-commerce.jagofarm.dev";
const RESET_PATH = "/reset-password";

export function resetUrl(token: string, origin?: string): string {
  const base = (origin ?? process.env.NEXT_PUBLIC_SITE_URL ?? DEFAULT_ORIGIN).replace(/\/+$/, "");
  return `${base}${RESET_PATH}?token=${encodeURIComponent(token)}`;
}

/**
 * Kirim email "Atur password" lewat src/lib/email.ts (Resend).
 * Kegagalan kirim hanya di-log; pemanggil tetap mendapat hasil sukses agar
 * endpoint reset password tidak membedakan email terdaftar/tidak.
 */
export async function sendResetPasswordEmail(params: {
  to: string;
  token: string;
  origin?: string;
}): Promise<void> {
  const url = resetUrl(params.token, params.origin);
  const html = `
    <h2>Atur password JagoFarm Anda</h2>
    <p>Klik tautan di bawah untuk menetapkan password baru:</p>
    <p><a href="${url}">${url}</a></p>
    <p>Tautan berlaku 60 menit dan hanya bisa dipakai satu kali.</p>
    <p>Bila Anda tidak meminta penggantian password, abaikan email ini.</p>
  `;

  const result = await sendEmailSafe({
    to: params.to,
    subject: "Atur password akun JagoFarm",
    html,
    text: `Atur password JagoFarm: ${url}\nTautan berlaku 60 menit dan hanya bisa dipakai satu kali.`,
  });

  if (result.status === "failed") {
    console.error(`[mailer-auth] Gagal kirim email reset ke ${params.to}: ${result.error}`);
  }
}
