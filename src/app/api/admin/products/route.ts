import {
  type CreateProductInput,
  createProductInDb,
  listAllProductsAdmin,
} from "@/db/repositories";
import type {
  CardTone,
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
const VALID_TONES = new Set<CardTone>(["rose", "amber", "blue", "peach"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/**
 * GET /api/admin/products
 * Mengembalikan seluruh produk (published, draft, archived) untuk dashboard Admin.
 */
export async function GET() {
  try {
    const products = await listAllProductsAdmin();
    return Response.json(
      { products, total: products.length },
      { status: 200 }
    );
  } catch (error) {
    console.error("[GET /api/admin/products] Error:", error);
    return Response.json(
      { error: "Unable to load products right now." },
      { status: 500 }
    );
  }
}

/**
 * POST /api/admin/products
 * Menambahkan produk footwear baru ke SQLite.
 */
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
    return Response.json(
      { error: "Invalid product payload." },
      { status: 400 }
    );
  }

  const category =
    typeof raw.category === "string" &&
    VALID_CATEGORIES.has(raw.category as ProductCategory)
      ? (raw.category as ProductCategory)
      : "men";

  const shoeType =
    typeof raw.shoeType === "string" &&
    VALID_SHOE_TYPES.has(raw.shoeType as ShoeType)
      ? (raw.shoeType as ShoeType)
      : "sneakers";

  const status =
    typeof raw.status === "string" &&
    VALID_STATUSES.has(raw.status as ProductStatus)
      ? (raw.status as ProductStatus)
      : "published";

  const cardTone =
    typeof raw.cardTone === "string" && VALID_TONES.has(raw.cardTone as CardTone)
      ? (raw.cardTone as CardTone)
      : "blue";

  const input: CreateProductInput = {
    name: typeof raw.name === "string" ? raw.name : "",
    slug: typeof raw.slug === "string" ? raw.slug : undefined,
    creatorName:
      typeof raw.creatorName === "string" ? raw.creatorName : "Jejak Studio",
    material:
      typeof raw.material === "string" ? raw.material : "Engineered Footwear",
    category,
    shoeType,
    priceCents: typeof raw.priceCents === "number" ? raw.priceCents : -1,
    discountPercent:
      raw.discountPercent === null || raw.discountPercent === undefined
        ? null
        : typeof raw.discountPercent === "number"
          ? raw.discountPercent
          : -1,
    imageUrl: typeof raw.imageUrl === "string" ? raw.imageUrl : "",
    cardTone,
    status,
    soldOut: typeof raw.soldOut === "boolean" ? raw.soldOut : false,
    tagline: typeof raw.tagline === "string" ? raw.tagline : undefined,
  };

  try {
    const result = await createProductInDb(input);

    if (!result.ok) {
      const statusCode = result.code === "CONFLICT" ? 409 : 400;
      return Response.json(
        { error: result.message, code: result.code },
        { status: statusCode }
      );
    }

    return Response.json({ product: result.product }, { status: 201 });
  } catch (error) {
    console.error("[POST /api/admin/products] Error:", error);
    return Response.json(
      { error: "Unable to create product right now." },
      { status: 500 }
    );
  }
}
