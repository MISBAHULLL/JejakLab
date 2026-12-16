import { randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const ALLOWED_FOLDERS = new Set([
  "products",
  "gallery",
  "lifestyle",
  "videos",
]);

const MIME_TO_EXT: Record<string, { ext: string; maxBytes: number }> = {
  "image/png": { ext: ".png", maxBytes: 10 * 1024 * 1024 },
  "image/jpeg": { ext: ".jpg", maxBytes: 10 * 1024 * 1024 },
  "image/webp": { ext: ".webp", maxBytes: 10 * 1024 * 1024 },
  "video/mp4": { ext: ".mp4", maxBytes: 50 * 1024 * 1024 },
  "video/webm": { ext: ".webm", maxBytes: 50 * 1024 * 1024 },
};

/**
 * POST /api/admin/upload
 * Menerima multipart/form-data (file + folder opsional), memvalidasi MIME & ukuran,
 * lalu menyimpan ke public/uploads/<folder>/<safe-name> dan mengembalikan URL publik.
 */
export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const fileEntry = formData.get("file");
    const rawFolder = formData.get("folder");

    if (!(fileEntry instanceof File)) {
      return Response.json(
        { error: "Missing file field in multipart form data." },
        { status: 400 }
      );
    }

    const rule = MIME_TO_EXT[fileEntry.type];
    if (!rule) {
      return Response.json(
        {
          error:
            "Unsupported file type. Allowed: PNG, JPG, WEBP, MP4, or WEBM.",
        },
        { status: 400 }
      );
    }

    if (fileEntry.size === 0 || fileEntry.size > rule.maxBytes) {
      const limitMb = Math.round(rule.maxBytes / (1024 * 1024));
      return Response.json(
        { error: `File size must be between 1 byte and ${limitMb}MB.` },
        { status: 400 }
      );
    }

    const folder =
      typeof rawFolder === "string" && ALLOWED_FOLDERS.has(rawFolder)
        ? rawFolder
        : fileEntry.type.startsWith("video/")
          ? "videos"
          : "products";

    // Nama file acak aman (bebas path traversal dari nama file asli user)
    const fileName = `${Date.now()}-${randomBytes(4).toString("hex")}${rule.ext}`;
    const targetDir = path.join(process.cwd(), "public", "uploads", folder);
    await mkdir(targetDir, { recursive: true });

    const buffer = Buffer.from(await fileEntry.arrayBuffer());
    await writeFile(path.join(targetDir, fileName), buffer);

    return Response.json(
      {
        url: `/uploads/${folder}/${fileName}`,
        mimeType: fileEntry.type,
        size: fileEntry.size,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/admin/upload] Error:", error);
    return Response.json(
      { error: "Failed to upload media file." },
      { status: 500 }
    );
  }
}
