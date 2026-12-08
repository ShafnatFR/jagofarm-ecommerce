import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { deleteUpload, saveUpload } from "@/lib/uploads";

// Upload gambar butuh Node runtime (FormData/File) — jangan pakai edge.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Folder tujuan unggah avatar. */
const AVATAR_FOLDER = "avatars";

export async function POST(request: NextRequest) {
  try {
    // Auth: cukup user login (TIDAK ada cek role admin — ini upload avatar sendiri).
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      return NextResponse.json(
        { error: "Format request tidak valid. Kirim data sebagai multipart/form-data." },
        { status: 400 }
      );
    }

    const fileEntry = formData.get("file");
    if (!fileEntry || typeof fileEntry === "string") {
      return NextResponse.json(
        { error: "File gambar wajib diunggah pada field \"file\"." },
        { status: 400 }
      );
    }

    const file = fileEntry as File;

    const { url } = await saveUpload(file, AVATAR_FOLDER);

    // Ambil URL avatar lama agar bisa dihapus setelah sukses.
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { image: true },
    });

    // Simpan URL avatar baru ke kolom user.image (avatar_url) milik user ini saja.
    await prisma.user.update({
      where: { id: session.user.id },
      data: { image: url },
    });

    // Hapus avatar lama (idempoten, gagal hapus hanya di-log, tidak gagalkan request).
    if (user?.image && user.image.startsWith("/api/uploads/")) {
      try {
        await deleteUpload(user.image);
      } catch (error) {
        console.error("Gagal menghapus avatar lama:", error);
      }
    }

    return NextResponse.json({ url }, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      const msg = error.message;
      if (
        msg.includes("maksimal 5 MB") ||
        msg.includes("Tipe file tidak didukung") ||
        msg.includes("kosong")
      ) {
        return NextResponse.json({ error: msg }, { status: 400 });
      }
    }
    console.error("Avatar upload error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengunggah foto profil. Coba lagi." },
      { status: 500 }
    );
  }
}
