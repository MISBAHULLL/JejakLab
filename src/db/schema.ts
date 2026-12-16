import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type {
  CardTone,
  CollectionTag,
  ProductCategory,
  ProductColorway,
  ProductGalleryAngle,
  ProductStatus,
  ShoeType,
} from "../domain/catalog/types";
import type { ShippingMethod } from "../domain/checkout/checkoutService";

export type OrderStatus = "confirmed" | "processing" | "shipped" | "cancelled";

/**
 * Tabel 1: Katalog Produk Footwear JejakLab
 * Kolom koleksi/colorways/sizes memakai JSON mode bawaan Drizzle SQLite
 * agar otomatis ter-serialize saat insert & ter-parse bertipe saat select.
 */
export const products = sqliteTable("products", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  creatorId: text("creator_id").notNull(),
  creatorName: text("creator_name").notNull(),
  tagline: text("tagline"),
  category: text("category").$type<ProductCategory>().notNull(),
  shoeType: text("shoe_type").$type<ShoeType>().notNull(),
  collections: text("collections", { mode: "json" })
    .$type<CollectionTag[]>()
    .notNull(),
  material: text("material").notNull(),
  priceCents: integer("price_cents").notNull(),
  discountPercent: integer("discount_percent"),
  demandScore: integer("demand_score").notNull().default(0),
  soldOut: integer("sold_out", { mode: "boolean" }).notNull().default(false),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  status: text("status").$type<ProductStatus>().notNull().default("draft"),
  releasedAt: text("released_at").notNull(),
  cardTone: text("card_tone").$type<CardTone>().notNull(),
  imageUrl: text("image_url").notNull(),
  lifestyleImageUrl: text("lifestyle_image_url"),
  spotlightVideoUrl: text("spotlight_video_url"),
  modelUrl: text("model_url"),
  gallery: text("gallery", { mode: "json" }).$type<ProductGalleryAngle[]>(),
  colorways: text("colorways", { mode: "json" })
    .$type<ProductColorway[]>()
    .notNull(),
  sizes: text("sizes", { mode: "json" }).$type<string[]>().notNull(),
  createdAt: text("created_at").notNull(),
});

/**
 * Tabel 2: Header Pesanan (Orders)
 * Semua nominal uang disimpan dalam integer cents (bebas error floating-point).
 */
export const orders = sqliteTable("orders", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderCode: text("order_code").notNull().unique(),
  status: text("status").$type<OrderStatus>().notNull().default("confirmed"),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  addressLine: text("address_line").notNull(),
  city: text("city").notNull(),
  postalCode: text("postal_code").notNull(),
  country: text("country").notNull(),
  shippingMethod: text("shipping_method").$type<ShippingMethod>().notNull(),
  deliveryNotes: text("delivery_notes"),
  promoCode: text("promo_code"),
  subtotalCents: integer("subtotal_cents").notNull(),
  discountCents: integer("discount_cents").notNull().default(0),
  shippingCents: integer("shipping_cents").notNull().default(0),
  totalCents: integer("total_cents").notNull(),
  estimatedDeliveryLabel: text("estimated_delivery_label").notNull(),
  createdAt: text("created_at").notNull(),
});

/**
 * Tabel 3: Detail Item per Pesanan (Order Items)
 * Menyimpan Foreign Key ke orders (ON DELETE CASCADE) & products,
 * sekaligus menyimpan snapshot productName + unitPriceCents saat transaksi terjadi.
 */
export const orderItems = sqliteTable("order_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: text("product_id")
    .notNull()
    .references(() => products.id),
  lineKey: text("line_key").notNull(),
  productName: text("product_name").notNull(),
  imageUrl: text("image_url").notNull(),
  colorName: text("color_name").notNull(),
  size: text("size").notNull(),
  unitPriceCents: integer("unit_price_cents").notNull(),
  quantity: integer("quantity").notNull(),
});

export type ProductRow = typeof products.$inferSelect;
export type NewProductRow = typeof products.$inferInsert;
export type OrderRow = typeof orders.$inferSelect;
export type NewOrderRow = typeof orders.$inferInsert;
export type OrderItemRow = typeof orderItems.$inferSelect;
export type NewOrderItemRow = typeof orderItems.$inferInsert;
