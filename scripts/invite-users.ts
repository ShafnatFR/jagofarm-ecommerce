import { prisma } from "@/lib/prisma";
import { issueToken } from "@/lib/auth-tokens";
import { sendResetPasswordEmail } from "@/lib/mailer-auth";
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const INVITE_TTL_MINUTES = 7 * 24 * 60;
const DEFAULT_ORIGIN = "https://e-commerce.jagofarm.dev";
const LINKS_FILE = join(process.cwd(), "docs/specs/de-supabase/invite-links.txt");

function argv(): string[] {
  return process.argv.slice(2);
}

function showHelp(): void {
  console.log("Usage: npx tsx scripts/invite-users.ts [--dry-run]");
  console.log("");
  console.log("Terbitkan tautan atur-password untuk semua user dengan password_hash NULL (REQ-009).");
  console.log("");
  console.log("Opsi:");
  console.log("  --dry-run   Cetak rencana invite tanpa menulis DB, mengirim email, atau menimpa berkas tautan.");
  console.log("  --help      Tampilkan bantuan ini.");
  process.exit(0);
}

async function main(): Promise<void> {
  const args = argv();

  if (args.includes("--help") || args.includes("-h")) {
    showHelp();
  }

  const dryRun = args.includes("--dry-run");

  const users = await prisma.user.findMany({
    where: { passwordHash: null },
    select: { id: true, email: true, name: true },
    orderBy: { email: "asc" },
  });

  console.log(`Ditemukan ${users.length} user tanpa password_hash.`);

  if (dryRun) {
    for (const user of users) {
      console.log(`[dry-run] ${user.email} → ${DEFAULT_ORIGIN}/reset-password?token=<token 7 hari>`);
    }
    console.log(`Rencana: ${users.length} tautan akan dibuat (tidak ada yang ditulis).`);
    return;
  }

  const lines: string[] = [
    "Tautan atur-password user lama (7 hari berlaku, satu pakai)",
    "Dibuat oleh: scripts/invite-users.ts (REQ-009)",
    "Berkas ini berisi email + URL saja — TANPA password.",
    "",
  ];

  let created = 0;

  for (const user of users) {
    // Dapat dijalankan ulang: hapus sisa token belum digunakan dari run sebelumnya
    // sehingga paling aktif ada satu token undangan per user. Baris sudah dipakai
    // (usedAt terisi) dibiarkan sebagai jejak audit.
    await prisma.passwordReset.deleteMany({
      where: { userId: user.id, usedAt: null },
    });

    const token = await issueToken(user.id, INVITE_TTL_MINUTES);
    const url = `${process.env.NEXT_PUBLIC_SITE_URL ?? DEFAULT_ORIGIN}/reset-password?token=${token}`;

    try {
      await sendResetPasswordEmail({ to: user.email, token });
    } catch (error) {
      console.error(`[invite-users] Gagal kirim email ke ${user.email}:`, error);
    }

    lines.push(`${user.email} | ${url}`);
    created += 1;
    console.log(`✓ ${user.email} → ${url}`);
  }

  mkdirSync(join(process.cwd(), "docs/specs/de-supabase"), { recursive: true });
  writeFileSync(LINKS_FILE, lines.join("\n") + "\n", "utf8");

  console.log(`${created} tautan dibuat (${LINKS_FILE}).`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
