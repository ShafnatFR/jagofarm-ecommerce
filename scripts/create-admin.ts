/**
 * Buat akun admin baru dengan password, lalu sinkronkan ke tabel users.
 *
 * Usage:
 *   npx tsx scripts/create-admin.ts --email superadmin@jagofarm.id
 *
 * Password dibaca dari prompt tersembunyi (tidak lewat argumen/chat) supaya
 * tidak tersimpan di riwayat shell maupun log.
 */
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/password";
import { createInterface } from "node:readline";

const prisma = new PrismaClient();

async function loadEnvFile() {
  const { readFileSync } = await import("node:fs");
  const { resolve } = await import("node:path");
  try {
    const content = readFileSync(resolve(process.cwd(), ".env"), "utf8");
    for (const line of content.split(/\r?\n/)) {
      const m = /^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/.exec(line);
      if (!m) continue;
      const [, key, raw] = m;
      if (!process.env[key]) process.env[key] = raw.replace(/^['"]|['"]$/g, "");
    }
  } catch {
    /* andalkan process.env */
  }
}

/** Prompt password tanpa menampilkan karakter yang diketik. */
function askPassword(prompt: string): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    const onData = (char: string) => {
      if (["\n", "\r", "\u0004"].includes(char)) return;
      // Tulis ulang baris tanpa menampilkan isi.
      process.stdout.clearLine?.(0);
      process.stdout.cursorTo?.(0);
      process.stdout.write(prompt);
    };
    process.stdin.on("data", onData);
    rl.question(prompt, (answer) => {
      process.stdin.off("data", onData);
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

function usage() {
  console.log("Cara pakai: npx tsx scripts/create-admin.ts --email <email> [--role admin]");
  console.log("  --email   email akun yang akan dibuat (wajib)");
  console.log("  --role    admin (default) — enum Role saat ini hanya: customer, admin");
}

async function main() {
  await loadEnvFile();

  const args = process.argv.slice(2).filter((a) => a !== "--");
  // --email <alamat>  atau  posisi bebas yang mengandung "@"
  const emailFlagIdx = args.indexOf("--email");
  const email = (
    emailFlagIdx >= 0 ? args[emailFlagIdx + 1] : args.find((a) => !a.startsWith("--") && a.includes("@"))
  )
    ?.trim()
    .toLowerCase();
  const roleFlagIdx = args.indexOf("--role");
  const role = roleFlagIdx >= 0 && args[roleFlagIdx + 1] ? args[roleFlagIdx + 1] : "admin";

  if (!email) {
    usage();
    process.exitCode = 1;
    return;
  }
  if (!["customer", "admin"].includes(role)) {
    console.error(`Peran "${role}" tidak dikenal. Enum Role saat ini hanya: customer, admin.`);
    process.exitCode = 1;
    return;
  }

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    console.error(`Email ${email} sudah ada di tabel users. Gunakan promote-admin.ts untuk menaikkan perannya.`);
    process.exitCode = 1;
    return;
  }

  const password = await askPassword("Password (tidak ditampilkan): ");
  if (password.length < 8) {
    console.error("Password minimal 8 karakter (MIN_PASSWORD_LENGTH).");
    process.exitCode = 1;
    return;
  }
  const confirm = await askPassword("Ulangi password: ");
  if (confirm !== password) {
    console.error("Password tidak sama.");
    process.exitCode = 1;
    return;
  }

  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: {
      email,
      name: email.split("@")[0],
      role: role as "customer" | "admin",
      passwordHash,
    },
    select: { id: true, email: true, role: true },
  });
  await prisma.cart.create({ data: { userId: user.id } }).catch(() => null);
  console.log(`\nBerhasil. ${user.email} (${user.role}) id=${user.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
