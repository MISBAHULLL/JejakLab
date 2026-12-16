import { deleteShortInDb, updateShortInDb } from "@/db/repositories";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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
    return Response.json({ error: "Invalid short patch." }, { status: 400 });
  }

  try {
    const { id } = await params;
    const updated = await updateShortInDb(id, {
      productId: typeof raw.productId === "string" ? raw.productId : undefined,
      title: typeof raw.title === "string" ? raw.title : undefined,
      creatorName:
        typeof raw.creatorName === "string" ? raw.creatorName : undefined,
      posterUrl: typeof raw.posterUrl === "string" ? raw.posterUrl : undefined,
      videoUrl:
        raw.videoUrl === null
          ? null
          : typeof raw.videoUrl === "string"
            ? raw.videoUrl
            : undefined,
      sortOrder: typeof raw.sortOrder === "number" ? raw.sortOrder : undefined,
    });

    if (!updated) {
      return Response.json({ error: "Short not found." }, { status: 404 });
    }

    return Response.json({ short: updated }, { status: 200 });
  } catch (error) {
    console.error("[PATCH /api/admin/shorts/[id]] Error:", error);
    return Response.json(
      { error: "Unable to update short right now." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const deleted = await deleteShortInDb(id);
    if (!deleted) {
      return Response.json({ error: "Short not found." }, { status: 404 });
    }
    return Response.json({ deleted: true }, { status: 200 });
  } catch (error) {
    console.error("[DELETE /api/admin/shorts/[id]] Error:", error);
    return Response.json(
      { error: "Unable to delete short right now." },
      { status: 500 }
    );
  }
}
