import { createShortInDb, listShorts } from "@/db/repositories";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function GET() {
  try {
    const shorts = await listShorts();
    return Response.json({ shorts, total: shorts.length }, { status: 200 });
  } catch (error) {
    console.error("[GET /api/admin/shorts] Error:", error);
    return Response.json(
      { error: "Unable to load shorts right now." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  if (!isRecord(raw)) {
    return Response.json({ error: "Invalid short payload." }, { status: 400 });
  }

  const productId = typeof raw.productId === "string" ? raw.productId.trim() : "";
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const creatorName =
    typeof raw.creatorName === "string" ? raw.creatorName.trim() : "Jejak Studio";
  const posterUrl = typeof raw.posterUrl === "string" ? raw.posterUrl.trim() : "";
  const videoUrl =
    typeof raw.videoUrl === "string" && raw.videoUrl.trim()
      ? raw.videoUrl.trim()
      : null;

  if (!productId || title.length < 2 || !posterUrl) {
    return Response.json(
      { error: "productId, title (min 2 chars), and posterUrl are required." },
      { status: 400 }
    );
  }

  try {
    const short = await createShortInDb({
      productId,
      title,
      creatorName,
      posterUrl,
      videoUrl,
      sortOrder: typeof raw.sortOrder === "number" ? raw.sortOrder : 0,
    });
    return Response.json({ short }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/admin/shorts] Error:", error);
    return Response.json(
      { error: "Unable to create short right now." },
      { status: 500 }
    );
  }
}
