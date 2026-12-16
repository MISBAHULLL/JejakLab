import { updateOrderStatusInDb } from "@/db/repositories";
import type { OrderStatus } from "@/domain/checkout/checkoutService";

const VALID_ORDER_STATUSES = new Set<OrderStatus>([
  "confirmed",
  "processing",
  "shipped",
  "cancelled",
]);

/**
 * PATCH /api/admin/orders/[code]
 * Mengubah status fulfillment pesanan (confirmed | processing | shipped | cancelled).
 */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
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

  const statusValue =
    typeof raw === "object" && raw !== null
      ? (raw as Record<string, unknown>).status
      : undefined;

  if (
    typeof statusValue !== "string" ||
    !VALID_ORDER_STATUSES.has(statusValue as OrderStatus)
  ) {
    return Response.json(
      {
        error:
          "status must be one of: confirmed, processing, shipped, cancelled.",
      },
      { status: 400 }
    );
  }

  try {
    const { code } = await params;
    const updated = await updateOrderStatusInDb(
      code,
      statusValue as OrderStatus
    );

    if (!updated) {
      return Response.json({ error: "Order not found." }, { status: 404 });
    }

    return Response.json({ order: updated }, { status: 200 });
  } catch (error) {
    console.error("[PATCH /api/admin/orders/[code]] Error:", error);
    return Response.json(
      { error: "Unable to update order status right now." },
      { status: 500 }
    );
  }
}
