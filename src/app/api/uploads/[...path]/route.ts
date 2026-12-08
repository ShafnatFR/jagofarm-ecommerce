import { readFile } from "node:fs/promises";
import { NextRequest, NextResponse } from "next/server";
import { resolveUploadPath } from "@/lib/uploads";

// Cache 1 tahun, immutable (REQ-007).
const CACHE_CONTROL = "public, max-age=31536000, immutable";

const CONTENT_TYPE_BY_EXT: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/uploads/[...path]
 * Sajikan file unggahan dari storage lokal. Tolak traversal (400),
 * kembalikan 404 bila file tidak ada, svg tidak disajikan (400).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path: rel } = await params;

    let absPath: string;
    try {
      absPath = resolveUploadPath(rel);
    } catch {
      return NextResponse.json(
        { error: "Path upload tidak valid." },
        { status: 400 }
      );
    }

    let buffer: Buffer;
    try {
      buffer = await readFile(absPath);
    } catch {
      return NextResponse.json({ error: "File tidak ditemukan." }, { status: 404 });
    }

    const ext = absPath
      .toLowerCase()
      .split(".")
      .pop() ?? "";
    const contentType = CONTENT_TYPE_BY_EXT[ext];
    if (!contentType) {
      // svg dan ekstensi lain tidak disajikan (400, bukan 404 agar tidak
      // membocorkan keberadaan file dengan ekstensi aneh).
      return NextResponse.json(
        { error: "Tipe file tidak disajikan." },
        { status: 400 }
      );
    }

    return new NextResponse(Uint8Array.from(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": CACHE_CONTROL,
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat menyajikan file." },
      { status: 500 }
    );
  }
}
