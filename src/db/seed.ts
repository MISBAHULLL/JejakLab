import { CATALOG_SEED } from "@/domain/catalog/seed";
import type { Product } from "@/domain/catalog/types";
import { db, dbClient } from "./client";
import { type NewProductRow, products } from "./schema";

function mapProductToRow(product: Product): NewProductRow {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    creatorId: product.creatorId,
    creatorName: product.creatorName,
    tagline: product.tagline ?? null,
    category: product.category,
    shoeType: product.shoeType,
    collections: [...product.collections],
    material: product.material,
    priceCents: product.priceCents,
    discountPercent: product.discountPercent ?? null,
    demandScore: product.demandScore,
    soldOut: product.soldOut,
    featured: product.featured,
    status: product.status,
    releasedAt: product.releasedAt,
    cardTone: product.cardTone,
    imageUrl: product.imageUrl,
    lifestyleImageUrl: product.lifestyleImageUrl ?? null,
    spotlightVideoUrl: product.spotlightVideoUrl ?? null,
    modelUrl: product.modelUrl ?? null,
    gallery: product.gallery ? [...product.gallery] : null,
    colorways: [...product.colorways],
    sizes: [...product.sizes],
    createdAt: new Date().toISOString(),
  };
}

/**
 * Seed katalog produk secara idempotent (aman dijalankan berkali-kali).
 * Jika ID produk sudah ada, record di-update agar selalu sinkron dengan data seed.
 */
async function main() {
  const rows = CATALOG_SEED.map(mapProductToRow);

  for (const row of rows) {
    await db
      .insert(products)
      .values(row)
      .onConflictDoUpdate({
        target: products.id,
        set: {
          slug: row.slug,
          name: row.name,
          creatorId: row.creatorId,
          creatorName: row.creatorName,
          tagline: row.tagline,
          category: row.category,
          shoeType: row.shoeType,
          collections: row.collections,
          material: row.material,
          priceCents: row.priceCents,
          discountPercent: row.discountPercent,
          demandScore: row.demandScore,
          soldOut: row.soldOut,
          featured: row.featured,
          status: row.status,
          releasedAt: row.releasedAt,
          cardTone: row.cardTone,
          imageUrl: row.imageUrl,
          lifestyleImageUrl: row.lifestyleImageUrl,
          spotlightVideoUrl: row.spotlightVideoUrl,
          modelUrl: row.modelUrl,
          gallery: row.gallery,
          colorways: row.colorways,
          sizes: row.sizes,
        },
      });
  }

  console.log(`Seeded ${rows.length} products into local SQLite database.`);
  dbClient.close();
}

main().catch((error) => {
  console.error("Failed to seed database:", error);
  dbClient.close();
  process.exit(1);
});
