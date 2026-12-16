import { deleteReviewInDb, updateReviewInDb } from "@/db/repositories";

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
    return Response.json({ error: "Invalid review patch." }, { status: 400 });
  }

  const rating =
    typeof raw.rating === "number" &&
    Number.isInteger(raw.rating) &&
    raw.rating >= 1 &&
    raw.rating <= 5
      ? (raw.rating as 1 | 2 | 3 | 4 | 5)
      : undefined;

  try {
    const { id } = await params;
    const updated = await updateReviewInDb(id, {
      authorName:
        typeof raw.authorName === "string" ? raw.authorName : undefined,
      rating,
      comment: typeof raw.comment === "string" ? raw.comment : undefined,
      source: typeof raw.source === "string" ? raw.source : undefined,
      productId:
        raw.productId === null
          ? null
          : typeof raw.productId === "string"
            ? raw.productId
            : undefined,
    });

    if (!updated) {
      return Response.json({ error: "Review not found." }, { status: 404 });
    }

    return Response.json({ review: updated }, { status: 200 });
  } catch (error) {
    console.error("[PATCH /api/admin/reviews/[id]] Error:", error);
    return Response.json(
      { error: "Unable to update review right now." },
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
    const deleted = await deleteReviewInDb(id);
    if (!deleted) {
      return Response.json({ error: "Review not found." }, { status: 404 });
    }
    return Response.json({ deleted: true }, { status: 200 });
  } catch (error) {
    console.error("[DELETE /api/admin/reviews/[id]] Error:", error);
    return Response.json(
      { error: "Unable to delete review right now." },
      { status: 500 }
    );
  }
}
