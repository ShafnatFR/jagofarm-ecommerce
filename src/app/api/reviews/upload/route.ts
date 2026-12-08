import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { saveUpload } from "@/lib/uploads";

// Upload gambar butuh Node runtime (FormData/File) — jangan pakai edge.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Semua foto ulasan disimpan di sub-folder ini. */
const REVIEW_FOLDER = "review-images";

/**
 * POST /api/reviews/upload
 *
 * Unggah satu foto ulasan. Perlu login. Body: multipart/form-data, field "file".
 * Mengembalikan { url } yang bisa dipakai sebagai `imageUrl` saat membuat ulasan.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Silakan masuk untuk mengunggah foto." }, { status: 401 });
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
      return NextResponse.json({ error: "File gambar wajib diunggah." }, { status: 400 });
    }

    const file = fileEntry as File;

    const { url } = await saveUpload(file, REVIEW_FOLDER);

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
    console.error("[Review Upload] Error:", error);
    return NextResponse.json({ error: "Terjadi kesalahan saat mengunggah foto." }, { status: 500 });
  }
}
