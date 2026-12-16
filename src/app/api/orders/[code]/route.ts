import { findOrderByCode } from "@/db/repositories";

/**
 * GET /api/orders/[code]
 * Melacak detail pesanan + seluruh itemnya dari SQLite berdasarkan orderCode (misal JKL-2026-AB12).
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const order = await findOrderByCode(code);

    if (!order) {
      return Response.json({ error: "Order not found." }, { status: 404 });
    }

    return Response.json({ order }, { status: 200 });
  } catch (error) {
    console.error("[GET /api/orders/[code]] Failed to fetch order:", error);
    return Response.json(
      { error: "Unable to retrieve order details right now." },
      { status: 500 }
    );
  }
}
