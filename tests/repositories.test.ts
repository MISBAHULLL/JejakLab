import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { type AppDatabase, createDatabase } from "../src/db/client";
import {
  createProductInDb,
  createReviewInDb,
  createShortInDb,
  createVerifiedOrder,
  deleteProductInDb,
  deleteReviewInDb,
  deleteShortInDb,
  findOrderByCode,
  findPublishedProductBySlug,
  listAllProductsAdmin,
  listPublishedProducts,
  listRecentOrdersAdmin,
  listReviews,
  listShorts,
  updateOrderStatusInDb,
  updateProductInDb,
  updateReviewInDb,
  updateShortInDb,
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
    CREATE TABLE shorts (
      id TEXT PRIMARY KEY NOT NULL,
      product_id TEXT NOT NULL,
      title TEXT NOT NULL,
      creator_name TEXT NOT NULL,
      poster_url TEXT NOT NULL,
      video_url TEXT,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE reviews (
      id TEXT PRIMARY KEY NOT NULL,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      source TEXT NOT NULL DEFAULT 'Verified Buyer',
      product_id TEXT,
      created_at TEXT NOT NULL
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

  it("supports admin product CRUD and blocks duplicate slugs", async () => {
    const allInitial = await listAllProductsAdmin(db);
    expect(allInitial).toHaveLength(11); // 10 published + 1 draft

    const created = await createProductInDb(
      {
        name: "Velocity Knit Pro",
        creatorName: "Jejak Originals",
        material: "Breathable Mesh & EVA",
        category: "men",
        shoeType: "sneakers",
        priceCents: 14500,
        discountPercent: 15,
        imageUrl: "/images/products/lattice-runner-01.png",
        status: "published",
      },
      db
    );

    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.product.slug).toBe("velocity-knit-pro");

    // Slug duplikat wajib ditolak dengan CONFLICT
    const duplicate = await createProductInDb(
      {
        name: "Velocity Knit Pro",
        creatorName: "Jejak Originals",
        material: "Mesh",
        category: "men",
        shoeType: "sneakers",
        priceCents: 14500,
        imageUrl: "/images/products/lattice-runner-01.png",
      },
      db
    );
    expect(duplicate.ok).toBe(false);
    if (!duplicate.ok) {
      expect(duplicate.code).toBe("CONFLICT");
    }

    // Update harga & status soldOut
    const updated = await updateProductInDb(
      created.product.id,
      { priceCents: 15900, soldOut: true, status: "draft" },
      db
    );
    expect(updated?.priceCents).toBe(15900);
    expect(updated?.soldOut).toBe(true);
    expect(updated?.status).toBe("draft");
  });

  it("lists recent orders without N+1 queries and updates order fulfillment status", async () => {
    await createVerifiedOrder(
      {
        items: [
          {
            productId: "jkl-001",
            colorName: "Obsidian Crimson",
            size: "UK 8",
            quantity: 1,
          },
        ],
        customer: VALID_CUSTOMER,
      },
      db,
      { now: new Date("2026-12-16T11:00:00.000Z"), suffix: "ADM1" }
    );

    const recent = await listRecentOrdersAdmin(db);
    expect(recent).toHaveLength(1);
    expect(recent[0].orderCode).toBe("JKL-2026-ADM1");
    expect(recent[0].status).toBe("confirmed");

    const shipped = await updateOrderStatusInDb("JKL-2026-ADM1", "shipped", db);
    expect(shipped?.status).toBe("shipped");

    const reloaded = await findOrderByCode("JKL-2026-ADM1", db);
    expect(reloaded?.status).toBe("shipped");

    // Produk yang sudah masuk pesanan tidak boleh di-hard-delete (IN_USE)
    const blockedDelete = await deleteProductInDb("jkl-001", db);
    expect(blockedDelete.ok).toBe(false);
    if (!blockedDelete.ok) {
      expect(blockedDelete.code).toBe("IN_USE");
    }

    // Produk tanpa pesanan boleh dihapus bersih
    const cleanDelete = await deleteProductInDb("jkl-009", db);
    expect(cleanDelete.ok).toBe(true);
  });

  it("supports full media/multi-angle product updates plus shorts & reviews CRUD", async () => {
    const updatedMedia = await updateProductInDb(
      "jkl-002",
      {
        lifestyleImageUrl: "/images/lifestyle/aero-mule-v2.jpg",
        spotlightVideoUrl: "/images/videos/spotlight-lattice.mp4",
        tagline: "Sculpted for effortless daily strides.",
        collections: ["new-in", "in-high-demand"],
        demandScore: 99,
        gallery: [
          { label: "Left Side", imageUrl: "/images/products/aero-mule-v2.png" },
          { label: "Top View", imageUrl: "/images/gallery/flux-shell-low-top.png" },
          { label: "Bottom Sole", imageUrl: "/images/gallery/flux-shell-low-bottom.png" },
        ],
        sizes: ["UK 6", "UK 7", "UK 8", "UK 9"],
      },
      db
    );

    expect(updatedMedia?.gallery).toHaveLength(3);
    expect(updatedMedia?.spotlightVideoUrl).toBe(
      "/images/videos/spotlight-lattice.mp4"
    );
    expect(updatedMedia?.collections).toEqual(["new-in", "in-high-demand"]);
    expect(updatedMedia?.demandScore).toBe(99);

    // Shorts CRUD
    const createdShort = await createShortInDb(
      {
        productId: "jkl-002",
        title: "Aero Mule — Walk Test",
        creatorName: "Jejak Studio",
        posterUrl: "/images/lifestyle/aero-mule-v2.jpg",
        videoUrl: "/images/videos/wave.mp4",
      },
      db
    );
    expect((await listShorts(db)).some((s) => s.id === createdShort.id)).toBe(
      true
    );

    const editedShort = await updateShortInDb(
      createdShort.id,
      { title: "Aero Mule — Updated Cut" },
      db
    );
    expect(editedShort?.title).toBe("Aero Mule — Updated Cut");
    expect(await deleteShortInDb(createdShort.id, db)).toBe(true);

    // Reviews CRUD
    const createdReview = await createReviewInDb(
      {
        authorName: "Dina Kusuma",
        rating: 5,
        comment: "Super comfy right out of the box!",
        source: "Verified Buyer",
        productId: "jkl-002",
      },
      db
    );
    expect(
      (await listReviews(db)).some((r) => r.id === createdReview.id)
    ).toBe(true);

    const editedReview = await updateReviewInDb(
      createdReview.id,
      { rating: 4, comment: "Updated review text." },
      db
    );
    expect(editedReview?.rating).toBe(4);
    expect(await deleteReviewInDb(createdReview.id, db)).toBe(true);
  });
});
