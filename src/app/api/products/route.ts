import type { NextRequest } from "next/server";
import { listPublishedProducts } from "@/db/repositories";
import { selectCatalogProducts } from "@/domain/catalog/catalogService";
import type { ProductCategory, ShoeType } from "@/domain/catalog/types";

const VALID_CATEGORIES = new Set<ProductCategory>(["men", "women", "kids"]);
const VALID_SHOE_TYPES = new Set<ShoeType>([
  "sneakers",
  "mules",
  "boots",
  "slides",
  "barefoot",
]);

/**
 * GET /api/products?category=men&shoeType=sneakers&search=lattice
 * Mengembalikan daftar produk berstatus "published" langsung dari SQLite.
 */
export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const rawCategory = params.get("category")?.trim().toLowerCase();
    const rawShoeType = params.get("shoeType")?.trim().toLowerCase();
    const search = params.get("search")?.trim() || undefined;

    const category =
      rawCategory && VALID_CATEGORIES.has(rawCategory as ProductCategory)
        ? (rawCategory as ProductCategory)
        : undefined;
    const shoeType =
      rawShoeType && VALID_SHOE_TYPES.has(rawShoeType as ShoeType)
        ? (rawShoeType as ShoeType)
        : undefined;

    const published = await listPublishedProducts();
    const filtered = selectCatalogProducts(published, {
      category,
      shoeType,
      search,
    });

    return Response.json(
      {
        products: filtered,
        total: filtered.length,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[GET /api/products] Failed to load products:", error);
    return Response.json(
      { error: "Unable to load catalog products right now." },
      { status: 500 }
    );
  }
}
