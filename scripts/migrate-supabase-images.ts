import { writeFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { prisma } from "@/lib/prisma";
import { uploadRoot } from "@/lib/uploads";

const BUCKET_PUBLIC_HOST = "olwexymkevbllhyutnfj.supabase.co";
const OBJECT_PUBLIC_PREFIX = "/storage/v1/object/public/product-images/";

const DRY_RUN = process.argv.includes("--dry-run");

function supabaseFileName(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname !== BUCKET_PUBLIC_HOST) return null;
    if (!u.pathname.startsWith(OBJECT_PUBLIC_PREFIX)) return null;
    const rel = u.pathname.slice(OBJECT_PUBLIC_PREFIX.length); // products/<file>
    const parts = rel.split("/");
    return parts[parts.length - 1] || null;
  } catch {
    return null;
  }
}

async function main() {
  const images = await prisma.productImage.findMany({
    where: { url: { contains: "supabase.co" } },
    select: { id: true, url: true, productId: true },
  });

  console.log(`Ditemukan ${images.length} baris product_images yang mengandung supabase.co.`);

  let migrated = 0;
  let skipped = 0;

  for (const row of images) {
    const fileName = supabaseFileName(row.url);
    if (!fileName) {
      console.log(`  [skip] pola URL tidak dikenali: ${row.url}`);
      skipped++;
      continue;
    }

    if (row.url.startsWith("/api/uploads/")) {
      console.log(`  [skip] sudah lokal: ${row.url}`);
      skipped++;
      continue;
    }

    const root = resolve(uploadRoot());
    const dir = resolve(root, "products");
    const dest = resolve(dir, fileName);

    if (!dest.startsWith(root + sep) && dest !== root) {
      console.log(`  [skip] tujuan di luar root: ${dest}`);
      skipped++;
      continue;
    }

    console.log(
      `  [${DRY_RUN ? "dry-run" : "plan"}] id=${row.url ? row.id : "?"} ${row.url} -> uploads/products/${fileName}`
    );

    if (DRY_RUN) {
      skipped++;
      continue;
    }

    // Unduh dari bucket publik Supabase.
    let res: Response;
    try {
      res = await fetch(row.url);
    } catch (error) {
      console.error(`  [gagal fetch] ${row.url}: ${error}`);
      continue;
    }

    if (!res.ok) {
      console.error(`  [gagal fetch] ${row.url}: HTTP ${res.status}`);
      continue;
    }

    const buffer = Buffer.from(await res.arrayBuffer());
    await writeFile(dest, buffer);

    // Verifikasi ukuran byte sama.
    const contentLength = res.headers.get("content-length");
    if (contentLength && Number(contentLength) !== buffer.length) {
      console.error(
        `  [peringatan] ukuran tidak cocok: server ${contentLength}, tulis ${buffer.length}`
      );
    }

    await prisma.productImage.update({
      where: { id: row.id },
      data: { url: `/api/uploads/products/${fileName}` },
    });

    migrated++;
    console.log(`    -> tersimpan (${buffer.length} byte), DB diperbarui.`);
  }

  console.log(`\nSelesai: ${migrated} dipindahkan, ${skipped} dilewati.`);
  process.exit(0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
