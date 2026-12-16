import {
  type UpdateProductPatch,
  deleteProductInDb,
  updateProductInDb,
} from "@/db/repositories";
import type {
  CardTone,
  CollectionTag,
  ProductCategory,
  ProductColorway,
  ProductGalleryAngle,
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
const VALID_TONES = new Set<CardTone>(["rose", "amber", "blue", "peach"]);
const VALID_COLLECTIONS = new Set<CollectionTag>([
  "new-in",
  "in-high-demand",
  "fresh-picks",
  "fit-for-everyday",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseGallery(
  raw: unknown
): readonly ProductGalleryAngle[] | null | undefined {
  if (raw === undefined) return undefined;
  if (raw === null) return null;
  if (!Array.isArray(raw)) return undefined;

  const valid: ProductGalleryAngle[] = [];
  for (const entry of raw) {
    if (
      isRecord(entry) &&
      typeof entry.label === "string" &&
      entry.label.trim().length > 0 &&
      typeof entry.imageUrl === "string" &&
      entry.imageUrl.trim().length > 0
    ) {
      valid.push({
        label: entry.label.trim(),
        imageUrl: entry.imageUrl.trim(),
      });
    }
  }
  return valid;
}

function parseColorways(raw: unknown): readonly ProductColorway[] | undefined {
  if (!Array.isArray(raw)) return undefined;

  const valid: ProductColorway[] = [];
  for (const entry of raw) {
    if (
      isRecord(entry) &&
      typeof entry.name === "string" &&
      entry.name.trim().length > 0 &&
      typeof entry.hex === "string" &&
      entry.hex.trim().length > 0
    ) {
      valid.push({
        name: entry.name.trim(),
        hex: entry.hex.trim(),
        imageUrl:
          typeof entry.imageUrl === "string" && entry.imageUrl.trim()
            ? entry.imageUrl.trim()
            : undefined,
        previewFilter:
          typeof entry.previewFilter === "string" && entry.previewFilter.trim()
            ? entry.previewFilter.trim()
            : undefined,
      });
    }
  }
  return valid.length > 0 ? valid : undefined;
}

function parseSizes(raw: unknown): readonly string[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const sizes = raw
    .filter((entry): entry is string => typeof entry === "string")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return sizes.length > 0 ? sizes : undefined;
}

function parseCollections(raw: unknown): readonly CollectionTag[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  return raw.filter(
    (entry): entry is CollectionTag =>
      typeof entry === "string" &&
      VALID_COLLECTIONS.has(entry as CollectionTag)
  );
}

/**
 * PATCH /api/admin/products/[id]
 * Memperbarui penuh atribut produk termasuk media multi-sudut, On-Foot editorial,
 * video spotlight 16:9, collections, demandScore, colorways, dan sizes.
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

  if (
    raw.demandScore !== undefined &&
    (typeof raw.demandScore !== "number" ||
      !Number.isInteger(raw.demandScore) ||
      raw.demandScore < 0 ||
      raw.demandScore > 100)
  ) {
    return Response.json(
      { error: "demandScore must be an integer between 0 and 100." },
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
    collections: parseCollections(raw.collections),
    priceCents: typeof raw.priceCents === "number" ? raw.priceCents : undefined,
    discountPercent:
      raw.discountPercent === null
        ? null
        : typeof raw.discountPercent === "number"
          ? raw.discountPercent
          : undefined,
    demandScore:
      typeof raw.demandScore === "number" ? raw.demandScore : undefined,
    soldOut: typeof raw.soldOut === "boolean" ? raw.soldOut : undefined,
    featured: typeof raw.featured === "boolean" ? raw.featured : undefined,
    status:
      typeof raw.status === "string" &&
      VALID_STATUSES.has(raw.status as ProductStatus)
        ? (raw.status as ProductStatus)
        : undefined,
    cardTone:
      typeof raw.cardTone === "string" && VALID_TONES.has(raw.cardTone as CardTone)
        ? (raw.cardTone as CardTone)
        : undefined,
    imageUrl: typeof raw.imageUrl === "string" ? raw.imageUrl : undefined,
    lifestyleImageUrl:
      raw.lifestyleImageUrl === null
        ? null
        : typeof raw.lifestyleImageUrl === "string"
          ? raw.lifestyleImageUrl
          : undefined,
    spotlightVideoUrl:
      raw.spotlightVideoUrl === null
        ? null
        : typeof raw.spotlightVideoUrl === "string"
          ? raw.spotlightVideoUrl
          : undefined,
    gallery: parseGallery(raw.gallery),
    colorways: parseColorways(raw.colorways),
    sizes: parseSizes(raw.sizes),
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

/**
 * DELETE /api/admin/products/[id]
 * Menghapus produk jika belum pernah dipakai pada pesanan customer.
 */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await deleteProductInDb(id);

    if (!result.ok) {
      const status = result.code === "IN_USE" ? 409 : 404;
      return Response.json(
        { error: result.message, code: result.code },
        { status }
      );
    }

    return Response.json({ deleted: true }, { status: 200 });
  } catch (error) {
    console.error("[DELETE /api/admin/products/[id]] Error:", error);
    return Response.json(
      { error: "Unable to delete product right now." },
      { status: 500 }
    );
  }
}
