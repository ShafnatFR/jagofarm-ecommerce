import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { saveUpload } from "@/lib/uploads";

// Upload gambar butuh Node runtime (FormData/File) — jangan pakai edge.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Folder tujuan unggah gambar produk. */
const ADMIN_UPLOAD_FOLDER = "products";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id || session.user.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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

    if (!file.size || file.size === 0) {
      return NextResponse.json({ error: "File kosong atau tidak terbaca." }, { status: 400 });
    }

    const folder = (() => {
      const raw = formData.get("folder");
      return typeof raw === "string" && raw ? raw : ADMIN_UPLOAD_FOLDER;
    })();

    const { url } = await saveUpload(file, folder);

    return NextResponse.json({ url }, { status: 201 });
  } catch (error) {
    if (error instanceof Error) {
      // Validasi ukuran / tipe dari saveUpload → 400 (E-5).
      const msg = error.message;
      if (
        msg.includes("maksimal 5 MB") ||
        msg.includes("Tipe file tidak didukung") ||
        msg.includes("kosong")
      ) {
        return NextResponse.json({ error: msg }, { status: 400 });
      }
    }
    console.error("Admin upload error:", error);
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengunggah gambar. Coba lagi." },
      { status: 500 }
    );
  }
}
