import { randomUUID } from "node:crypto";
import { mkdir, rename, unlink, writeFile } from "node:fs/promises";
import { join, resolve, sep } from "node:path";

/** Batas ukuran file: 5 MB (REQ-007, E-5). */
export const MAX_FILE_SIZE = 5 * 1024 * 1024;

/** Tipe MIME yang diizinkan beserta ekstensi nama file. */
const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

/** Root folder unggahan: env UPLOAD_DIR, fallback ./public/uploads (dev lokal). */
export function uploadRoot(): string {
  return process.env.UPLOAD_DIR ?? join(process.cwd(), "public", "uploads");
}

function extForMime(type: string | null | undefined): string | null {
  if (!type) return null;
  return MIME_TO_EXT[type.toLowerCase()] ?? null;
}

/** Bersihkan satu segmen folder agar tidak ada traversal / karakter aneh. */
function sanitizeFolder(folder: string): string {
  return folder
    .replace(/[^a-z0-9/_-]+/gi, "")
    .replace(/\.+/g, "")
    .replace(/\/{2,}/g, "/")
    .replace(/^\/+|\/+$/g, "")
    .slice(0, 120);
}

/**
 * Simpan file unggahan ke disk.
 *
 * Tulis ke `<root>/<folder>/.tmp-<nama>` dulu, baru `fs.rename` ke nama akhir
 * sehingga tidak ada file setengah jadi terlihat (E-14). Nama: `<ts>-<uuid>.<ext>`.
 * Mengembalikan `{ url, path }` dengan `url = /api/uploads/<folder>/<nama>`.
 */
export async function saveUpload(file: File, folder: string): Promise<{ url: string; path: string }> {
  if (!file.size || file.size === 0) {
    throw new Error("File kosong atau tidak terbaca.");
  }

  if (file.size > MAX_FILE_SIZE) {
    const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
    throw new Error(`Ukuran file maksimal 5 MB. File Anda ${sizeMb} MB.`);
  }

  const ext = extForMime(file.type);
  if (!ext) {
    throw new Error("Tipe file tidak didukung. Gunakan gambar JPEG, PNG, WebP, atau AVIF.");
  }

  const root = resolve(uploadRoot());
  const safeFolder = sanitizeFolder(folder);
  const dir = resolve(root, safeFolder);
  await mkdir(dir, { recursive: true });

  const fileName = `${Date.now()}-${randomUUID()}.${ext}`;
  const tmpPath = join(dir, `.tmp-${fileName}`);
  const finalPath = join(dir, fileName);

  const buf = Buffer.from(await file.arrayBuffer());
  await writeFile(tmpPath, buf);
  await rename(tmpPath, finalPath);

  const url = `/api/uploads/${safeFolder ? `${safeFolder}/` : ""}${fileName}`;
  return { url, path: finalPath };
}

/**
 * Resolve relasi path (segmen-segmen dari URL) ke path absolut di dalam root.
 * Lempar bila ada segmen `..`, kosong, atau hasilnya keluar dari root (E-7).
 */
export function resolveUploadPath(rel: string[]): string {
  const root = resolve(uploadRoot());
  let target = root;
  for (const seg of rel) {
    if (!seg || seg === ".." || seg.includes("\\") || seg.includes("/")) {
      throw new Error("Path upload tidak valid.");
    }
    target = resolve(target, seg);
  }
  if (target !== root && !target.startsWith(root + sep)) {
    throw new Error("Path upload berada di luar direktori root.");
  }
  return target;
}

/**
 * Hapus file menurut URL `/api/uploads/...`. Idempoten: tidak melempar bila
 * file tidak ada, dan mengabaikan traversal (E-7).
 */
export async function deleteUpload(url: string): Promise<void> {
  try {
    const parts = url.split("/").slice(3); // ["", "api", "uploads", ...segmen]
    const root = resolve(uploadRoot());
    const target = resolve(root, ...parts);
    if (target !== root && !target.startsWith(root + sep)) {
      return;
    }
    await unlink(target);
  } catch {
    // idempoten: abaikan ENOENT dan error lain
  }
}
