import { describe, expect, it } from "vitest";
import {
  getEffectivePriceCents,
  getMostPopularSpotlight,
  getProductBySlug,
  getTopProductsByCategory,
  selectCatalogProducts,
} from "../src/domain/catalog/catalogService";
import { CATALOG_SEED } from "../src/domain/catalog/seed";

describe("getEffectivePriceCents", () => {
  it("returns original price when discount is undefined or <= 0", () => {
    expect(getEffectivePriceCents(18900)).toBe(18900);
    expect(getEffectivePriceCents(18900, 0)).toBe(18900);
    expect(getEffectivePriceCents(18900, -10)).toBe(18900);
  });

  it("applies percentage discount and rounds to nearest integer cent", () => {
    expect(getEffectivePriceCents(18900, 10)).toBe(17010);
    expect(getEffectivePriceCents(16900, 15)).toBe(14365);
    expect(getEffectivePriceCents(13900, 20)).toBe(11120);
    expect(getEffectivePriceCents(999, 10)).toBe(899);
  });

  it("clamps >= 100% discount to 0 cents", () => {
    expect(getEffectivePriceCents(10000, 100)).toBe(0);
    expect(getEffectivePriceCents(10000, 150)).toBe(0);
  });
});

describe("selectCatalogProducts", () => {
  it("excludes draft products and does not mutate input array", () => {
    const snapshot = structuredClone(CATALOG_SEED);
    const result = selectCatalogProducts(CATALOG_SEED);

    expect(result.every((p) => p.status === "published")).toBe(true);
    expect(result.find((p) => p.id === "jkl-009")).toBeUndefined();
    expect(CATALOG_SEED).toEqual(snapshot);
  });

  it("filters by category (men, women, kids)", () => {
    expect(
      selectCatalogProducts(CATALOG_SEED, { category: "men" }).map((p) => p.id)
    ).toEqual(["jkl-001", "jkl-002", "jkl-010", "jkl-003"]);

    expect(
      selectCatalogProducts(CATALOG_SEED, { category: "women" }).map(
        (p) => p.id
      )
    ).toEqual(["jkl-004", "jkl-006", "jkl-005", "jkl-011"]);

    expect(
      selectCatalogProducts(CATALOG_SEED, { category: "kids" }).map((p) => p.id)
    ).toEqual(["jkl-007", "jkl-008"]);
  });

  it("filters by shoeType (e.g. Everyday Slides) and collection (e.g. New In)", () => {
    const slides = selectCatalogProducts(CATALOG_SEED, { shoeType: "slides" });
    expect(slides.map((p) => p.id)).toEqual(["jkl-008", "jkl-005"]);

    const newIn = selectCatalogProducts(CATALOG_SEED, { collection: "new-in" });
    expect(newIn.map((p) => p.id)).toEqual([
      "jkl-007",
      "jkl-004",
      "jkl-001",
      "jkl-010",
      "jkl-003",
    ]);
  });

  it("filters Styles under $120 using effective discounted price", () => {
    // jkl-006 harga awal 13900, diskon 20% -> 11120 (lolos <= 12000!)
    const under120 = selectCatalogProducts(CATALOG_SEED, {
      maxPriceCents: 12000,
    });
    expect(under120.map((p) => p.id)).toEqual([
      "jkl-007",
      "jkl-008",
      "jkl-006",
      "jkl-005",
      "jkl-002",
    ]);
  });

  it("filters by search on name or creatorName (case-insensitive, trimmed)", () => {
    expect(
      selectCatalogProducts(CATALOG_SEED, { search: "  nara form " }).map(
        (p) => p.id
      )
    ).toEqual(["jkl-004", "jkl-011"]);

    expect(
      selectCatalogProducts(CATALOG_SEED, { search: "MULE" }).map((p) => p.id)
    ).toEqual(["jkl-002", "jkl-011"]);

    const blankSearch = selectCatalogProducts(CATALOG_SEED, { search: "   " });
    expect(blankSearch.length).toBe(10);
  });

  it("returns empty array when input is empty or nothing matches", () => {
    expect(selectCatalogProducts([])).toEqual([]);
    expect(
      selectCatalogProducts(CATALOG_SEED, { category: "kids", shoeType: "boots" })
    ).toEqual([]);
  });
});

describe("getTopProductsByCategory", () => {
  it("ranks published products in a category by demandScore descending and applies limit", () => {
    // Men published demandScore: jkl-003 (99), jkl-001 (98), jkl-010 (93), jkl-002 (89)
    // jkl-009 (100) adalah draft -> tidak boleh masuk!
    expect(
      getTopProductsByCategory(CATALOG_SEED, "men", 2).map((p) => p.id)
    ).toEqual(["jkl-003", "jkl-001"]);

    expect(
      getTopProductsByCategory(CATALOG_SEED, "women", 5).map((p) => p.id)
    ).toEqual(["jkl-004", "jkl-011", "jkl-005", "jkl-006"]);
  });
});

describe("getMostPopularSpotlight", () => {
  it("picks highest demandScore published product that is NOT soldOut", () => {
    // jkl-009 demandScore 100 tapi draft; jkl-003 demandScore 99 tapi soldOut: true
    // Maka pemenangnya adalah jkl-001 (demandScore 98, published, soldOut: false)
    const spotlight = getMostPopularSpotlight(CATALOG_SEED);
    expect(spotlight?.id).toBe("jkl-001");
  });

  it("returns undefined when no eligible product exists", () => {
    expect(getMostPopularSpotlight([])).toBeUndefined();
  });
});

describe("getProductBySlug", () => {
  it("finds a published product by slug (case-insensitive and trimmed)", () => {
    const product = getProductBySlug(CATALOG_SEED, "  LATTICE-RUNNER-01 ");
    expect(product?.id).toBe("jkl-001");
  });

  it("hides draft products so unpublished slugs return undefined", () => {
    expect(getProductBySlug(CATALOG_SEED, "proto-zero-draft")).toBeUndefined();
  });

  it("returns undefined for unknown or empty slugs", () => {
    expect(getProductBySlug(CATALOG_SEED, "does-not-exist")).toBeUndefined();
    expect(getProductBySlug(CATALOG_SEED, "   ")).toBeUndefined();
  });
});
