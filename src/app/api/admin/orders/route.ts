import { listRecentOrdersAdmin } from "@/db/repositories";

/**
 * GET /api/admin/orders
 * Mengembalikan seluruh pesanan terbaru beserta itemnya dari SQLite.
 */
export async function GET() {
  try {
    const orders = await listRecentOrdersAdmin();
    return Response.json({ orders, total: orders.length }, { status: 200 });
  } catch (error) {
    console.error("[GET /api/admin/orders] Error:", error);
    return Response.json(
      { error: "Unable to load orders right now." },
      { status: 500 }
    );
  }
}
