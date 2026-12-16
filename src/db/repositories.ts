import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { type CartItem, createCartLineKey } from "../domain/cart/cartService";
import { getEffectivePriceCents } from "../domain/catalog/catalogService";
import type {
  CardTone,
  CollectionTag,
  CustomerReview,
  Product,
  ProductCategory,
  ProductColorway,
  ProductGalleryAngle,
  ProductStatus,
  ShoeType,
  ShortReel,
} from "../domain/catalog/types";
import {
  type CheckoutFormInput,
  type CheckoutValidationErrors,
  type OrderRecord,
  type OrderStatus,
  buildOrderRecord,
  calculateCheckoutPricing,
  validateCheckoutForm,
} from "../domain/checkout/checkoutService";
import { type AppDatabase, db as defaultDb } from "./client";
import {
  type OrderItemRow,
  type OrderRow,
  type ProductRow,
  type ReviewRow,
  type ShortRow,
  orderItems,
  orders,
  products,
  reviews,
  shorts,
} from "./schema";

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

function mapOrderRowsToRecord(
  orderRow: OrderRow,
  itemRows: readonly OrderItemRow[]
): OrderRecord {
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

  return mapOrderRowsToRecord(orderRow, itemRows);
}

// ============================================================================
// ADMIN REPOSITORY FUNCTIONS (Unit 9: Catalog & Order Management)
// ============================================================================

export interface CreateProductInput {
  readonly name: string;
  readonly slug?: string;
  readonly creatorName: string;
  readonly material: string;
  readonly category: ProductCategory;
  readonly shoeType: ShoeType;
  readonly collections?: readonly CollectionTag[];
  readonly priceCents: number;
  readonly discountPercent?: number | null;
  readonly demandScore?: number;
  readonly imageUrl: string;
  readonly lifestyleImageUrl?: string | null;
  readonly spotlightVideoUrl?: string | null;
  readonly gallery?: readonly ProductGalleryAngle[] | null;
  readonly cardTone?: CardTone;
  readonly status?: ProductStatus;
  readonly soldOut?: boolean;
  readonly featured?: boolean;
  readonly sizes?: readonly string[];
  readonly colorways?: readonly ProductColorway[];
  readonly tagline?: string | null;
}

export interface UpdateProductPatch {
  readonly name?: string;
  readonly creatorName?: string;
  readonly material?: string;
  readonly category?: ProductCategory;
  readonly shoeType?: ShoeType;
  readonly collections?: readonly CollectionTag[];
  readonly priceCents?: number;
  readonly discountPercent?: number | null;
  readonly demandScore?: number;
  readonly soldOut?: boolean;
  readonly featured?: boolean;
  readonly status?: ProductStatus;
  readonly cardTone?: CardTone;
  readonly imageUrl?: string;
  readonly lifestyleImageUrl?: string | null;
  readonly spotlightVideoUrl?: string | null;
  readonly gallery?: readonly ProductGalleryAngle[] | null;
  readonly colorways?: readonly ProductColorway[];
  readonly sizes?: readonly string[];
  readonly tagline?: string | null;
}

export type DeleteProductResult =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly code: "NOT_FOUND" | "IN_USE";
      readonly message: string;
    };

export type CreateProductResult =
  | { readonly ok: true; readonly product: Product }
  | {
      readonly ok: false;
      readonly code: "VALIDATION_ERROR" | "CONFLICT";
      readonly message: string;
    };

function slugifyProductName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Mengambil SEMUA produk (published, draft, archived) untuk halaman Admin.
 */
export async function listAllProductsAdmin(
  database: AppDatabase = defaultDb
): Promise<Product[]> {
  const rows = await database
    .select()
    .from(products)
    .orderBy(desc(products.createdAt), desc(products.demandScore));

  return rows.map(mapRowToProduct);
}

/**
 * Menambahkan produk footwear baru ke SQLite dengan validasi & pencegahan slug duplikat.
 */
export async function createProductInDb(
  input: CreateProductInput,
  database: AppDatabase = defaultDb
): Promise<CreateProductResult> {
  const name = input.name.trim();
  const slug = slugifyProductName(input.slug?.trim() || name);
  const creatorName = input.creatorName.trim() || "Jejak Studio";
  const material = input.material.trim() || "Engineered Knit & Foam";
  const imageUrl = input.imageUrl.trim();

  if (name.length < 2 || !slug) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Product name must be at least 2 alphanumeric characters.",
    };
  }

  if (!Number.isInteger(input.priceCents) || input.priceCents < 0) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Price must be a non-negative integer in cents.",
    };
  }

  if (
    input.discountPercent !== undefined &&
    input.discountPercent !== null &&
    (!Number.isInteger(input.discountPercent) ||
      input.discountPercent < 1 ||
      input.discountPercent > 90)
  ) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Discount percent must be between 1 and 90.",
    };
  }

  if (!imageUrl) {
    return {
      ok: false,
      code: "VALIDATION_ERROR",
      message: "Product image URL is required.",
    };
  }

  const [existing] = await database
    .select({ id: products.id })
    .from(products)
    .where(eq(products.slug, slug))
    .limit(1);

  if (existing) {
    return {
      ok: false,
      code: "CONFLICT",
      message: `A product with slug "${slug}" already exists.`,
    };
  }

  const id = `jkl-${slug}`;
  const today = new Date().toISOString().slice(0, 10);
  const defaultSizes =
    input.category === "kids"
      ? ["UK 1", "UK 2", "UK 3", "UK 4"]
      : ["UK 7", "UK 8", "UK 9", "UK 10"];

  const [inserted] = await database
    .insert(products)
    .values({
      id,
      slug,
      name,
      creatorId: "cr-01",
      creatorName,
      tagline: input.tagline?.trim() || null,
      category: input.category,
      shoeType: input.shoeType,
      collections:
        input.collections && input.collections.length > 0
          ? [...input.collections]
          : ["new-in"],
      material,
      priceCents: input.priceCents,
      discountPercent: input.discountPercent ?? null,
      demandScore: input.demandScore ?? 85,
      soldOut: input.soldOut ?? false,
      featured: input.featured ?? false,
      status: input.status ?? "published",
      releasedAt: today,
      cardTone: input.cardTone ?? "blue",
      imageUrl,
      lifestyleImageUrl: input.lifestyleImageUrl?.trim() || null,
      spotlightVideoUrl: input.spotlightVideoUrl?.trim() || null,
      modelUrl: null,
      gallery:
        input.gallery && input.gallery.length > 0 ? [...input.gallery] : null,
      colorways:
        input.colorways && input.colorways.length > 0
          ? [...input.colorways]
          : [{ name: "Original Edition", hex: "#171717" }],
      sizes:
        input.sizes && input.sizes.length > 0
          ? [...input.sizes]
          : defaultSizes,
      createdAt: new Date().toISOString(),
    })
    .returning();

  return { ok: true, product: mapRowToProduct(inserted) };
}

/**
 * Memperbarui field produk secara penuh (info dasar, media, gallery multi-sudut, collections, colorways, sizes).
 */
export async function updateProductInDb(
  productId: string,
  patch: UpdateProductPatch,
  database: AppDatabase = defaultDb
): Promise<Product | undefined> {
  const [existing] = await database
    .select()
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);

  if (!existing) {
    return undefined;
  }

  const [updated] = await database
    .update(products)
    .set({
      name: patch.name !== undefined ? patch.name.trim() : existing.name,
      creatorName:
        patch.creatorName !== undefined
          ? patch.creatorName.trim()
          : existing.creatorName,
      material:
        patch.material !== undefined ? patch.material.trim() : existing.material,
      category: patch.category ?? existing.category,
      shoeType: patch.shoeType ?? existing.shoeType,
      collections:
        patch.collections !== undefined
          ? [...patch.collections]
          : existing.collections,
      priceCents: patch.priceCents ?? existing.priceCents,
      discountPercent:
        patch.discountPercent !== undefined
          ? patch.discountPercent
          : existing.discountPercent,
      demandScore: patch.demandScore ?? existing.demandScore,
      soldOut: patch.soldOut ?? existing.soldOut,
      featured: patch.featured ?? existing.featured,
      status: patch.status ?? existing.status,
      cardTone: patch.cardTone ?? existing.cardTone,
      imageUrl:
        patch.imageUrl !== undefined ? patch.imageUrl.trim() : existing.imageUrl,
      lifestyleImageUrl:
        patch.lifestyleImageUrl !== undefined
          ? patch.lifestyleImageUrl?.trim() || null
          : existing.lifestyleImageUrl,
      spotlightVideoUrl:
        patch.spotlightVideoUrl !== undefined
          ? patch.spotlightVideoUrl?.trim() || null
          : existing.spotlightVideoUrl,
      gallery:
        patch.gallery !== undefined
          ? patch.gallery && patch.gallery.length > 0
            ? [...patch.gallery]
            : null
          : existing.gallery,
      colorways:
        patch.colorways !== undefined && patch.colorways.length > 0
          ? [...patch.colorways]
          : existing.colorways,
      sizes:
        patch.sizes !== undefined && patch.sizes.length > 0
          ? [...patch.sizes]
          : existing.sizes,
      tagline:
        patch.tagline !== undefined
          ? patch.tagline?.trim() || null
          : existing.tagline,
    })
    .where(eq(products.id, productId))
    .returning();

  return updated ? mapRowToProduct(updated) : undefined;
}

/**
 * Menghapus produk dari SQLite secara aman:
 * - Menolak jika produk sudah dipakai di riwayat pesanan (order_items) demi integritas data.
 */
export async function deleteProductInDb(
  productId: string,
  database: AppDatabase = defaultDb
): Promise<DeleteProductResult> {
  const [existing] = await database
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);

  if (!existing) {
    return { ok: false, code: "NOT_FOUND", message: "Product not found." };
  }

  const [linkedOrderItem] = await database
    .select({ id: orderItems.id })
    .from(orderItems)
    .where(eq(orderItems.productId, productId))
    .limit(1);

  if (linkedOrderItem) {
    return {
      ok: false,
      code: "IN_USE",
      message:
        "This product is linked to existing customer orders. Set its status to Archived instead of deleting.",
    };
  }

  await database.delete(products).where(eq(products.id, productId));
  return { ok: true };
}

/**
 * Mengambil seluruh pesanan terbaru + seluruh itemnya hanya dalam 2 query SQL
 * (batch fetch memakai inArray untuk menghindari masalah N+1 query!).
 */
export async function listRecentOrdersAdmin(
  database: AppDatabase = defaultDb
): Promise<OrderRecord[]> {
  const orderRows = await database
    .select()
    .from(orders)
    .orderBy(desc(orders.id));

  if (orderRows.length === 0) {
    return [];
  }

  const orderIds = orderRows.map((row) => row.id);
  const allItems = await database
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, orderIds));

  const itemsByOrderId = new Map<number, OrderItemRow[]>();
  for (const item of allItems) {
    const list = itemsByOrderId.get(item.orderId) ?? [];
    list.push(item);
    itemsByOrderId.set(item.orderId, list);
  }

  return orderRows.map((orderRow) =>
    mapOrderRowsToRecord(orderRow, itemsByOrderId.get(orderRow.id) ?? [])
  );
}

/**
 * Mengubah status fulfillment pesanan (confirmed -> processing -> shipped -> cancelled).
 */
export async function updateOrderStatusInDb(
  orderCode: string,
  nextStatus: OrderStatus,
  database: AppDatabase = defaultDb
): Promise<OrderRecord | undefined> {
  const normalized = orderCode.trim().toUpperCase();
  if (!normalized) {
    return undefined;
  }

  const [updated] = await database
    .update(orders)
    .set({ status: nextStatus })
    .where(eq(orders.orderCode, normalized))
    .returning();

  if (!updated) {
    return undefined;
  }

  const itemRows = await database
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, updated.id));

  return mapOrderRowsToRecord(updated, itemRows);
}

// ============================================================================
// SHORTS REELS CRUD (Tabel shorts)
// ============================================================================

export interface CreateShortInput {
  readonly productId: string;
  readonly title: string;
  readonly creatorName: string;
  readonly posterUrl: string;
  readonly videoUrl?: string | null;
  readonly sortOrder?: number;
}

export interface UpdateShortPatch {
  readonly productId?: string;
  readonly title?: string;
  readonly creatorName?: string;
  readonly posterUrl?: string;
  readonly videoUrl?: string | null;
  readonly sortOrder?: number;
}

function mapShortRow(row: ShortRow): ShortReel {
  return {
    id: row.id,
    productId: row.productId,
    title: row.title,
    creatorName: row.creatorName,
    posterUrl: row.posterUrl,
    videoUrl: row.videoUrl ?? undefined,
  };
}

export async function listShorts(
  database: AppDatabase = defaultDb
): Promise<ShortReel[]> {
  const rows = await database
    .select()
    .from(shorts)
    .orderBy(asc(shorts.sortOrder), desc(shorts.createdAt));

  return rows.map(mapShortRow);
}

export async function createShortInDb(
  input: CreateShortInput,
  database: AppDatabase = defaultDb
): Promise<ShortReel> {
  const id = `sh-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;

  const [inserted] = await database
    .insert(shorts)
    .values({
      id,
      productId: input.productId.trim(),
      title: input.title.trim(),
      creatorName: input.creatorName.trim() || "Jejak Studio",
      posterUrl: input.posterUrl.trim(),
      videoUrl: input.videoUrl?.trim() || null,
      sortOrder: input.sortOrder ?? 0,
      createdAt: new Date().toISOString(),
    })
    .returning();

  return mapShortRow(inserted);
}

export async function updateShortInDb(
  shortId: string,
  patch: UpdateShortPatch,
  database: AppDatabase = defaultDb
): Promise<ShortReel | undefined> {
  const [existing] = await database
    .select()
    .from(shorts)
    .where(eq(shorts.id, shortId))
    .limit(1);

  if (!existing) {
    return undefined;
  }

  const [updated] = await database
    .update(shorts)
    .set({
      productId:
        patch.productId !== undefined
          ? patch.productId.trim()
          : existing.productId,
      title: patch.title !== undefined ? patch.title.trim() : existing.title,
      creatorName:
        patch.creatorName !== undefined
          ? patch.creatorName.trim()
          : existing.creatorName,
      posterUrl:
        patch.posterUrl !== undefined
          ? patch.posterUrl.trim()
          : existing.posterUrl,
      videoUrl:
        patch.videoUrl !== undefined
          ? patch.videoUrl?.trim() || null
          : existing.videoUrl,
      sortOrder: patch.sortOrder ?? existing.sortOrder,
    })
    .where(eq(shorts.id, shortId))
    .returning();

  return updated ? mapShortRow(updated) : undefined;
}

export async function deleteShortInDb(
  shortId: string,
  database: AppDatabase = defaultDb
): Promise<boolean> {
  const deleted = await database
    .delete(shorts)
    .where(eq(shorts.id, shortId))
    .returning({ id: shorts.id });

  return deleted.length > 0;
}

// ============================================================================
// CUSTOMER REVIEWS CRUD (Tabel reviews)
// ============================================================================

export interface CreateReviewInput {
  readonly authorName: string;
  readonly rating: 1 | 2 | 3 | 4 | 5;
  readonly comment: string;
  readonly source?: string;
  readonly productId?: string | null;
}

export interface UpdateReviewPatch {
  readonly authorName?: string;
  readonly rating?: 1 | 2 | 3 | 4 | 5;
  readonly comment?: string;
  readonly source?: string;
  readonly productId?: string | null;
}

function clampReviewRating(value: number): 1 | 2 | 3 | 4 | 5 {
  const rounded = Math.round(value);
  if (rounded <= 1) return 1;
  if (rounded === 2) return 2;
  if (rounded === 3) return 3;
  if (rounded === 4) return 4;
  return 5;
}

function mapReviewRow(row: ReviewRow): CustomerReview {
  return {
    id: row.id,
    authorName: row.authorName,
    rating: clampReviewRating(row.rating),
    comment: row.comment,
    source: row.source,
    productId: row.productId ?? undefined,
  };
}

export async function listReviews(
  database: AppDatabase = defaultDb
): Promise<CustomerReview[]> {
  const rows = await database
    .select()
    .from(reviews)
    .orderBy(desc(reviews.createdAt));

  return rows.map(mapReviewRow);
}

export async function createReviewInDb(
  input: CreateReviewInput,
  database: AppDatabase = defaultDb
): Promise<CustomerReview> {
  const id = `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`;

  const [inserted] = await database
    .insert(reviews)
    .values({
      id,
      authorName: input.authorName.trim(),
      rating: clampReviewRating(input.rating),
      comment: input.comment.trim(),
      source: input.source?.trim() || "Verified Buyer",
      productId: input.productId?.trim() || null,
      createdAt: new Date().toISOString(),
    })
    .returning();

  return mapReviewRow(inserted);
}

export async function updateReviewInDb(
  reviewId: string,
  patch: UpdateReviewPatch,
  database: AppDatabase = defaultDb
): Promise<CustomerReview | undefined> {
  const [existing] = await database
    .select()
    .from(reviews)
    .where(eq(reviews.id, reviewId))
    .limit(1);

  if (!existing) {
    return undefined;
  }

  const [updated] = await database
    .update(reviews)
    .set({
      authorName:
        patch.authorName !== undefined
          ? patch.authorName.trim()
          : existing.authorName,
      rating:
        patch.rating !== undefined
          ? clampReviewRating(patch.rating)
          : existing.rating,
      comment:
        patch.comment !== undefined ? patch.comment.trim() : existing.comment,
      source:
        patch.source !== undefined ? patch.source.trim() : existing.source,
      productId:
        patch.productId !== undefined
          ? patch.productId?.trim() || null
          : existing.productId,
    })
    .where(eq(reviews.id, reviewId))
    .returning();

  return updated ? mapReviewRow(updated) : undefined;
}

export async function deleteReviewInDb(
  reviewId: string,
  database: AppDatabase = defaultDb
): Promise<boolean> {
  const deleted = await database
    .delete(reviews)
    .where(eq(reviews.id, reviewId))
    .returning({ id: reviews.id });

  return deleted.length > 0;
}
