import {
  type CreateOrderPayload,
  type OrderItemRequest,
  createVerifiedOrder,
} from "@/db/repositories";
import type {
  CheckoutFormInput,
  ShippingMethod,
} from "@/domain/checkout/checkoutService";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseShippingMethod(value: unknown): ShippingMethod {
  return value === "express" ? "express" : "standard";
}

function parseRequestPayload(raw: unknown): CreateOrderPayload | null {
  if (!isRecord(raw) || !isRecord(raw.customer) || !Array.isArray(raw.items)) {
    return null;
  }

  const c = raw.customer;
  const customer: CheckoutFormInput = {
    fullName: typeof c.fullName === "string" ? c.fullName : "",
    email: typeof c.email === "string" ? c.email : "",
    addressLine: typeof c.addressLine === "string" ? c.addressLine : "",
    city: typeof c.city === "string" ? c.city : "",
    postalCode: typeof c.postalCode === "string" ? c.postalCode : "",
    country: typeof c.country === "string" ? c.country : "",
    shippingMethod: parseShippingMethod(c.shippingMethod),
    deliveryNotes:
      typeof c.deliveryNotes === "string" ? c.deliveryNotes : undefined,
  };

  const items: OrderItemRequest[] = raw.items
    .filter(isRecord)
    .map((entry) => ({
      productId: typeof entry.productId === "string" ? entry.productId : "",
      colorName: typeof entry.colorName === "string" ? entry.colorName : "",
      size: typeof entry.size === "string" ? entry.size : "",
      quantity: typeof entry.quantity === "number" ? entry.quantity : 0,
    }));

  return {
    items,
    customer,
    promoCode: typeof raw.promoCode === "string" ? raw.promoCode : undefined,
  };
}

/**
 * POST /api/orders
 * Menerima item + alamat customer, memverifikasi & menghitung ulang harga di server,
 * lalu menyimpan pesanan ke tabel orders + order_items secara atomik.
 */
export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 }
    );
  }

  const payload = parseRequestPayload(rawBody);
  if (!payload) {
    return Response.json(
      { error: "Invalid order payload structure." },
      { status: 400 }
    );
  }

  try {
    const result = await createVerifiedOrder(payload);

    if (!result.ok) {
      return Response.json(
        {
          error: result.message,
          code: result.code,
          fieldErrors: result.fieldErrors,
        },
        { status: 400 }
      );
    }

    return Response.json({ order: result.order }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/orders] Failed to create order:", error);
    return Response.json(
      { error: "Unable to process your order right now. Please try again." },
      { status: 500 }
    );
  }
}
