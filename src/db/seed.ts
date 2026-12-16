import {
  CATALOG_SEED,
  REVIEWS_SEED,
  SHORTS_SEED,
} from "@/domain/catalog/seed";
import type { Product } from "@/domain/catalog/types";
import { db, dbClient } from "./client";
import { type NewProductRow, products, reviews, shorts } from "./schema";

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
 * Seed katalog produk, shorts video, dan reviews secara idempotent (aman dijalankan berkali-kali).
 */
async function main() {
  const now = new Date().toISOString();
  const productRows = CATALOG_SEED.map(mapProductToRow);

  for (const row of productRows) {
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

  for (let i = 0; i < SHORTS_SEED.length; i++) {
    const short = SHORTS_SEED[i];
    await db
      .insert(shorts)
      .values({
        id: short.id,
        productId: short.productId,
        title: short.title,
        creatorName: short.creatorName,
        posterUrl: short.posterUrl,
        videoUrl: short.videoUrl ?? null,
        sortOrder: i,
        createdAt: now,
      })
      .onConflictDoUpdate({
        target: shorts.id,
        set: {
          productId: short.productId,
          title: short.title,
          creatorName: short.creatorName,
          posterUrl: short.posterUrl,
          videoUrl: short.videoUrl ?? null,
          sortOrder: i,
        },
      });
  }

  for (const review of REVIEWS_SEED) {
    await db
      .insert(reviews)
      .values({
        id: review.id,
        authorName: review.authorName,
        rating: review.rating,
        comment: review.comment,
        source: review.source,
        productId: review.productId ?? null,
        createdAt: now,
      })
      .onConflictDoUpdate({
        target: reviews.id,
        set: {
          authorName: review.authorName,
          rating: review.rating,
          comment: review.comment,
          source: review.source,
          productId: review.productId ?? null,
        },
      });
  }

  console.log(
    `Seeded ${productRows.length} products, ${SHORTS_SEED.length} shorts, and ${REVIEWS_SEED.length} reviews into local SQLite database.`
  );
  dbClient.close();
}

main().catch((error) => {
  console.error("Failed to seed database:", error);
  dbClient.close();
  process.exit(1);
});
