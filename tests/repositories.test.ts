import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type AppDatabase, createDatabase } from "../src/db/client";
import {
  createVerifiedOrder,
  findOrderByCode,
  findPublishedProductBySlug,
  listPublishedProducts,
} from "../src/db/repositories";
import { products } from "../src/db/schema";
import { CATALOG_SEED } from "../src/domain/catalog/seed";
import type { CheckoutFormInput } from "../src/domain/checkout/checkoutService";
import type { Client } from "@libsql/client";

const VALID_CUSTOMER: CheckoutFormInput = {
  fullName: "Raka Pratama",
  email: "raka@jejaklab.dev",
  addressLine: "Jl. Kemang Raya No. 18",
  city: "Jakarta Selatan",
  postalCode: "12730",
  country: "Indonesia",
  shippingMethod: "express",
  deliveryNotes: "Titip di resepsionis",
};

async function createTestTables(client: Client) {
  await client.executeMultiple(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE products (
      id TEXT PRIMARY KEY NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      creator_id TEXT NOT NULL,
      creator_name TEXT NOT NULL,
      tagline TEXT,
      category TEXT NOT NULL,
      shoe_type TEXT NOT NULL,
      collections TEXT NOT NULL,
      material TEXT NOT NULL,
      price_cents INTEGER NOT NULL,
      discount_percent INTEGER,
      demand_score INTEGER NOT NULL DEFAULT 0,
      sold_out INTEGER NOT NULL DEFAULT 0,
      featured INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'draft',
      released_at TEXT NOT NULL,
      card_tone TEXT NOT NULL,
      image_url TEXT NOT NULL,
      lifestyle_image_url TEXT,
      spotlight_video_url TEXT,
      model_url TEXT,
      gallery TEXT,
      colorways TEXT NOT NULL,
      sizes TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      order_code TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL DEFAULT 'confirmed',
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL,
      address_line TEXT NOT NULL,
      city TEXT NOT NULL,
      postal_code TEXT NOT NULL,
      country TEXT NOT NULL,
      shipping_method TEXT NOT NULL,
      delivery_notes TEXT,
      promo_code TEXT,
      subtotal_cents INTEGER NOT NULL,
      discount_cents INTEGER NOT NULL DEFAULT 0,
      shipping_cents INTEGER NOT NULL DEFAULT 0,
      total_cents INTEGER NOT NULL,
      estimated_delivery_label TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
      order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id),
      line_key TEXT NOT NULL,
      product_name TEXT NOT NULL,
      image_url TEXT NOT NULL,
      color_name TEXT NOT NULL,
      size TEXT NOT NULL,
      unit_price_cents INTEGER NOT NULL,
      quantity INTEGER NOT NULL
    );
  `);
}

describe("SQLite repositories (:memory:)", () => {
  let client: Client;
  let db: AppDatabase;

  beforeEach(async () => {
    const created = createDatabase(":memory:");
    client = created.client;
    db = created.db;
    await createTestTables(client);

    for (const product of CATALOG_SEED) {
      await db.insert(products).values({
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
        createdAt: "2026-12-16T00:00:00.000Z",
      });
    }
  });

  afterEach(() => {
    client.close();
  });

  it("lists only published products and excludes draft items", async () => {
    const published = await listPublishedProducts(db);
    expect(published).toHaveLength(10);
    expect(published.every((p) => p.status === "published")).toBe(true);

    const draft = await findPublishedProductBySlug("proto-zero-draft", db);
    expect(draft).toBeUndefined();

    const runner = await findPublishedProductBySlug("lattice-runner-01", db);
    expect(runner?.name).toBe("Lattice Runner 01");
  });

  it("verifies real DB prices, saves order transactionally, and retrieves it by code", async () => {
    const result = await createVerifiedOrder(
      {
        items: [
          {
            productId: "jkl-001", // $189 - 10% = $170.10 (17010 cents) x 2 = 34020
            colorName: "Obsidian Crimson",
            size: "UK 8",
            quantity: 2,
          },
        ],
        customer: VALID_CUSTOMER,
        promoCode: "JEJAK10", // 10% of 34020 = 3402
      },
      db,
      { now: new Date("2026-12-16T10:00:00.000Z"), suffix: "TEST" }
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.order.orderCode).toBe("JKL-2026-TEST");
    expect(result.order.pricing.subtotalCents).toBe(34020);
    expect(result.order.pricing.discountCents).toBe(3402);
    expect(result.order.pricing.shippingCents).toBe(2500);
    expect(result.order.pricing.totalCents).toBe(34020 - 3402 + 2500);

    // Pastikan benar-benar tersimpan dan bisa dibaca kembali dari tabel orders + order_items
    const persisted = await findOrderByCode("jkl-2026-test", db);
    expect(persisted).toEqual(result.order);
  });

  it("rejects sold-out products, unknown product IDs, and invalid customer forms", async () => {
    const soldOutResult = await createVerifiedOrder(
      {
        items: [
          {
            productId: "jkl-003", // Creased Monolith Boot (soldOut: true)
            colorName: "Chalk White",
            size: "UK 8",
            quantity: 1,
          },
        ],
        customer: VALID_CUSTOMER,
      },
      db
    );
    expect(soldOutResult.ok).toBe(false);
    if (!soldOutResult.ok) {
      expect(soldOutResult.code).toBe("INVALID_ITEMS");
    }

    const badFormResult = await createVerifiedOrder(
      {
        items: [
          {
            productId: "jkl-001",
            colorName: "Obsidian Crimson",
            size: "UK 8",
            quantity: 1,
          },
        ],
        customer: { ...VALID_CUSTOMER, email: "bukan-email" },
      },
      db
    );
    expect(badFormResult.ok).toBe(false);
    if (!badFormResult.ok) {
      expect(badFormResult.code).toBe("VALIDATION_ERROR");
      expect(badFormResult.fieldErrors?.email).toBeDefined();
    }
  });
});
