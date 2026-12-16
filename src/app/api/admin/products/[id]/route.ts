import {
  type UpdateProductPatch,
  updateProductInDb,
} from "@/db/repositories";
import type {
  ProductCategory,
  ProductStatus,
  ShoeType,
} from "@/domain/catalog/types";

const VALID_CATEGORIES = new Set<ProductCategory>(["men", "women", "kids"]);
const VALID_SHOE_TYPES = new Set<ShoeType>([
  "sneakers",
  "mules",
  "boots",
  "slides",
  "barefoot",
]);
const VALID_STATUSES = new Set<ProductStatus>([
  "draft",
  "published",
  "archived",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * PATCH /api/admin/products/[id]
 * Memperbarui sebagian atribut produk (nama, harga, diskon, stok, status, gambar).
 */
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
    return Response.json(
      { error: "Invalid product patch payload." },
      { status: 400 }
    );
  }

  if (
    raw.priceCents !== undefined &&
    (typeof raw.priceCents !== "number" ||
      !Number.isInteger(raw.priceCents) ||
      raw.priceCents < 0)
  ) {
    return Response.json(
      { error: "priceCents must be a non-negative integer." },
      { status: 400 }
    );
  }

  if (
    raw.discountPercent !== undefined &&
    raw.discountPercent !== null &&
    (typeof raw.discountPercent !== "number" ||
      !Number.isInteger(raw.discountPercent) ||
      raw.discountPercent < 1 ||
      raw.discountPercent > 90)
  ) {
    return Response.json(
      { error: "discountPercent must be null or an integer between 1 and 90." },
      { status: 400 }
    );
  }

  const patch: UpdateProductPatch = {
    name: typeof raw.name === "string" ? raw.name : undefined,
    creatorName:
      typeof raw.creatorName === "string" ? raw.creatorName : undefined,
    material: typeof raw.material === "string" ? raw.material : undefined,
    category:
      typeof raw.category === "string" &&
      VALID_CATEGORIES.has(raw.category as ProductCategory)
        ? (raw.category as ProductCategory)
        : undefined,
    shoeType:
      typeof raw.shoeType === "string" &&
      VALID_SHOE_TYPES.has(raw.shoeType as ShoeType)
        ? (raw.shoeType as ShoeType)
        : undefined,
    priceCents: typeof raw.priceCents === "number" ? raw.priceCents : undefined,
    discountPercent:
      raw.discountPercent === null
        ? null
        : typeof raw.discountPercent === "number"
          ? raw.discountPercent
          : undefined,
    soldOut: typeof raw.soldOut === "boolean" ? raw.soldOut : undefined,
    status:
      typeof raw.status === "string" &&
      VALID_STATUSES.has(raw.status as ProductStatus)
        ? (raw.status as ProductStatus)
        : undefined,
    imageUrl: typeof raw.imageUrl === "string" ? raw.imageUrl : undefined,
    tagline:
      raw.tagline === null
        ? null
        : typeof raw.tagline === "string"
          ? raw.tagline
          : undefined,
  };

  try {
    const { id } = await params;
    const updated = await updateProductInDb(id, patch);

    if (!updated) {
      return Response.json({ error: "Product not found." }, { status: 404 });
    }

    return Response.json({ product: updated }, { status: 200 });
  } catch (error) {
    console.error("[PATCH /api/admin/products/[id]] Error:", error);
    return Response.json(
      { error: "Unable to update product right now." },
      { status: 500 }
    );
  }
}
