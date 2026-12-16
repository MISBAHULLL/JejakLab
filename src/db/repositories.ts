import { and, desc, eq, inArray } from "drizzle-orm";
import { type CartItem, createCartLineKey } from "../domain/cart/cartService";
import { getEffectivePriceCents } from "../domain/catalog/catalogService";
import type { Product } from "../domain/catalog/types";
import {
  type CheckoutFormInput,
  type CheckoutValidationErrors,
  type OrderRecord,
  buildOrderRecord,
  calculateCheckoutPricing,
  validateCheckoutForm,
} from "../domain/checkout/checkoutService";
import { type AppDatabase, db as defaultDb } from "./client";
import { type ProductRow, orderItems, orders, products } from "./schema";

export interface OrderItemRequest {
  readonly productId: string;
  readonly colorName: string;
  readonly size: string;
  readonly quantity: number;
}

export interface CreateOrderPayload {
  readonly items: readonly OrderItemRequest[];
  readonly customer: CheckoutFormInput;
  readonly promoCode?: string;
}

export type CreateOrderResult =
  | { readonly ok: true; readonly order: OrderRecord }
  | {
      readonly ok: false;
      readonly code: "VALIDATION_ERROR" | "INVALID_ITEMS";
      readonly message: string;
      readonly fieldErrors?: CheckoutValidationErrors;
    };

/**
 * Menerjemahkan 1 baris SQLite (null) ke kontrak domain Product (undefined).
 */
export function mapRowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    creatorId: row.creatorId,
    creatorName: row.creatorName,
    material: row.material,
    category: row.category,
    shoeType: row.shoeType,
    collections: row.collections,
    priceCents: row.priceCents,
    discountPercent: row.discountPercent ?? undefined,
    soldOut: row.soldOut,
    demandScore: row.demandScore,
    colorways: row.colorways,
    sizes: row.sizes,
    cardTone: row.cardTone,
    imageUrl: row.imageUrl,
    gallery: row.gallery ?? undefined,
    lifestyleImageUrl: row.lifestyleImageUrl ?? undefined,
    spotlightVideoUrl: row.spotlightVideoUrl ?? undefined,
    modelUrl: row.modelUrl ?? undefined,
    tagline: row.tagline ?? undefined,
    featured: row.featured,
    releasedAt: row.releasedAt,
    status: row.status,
  };
}

/**
 * Mengambil seluruh produk berstatus "published" dari database, urut demand tertinggi.
 */
export async function listPublishedProducts(
  database: AppDatabase = defaultDb
): Promise<Product[]> {
  const rows = await database
    .select()
    .from(products)
    .where(eq(products.status, "published"))
    .orderBy(desc(products.demandScore));

  return rows.map(mapRowToProduct);
}

/**
 * Mengambil 1 produk published berdasarkan slug.
 */
export async function findPublishedProductBySlug(
  slug: string,
  database: AppDatabase = defaultDb
): Promise<Product | undefined> {
  const normalized = slug.trim().toLowerCase();
  if (!normalized) {
    return undefined;
  }

  const [row] = await database
    .select()
    .from(products)
    .where(and(eq(products.slug, normalized), eq(products.status, "published")))
    .limit(1);

  return row ? mapRowToProduct(row) : undefined;
}

/**
 * Memverifikasi item & menghitung ulang seluruh harga DI SERVER dari database
 * (mencegah price tampering dari browser), lalu menyimpan orders + order_items
 * secara atomik dalam 1 transaksi database.
 */
export async function createVerifiedOrder(
  payload: CreateOrderPayload,
  database: AppDatabase = defaultDb,
  options?: { readonly now?: Date; readonly suffix?: string }
): Promise<CreateOrderResult> {
  // 1. Validasi form customer di server (reuse domain checkoutService)
  const fieldErrors = validateCheckoutForm(payload.customer);
  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Please check the required shipping fields.",
      fieldErrors,
    };
  }

  if (!Array.isArray(payload.items) || payload.items.length === 0) {
    return {
      ok: false,
      code: "INVALID_ITEMS",
      message: "Your order must contain at least one item.",
    };
  }

  // 2. Ambil data produk asli dari DB (JANGAN percaya harga dari client!)
  const requestedIds = Array.from(
    new Set(payload.items.map((item) => item.productId))
  );
  const dbRows = await database
    .select()
    .from(products)
    .where(
      and(
        inArray(products.id, requestedIds),
        eq(products.status, "published")
      )
    );

  const productMap = new Map<string, Product>(
    dbRows.map((row) => [row.id, mapRowToProduct(row)])
  );

  // 3. Bangun daftar CartItem terverifikasi dengan harga asli DB
  const verifiedItems: CartItem[] = [];
  for (const reqItem of payload.items) {
    if (!Number.isInteger(reqItem.quantity) || reqItem.quantity < 1) {
      return {
        ok: false,
        code: "INVALID_ITEMS",
        message: "Item quantity must be a positive integer.",
      };
    }

    const dbProduct = productMap.get(reqItem.productId);
    if (!dbProduct) {
      return {
        ok: false,
        code: "INVALID_ITEMS",
        message: `Product "${reqItem.productId}" is unavailable.`,
      };
    }

    if (dbProduct.soldOut) {
      return {
        ok: false,
        code: "INVALID_ITEMS",
        message: `${dbProduct.name} is currently sold out.`,
      };
    }

    const matchedColor =
      dbProduct.colorways.find(
        (c) => c.name.toLowerCase() === reqItem.colorName.trim().toLowerCase()
      ) ?? dbProduct.colorways[0];

    const unitPriceCents = getEffectivePriceCents(
      dbProduct.priceCents,
      dbProduct.discountPercent
    );

    verifiedItems.push({
      lineKey: createCartLineKey(
        dbProduct.id,
        matchedColor.name,
        reqItem.size
      ),
      productId: dbProduct.id,
      productName: dbProduct.name,
      imageUrl: matchedColor.imageUrl ?? dbProduct.imageUrl,
      colorName: matchedColor.name,
      size: reqItem.size.trim(),
      unitPriceCents,
      quantity: reqItem.quantity,
    });
  }

  // 4. Hitung ulang subtotal, promo, ongkir, dan total DI SERVER
  const pricing = calculateCheckoutPricing(
    verifiedItems,
    payload.customer.shippingMethod,
    payload.promoCode
  );
  const orderRecord = buildOrderRecord(
    verifiedItems,
    payload.customer,
    pricing,
    options
  );

  // 5. Simpan orders + order_items secara ATOMIK dalam 1 transaksi DB
  await database.transaction(async (tx) => {
    const [insertedOrder] = await tx
      .insert(orders)
      .values({
        orderCode: orderRecord.orderCode,
        status: "confirmed",
        customerName: orderRecord.customer.fullName,
        customerEmail: orderRecord.customer.email,
        addressLine: orderRecord.customer.addressLine,
        city: orderRecord.customer.city,
        postalCode: orderRecord.customer.postalCode,
        country: orderRecord.customer.country,
        shippingMethod: orderRecord.customer.shippingMethod,
        deliveryNotes: orderRecord.customer.deliveryNotes ?? null,
        promoCode: orderRecord.pricing.appliedPromoCode,
        subtotalCents: orderRecord.pricing.subtotalCents,
        discountCents: orderRecord.pricing.discountCents,
        shippingCents: orderRecord.pricing.shippingCents,
        totalCents: orderRecord.pricing.totalCents,
        estimatedDeliveryLabel: orderRecord.estimatedDeliveryLabel,
        createdAt: orderRecord.createdAt,
      })
      .returning({ id: orders.id });

    await tx.insert(orderItems).values(
      orderRecord.items.map((item) => ({
        orderId: insertedOrder.id,
        productId: item.productId,
        lineKey: item.lineKey,
        productName: item.productName,
        imageUrl: item.imageUrl,
        colorName: item.colorName,
        size: item.size,
        unitPriceCents: item.unitPriceCents,
        quantity: item.quantity,
      }))
    );
  });

  return { ok: true, order: orderRecord };
}

/**
 * Mencari detail lengkap pesanan + seluruh itemnya berdasarkan orderCode (misal JKL-2026-AB12).
 */
export async function findOrderByCode(
  orderCode: string,
  database: AppDatabase = defaultDb
): Promise<OrderRecord | undefined> {
  const normalized = orderCode.trim().toUpperCase();
  if (!normalized) {
    return undefined;
  }

  const [orderRow] = await database
    .select()
    .from(orders)
    .where(eq(orders.orderCode, normalized))
    .limit(1);

  if (!orderRow) {
    return undefined;
  }

  const itemRows = await database
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderRow.id));

  return {
    orderCode: orderRow.orderCode,
    status: orderRow.status,
    createdAt: orderRow.createdAt,
    estimatedDeliveryLabel: orderRow.estimatedDeliveryLabel,
    items: itemRows.map((row) => ({
      lineKey: row.lineKey,
      productId: row.productId,
      productName: row.productName,
      imageUrl: row.imageUrl,
      colorName: row.colorName,
      size: row.size,
      unitPriceCents: row.unitPriceCents,
      quantity: row.quantity,
    })),
    customer: {
      fullName: orderRow.customerName,
      email: orderRow.customerEmail,
      addressLine: orderRow.addressLine,
      city: orderRow.city,
      postalCode: orderRow.postalCode,
      country: orderRow.country,
      shippingMethod: orderRow.shippingMethod,
      deliveryNotes: orderRow.deliveryNotes ?? undefined,
    },
    pricing: {
      subtotalCents: orderRow.subtotalCents,
      discountCents: orderRow.discountCents,
      shippingCents: orderRow.shippingCents,
      totalCents: orderRow.totalCents,
      appliedPromoCode: orderRow.promoCode,
      promoError: null,
    },
  };
}
