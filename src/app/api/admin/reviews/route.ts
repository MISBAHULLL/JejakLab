import { createReviewInDb, listReviews } from "@/db/repositories";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export async function GET() {
  try {
    const reviews = await listReviews();
    return Response.json({ reviews, total: reviews.length }, { status: 200 });
  } catch (error) {
    console.error("[GET /api/admin/reviews] Error:", error);
    return Response.json(
      { error: "Unable to load reviews right now." },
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
    return Response.json({ error: "Invalid review payload." }, { status: 400 });
  }

  const authorName =
    typeof raw.authorName === "string" ? raw.authorName.trim() : "";
  const comment = typeof raw.comment === "string" ? raw.comment.trim() : "";
  const rating =
    typeof raw.rating === "number" &&
    Number.isInteger(raw.rating) &&
    raw.rating >= 1 &&
    raw.rating <= 5
      ? (raw.rating as 1 | 2 | 3 | 4 | 5)
      : 5;

  if (authorName.length < 2 || comment.length < 4) {
    return Response.json(
      { error: "authorName (min 2 chars) and comment (min 4 chars) required." },
      { status: 400 }
    );
  }

  try {
    const review = await createReviewInDb({
      authorName,
      rating,
      comment,
      source: typeof raw.source === "string" ? raw.source : "Verified Buyer",
      productId: typeof raw.productId === "string" ? raw.productId : null,
    });
    return Response.json({ review }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/admin/reviews] Error:", error);
    return Response.json(
      { error: "Unable to create review right now." },
      { status: 500 }
    );
  }
}
